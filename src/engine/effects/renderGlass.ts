import { cubicBezier } from 'motion/react'
import fragment from './iridescence.frag?raw'

import vertex from './iridescence.vert?raw'

const waveRate = 2 * .85 * .7
const cameraEase = cubicBezier(.5, 0, 0, 1)
const cameraDuration = 2.35 // seconds at the current presentation speed

export type SurfaceCamera = (view: { width: number, height: number, barHeight: number, orbit: number, afterOrbitMs: number, reduced: boolean }) =>
  {
    projection: DOMMatrix
    aspect: number
    // Depth and range in camera space, maximum radius as a fraction of frame height.
    focus?: { depth: number, range: number, radius: number }
  } | undefined

interface Settings {
  inkPass?: (canvas: HTMLCanvasElement, seconds: number) => void
  camera?: SurfaceCamera
  morphFrom?: [string, string]
  ripples?: boolean
  colors: string[]
  gradient: boolean | "vertical"
  speed: number
  shimmerOffset?: number
  shimmerShift?: number
  intensity: number
  glow: number
  paused: boolean
}

function rgb(hex: string) {
  const n = parseInt(hex.slice(1), 16)
  return [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]
}

export function renderGlass(canvas: HTMLCanvasElement) {
  const surface = canvas.parentElement!
  const context = canvas.getContext('webgl2', {
    antialias: false, alpha: true, premultipliedAlpha: false, depth: false, stencil: false,
    powerPreference: 'low-power',
  })
  if (!context) return null
  const gl = context
  const motion = matchMedia('(prefers-reduced-motion: reduce)')
  let options: Settings
  let program: WebGLProgram | null = null
  let viewWidth = 0, viewHeight = 0
  let orbit = false
  let cameraProgress: WebGLUniformLocation | null = null
  let cameraFocus: WebGLUniformLocation | null = null
  let waveClock: WebGLUniformLocation | null = null
  let rippleStart = -Infinity
  let clock: WebGLUniformLocation | null = null
  let visible = true
  let frame = 0
  let last = 0
  const columns = 384, rows = 144
  let seconds = .25
  let width = 0, height = 0
  let pigments: WebGLUniformLocation | null = null
  let gradientMix: WebGLUniformLocation | null = null
  let palette: number[] = []
  let blend: { from: number[], to: number[], start: number } | null = null

  // Blend the four light roles in place. A new selection picks up from the
  // last rendered colors without restarting the waves or the bloom clock.
  function applyPalette(now: number) {
    if (!blend) return
    const { from, to, start } = blend
    const p = motion.matches || options.paused ? 1 : Math.max(0, Math.min(1, (now - start) / 480))
    const t = p * p * (3 - 2 * p)
    palette = to.map((value, i) => from[i] + (value - from[i]) * t)
    gl.uniform3fv(pigments, palette, 0, 12)
    gl.uniform1f(gradientMix, palette[12])
    if (p === 1) blend = null
  }

  let morphing = false
  function paint(now = performance.now()) {
    if (!program) return
    const age = waveRate * ((now - rippleStart) * options.speed - 140) / 1000
    const waveReveal = !!options.morphFrom && !!options.ripples && !motion.matches
    gl.uniform1i(gl.getUniformLocation(program, 'waveReveal'), Number(waveReveal))
    if (options.morphFrom) {
      const style = getComputedStyle(surface)
      // Hold the original fill until impact. CSS handles the reverse transition.
      const mix = waveReveal ? Number(age >= 1.35) : parseFloat(style.getPropertyValue('--glass-mix')) || 0
      morphing = !motion.matches && mix !== Number(!!options.ripples)
      gl.uniform1f(gl.getUniformLocation(program, 'glassMix'), mix)
      // A paused first frame can precede the timeline's ResizeObserver.
      // Derive the contour from the same progress as the material.
      const unit = parseFloat(style.getPropertyValue('--screen-px')) || 1
      const initialWidth = parseFloat(style.getPropertyValue('--bar-width')) || width
      gl.uniform1f(gl.getUniformLocation(program, 'initialWidth'), Math.min(initialWidth, width))
      const start = Math.min(16 * unit, height / 3.2)
      const r = waveReveal ? start : start + (height / 2 - start) * mix
      gl.uniform4f(gl.getUniformLocation(program, 'radii'), r, r, r, r)
    }
    const waveEnd = 1.35 + .24
    const displaced = !motion.matches && age >= 0 && age < waveEnd
    // Ease into the orbit 200 ms before the trailing crest settles.
    const elapsed = options.speed > 0 ? (age - waveEnd) / (waveRate * options.speed) + .2 : 0
    const travel = Math.max(0, Math.min(1, elapsed / cameraDuration))
    const progress = cameraEase(travel)
    const pose = orbit && options.camera?.({
      width: viewWidth, height: viewHeight, barHeight: height, orbit: progress, afterOrbitMs: (elapsed - cameraDuration) * 1000, reduced: motion.matches,
    })
    // Extend away from the focused end. Preserve the original lighting coordinates.
    if (pose) gl.uniform1f(gl.getUniformLocation(program, 'glassMix'), 1)
    const length = pose ? pose.aspect * height : width
    gl.uniform2f(gl.getUniformLocation(program, 'size'), length, height)
    gl.uniform1f(gl.getUniformLocation(program, 'lightOffset'), (length - width) / 2)
    gl.uniform1i(gl.getUniformLocation(program, 'projected'), Number(!!pose))
    if (pose) gl.uniformMatrix4fv(gl.getUniformLocation(program, 'projection'), false, pose.projection.toFloat32Array())
    const focus = pose && pose.focus
    if (focus && focus.range > 0 && focus.radius > 0) {
      gl.uniform3f(cameraFocus, focus.depth, 1 / focus.range, .5 * focus.radius * canvas.height)
    } else {
      gl.uniform3f(cameraFocus, 0, 0, 0)
    }
    gl.uniform1f(cameraProgress, orbit ? progress : -1)
    gl.uniform1f(waveClock, displaced && !pose ? age : -1)
    gl.uniform1f(clock, seconds + (options.shimmerOffset ?? 0))
    if (displaced && !pose) {
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 2 * (columns + 1), rows)
    } else {
      gl.drawArrays(gl.TRIANGLES, 0, 3)
    }
    options.inkPass?.(canvas, seconds)
    if (!canvas.hasAttribute('data-ready')) canvas.setAttribute('data-ready', '')
  }

  function draw(now: number) {
    frame = 0
    if (!program || !width || !height || !visible || document.hidden) return
    const moving = !options.paused && !motion.matches && options.speed > 0
    if (moving && last) seconds += Math.min(64, now - last) * options.speed / 1000
    last = moving ? now : 0
    applyPalette(now)
    paint(now)
    if (!options.inkPass && (moving || blend || morphing)) frame = requestAnimationFrame(draw)
  }

  function wake() {
    // The offscreen ink strip is driven by its consumer's camera frame.
    if (options?.inkPass) return
    if (frame) cancelAnimationFrame(frame)
    last = 0
    frame = requestAnimationFrame(draw)
  }

  function measure() {
    if (!program || !options) return
    const style = getComputedStyle(surface)
    width = parseFloat(style.width)
    height = parseFloat(style.height)
    if (!width || !height) return

    const short = Math.min(width, height)
    const corners = [style.borderTopLeftRadius, style.borderTopRightRadius,
      style.borderBottomRightRadius, style.borderBottomLeftRadius].map(v =>
      Math.min(short / 2, parseFloat(v) * (v.includes('%') ? short / 100 : 1)) || 0)
    const pad = options.glow > 0 ? Math.ceil(Math.min(short, 128) * 1.85) : 1
    viewWidth = parseFloat(style.getPropertyValue('--orbit-width'))
    viewHeight = parseFloat(style.getPropertyValue('--orbit-height'))
    orbit = !!options.ripples && (!motion.matches || !!options.camera) && viewWidth > 0 && viewHeight > 0
    canvas.toggleAttribute('data-orbit', orbit)
    if (orbit) width = .8 * viewWidth
    const w = orbit ? viewWidth : width + 2 * pad
    const h = orbit ? viewHeight : height + 2 * pad
    gl.uniform2f(gl.getUniformLocation(program, 'viewSize'), w, h)
    // Layout sizes precede the stage scale and the navigation camera zoom.
    // Match physical display pixels while keeping large displays bounded.
    const unit = parseFloat(style.getPropertyValue('--screen-px')) || 1
    const zoom = parseFloat(style.getPropertyValue('--navigation-zoom')) || 1
    const scale = options.morphFrom ? zoom / unit : 1
    const budget = orbit ? 6_000_000 : 1_300_000
    const density = Math.min(Math.min(devicePixelRatio, 2) * scale,
      Math.sqrt(budget / (w * h)), 4096 / Math.max(w, h))
    const px = Math.max(1, Math.round(w * density)), py = Math.max(1, Math.round(h * density))
    const resized = canvas.width !== px || canvas.height !== py
    if (resized) {
      canvas.width = px
      canvas.height = py
      gl.viewport(0, 0, px, py)
    }
    canvas.style.setProperty('--glass-pad', pad + 'px')
    gl.uniform4fv(gl.getUniformLocation(program, 'radii'), corners)
    gl.uniform2f(gl.getUniformLocation(program, 'size'), width, height)
    gl.uniform1f(gl.getUniformLocation(program, 'padding'), pad)
    // ResizeObserver runs after animation frames. A resized canvas is empty
    // until drawn again, so paint before the browser composites this frame.
    if (resized && visible && !document.hidden && !options.inkPass) paint()
    if (!frame) wake()
  }

  function update(settings: Settings) {
    const previous = options
    if (!settings.ripples) rippleStart = -Infinity
    else if (!previous?.ripples && !motion.matches) rippleStart = performance.now()
    options = settings
    if (!program) return
    if (!palette.length || settings.gradient !== previous?.gradient ||
        settings.colors.some((color, i) => color !== previous?.colors[i])) {
      const to = [...settings.colors.flatMap(rgb), Number(!!settings.gradient)]
      const now = performance.now()
      blend = palette.length ? { from: palette, to, start: now } : { from: to, to, start: now - 480 }
      if (settings.gradient || !palette.length) {
        gl.uniform1i(gl.getUniformLocation(program, 'vertical'), Number(settings.gradient === 'vertical'))
      }
      applyPalette(now)
    }
    gl.uniform1i(gl.getUniformLocation(program, 'inkPass'), Number(!!settings.inkPass))
    morphing = false
    if (settings.morphFrom) {
      gl.uniform3fv(gl.getUniformLocation(program, 'startFill[0]'), settings.morphFrom.flatMap(rgb))
    } else {
      gl.uniform1f(gl.getUniformLocation(program, 'glassMix'), 1)
    }
    gl.uniform1i(gl.getUniformLocation(program, 'glassBody'), Number(!!settings.morphFrom || !!settings.ripples))
    gl.uniform1f(gl.getUniformLocation(program, 'intensity'), settings.intensity)
    gl.uniform1f(gl.getUniformLocation(program, 'halo'), settings.glow)
    gl.uniform1f(gl.getUniformLocation(program, 'shimmerShift'), settings.shimmerShift ?? 0)
    if (settings.paused !== previous?.paused || !settings.speed) last = 0
    measure()
  }

  const init = () => {
    program = gl.createProgram()
    if (!program) return
    for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as const) {
      const shader = gl.createShader(type)
      if (!shader) continue
      gl.shaderSource(shader, source)
      gl.compileShader(shader)
      gl.attachShader(program, shader)
      gl.deleteShader(shader)
    }
    gl.linkProgram(program)
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      console.warn('Iridescence shader unavailable', gl.getProgramInfoLog(program))
      gl.deleteProgram(program)
      program = null
      return
    }
    gl.useProgram(program)
    cameraProgress = gl.getUniformLocation(program, 'cameraProgress')
    cameraFocus = gl.getUniformLocation(program, 'cameraFocus')
    waveClock = gl.getUniformLocation(program, 'waveTime')
    gl.uniform2f(gl.getUniformLocation(program, 'grid'), columns, rows)
    clock = gl.getUniformLocation(program, 'time')
    pigments = gl.getUniformLocation(program, 'pigment[0]')
    gradientMix = gl.getUniformLocation(program, 'gradientMix')
    palette = []
    if (options) update(options)
  }
  const release = (event?: Event) => {
    event?.preventDefault()
    cancelAnimationFrame(frame)
    frame = last = 0
    canvas.removeAttribute('data-ready')
    gl.useProgram(null)
    gl.deleteProgram(program)
    program = null
  }
  const intersection = new IntersectionObserver(([entry]) => {
    if (options?.inkPass) return
    visible = entry.isIntersecting
    wake()
  })
  const resize = new ResizeObserver(measure)
  init()
  resize.observe(surface)
  intersection.observe(surface)
  window.addEventListener('resize', measure)
  document.addEventListener('visibilitychange', wake)
  motion.addEventListener('change', measure)
  canvas.addEventListener('webglcontextlost', release)
  canvas.addEventListener('webglcontextrestored', init)
  return {
    update,
    drawInk() {
      if (options?.inkPass) draw(performance.now())
    },
    dispose() {
      resize.disconnect()
      intersection.disconnect()
      window.removeEventListener('resize', measure)
      document.removeEventListener('visibilitychange', wake)
      motion.removeEventListener('change', measure)
      canvas.removeEventListener('webglcontextlost', release)
      canvas.removeEventListener('webglcontextrestored', init)
      release()
    },
  }
}
