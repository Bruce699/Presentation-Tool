import { renderGlass } from '../../engine/effects/renderGlass'
import { barBounds, type LandingFocus } from './landingFocus'

const density = 8
const pad = 6

// Cache the coverage of each glyph at Gaussian levels, including a transparent
// gutter. The spectrum can move independently without rebuilding these masks.
function maskLevels(mask: HTMLCanvasElement) {
  const levels = [mask]
  for (let i = 1; i <= 4; i++) {
    const level = document.createElement('canvas')
    const factor = 2 ** i
    level.width = Math.ceil(mask.width / factor)
    level.height = Math.ceil(mask.height / factor)
    const ctx = level.getContext('2d')!
    // Thin the ink progressively as it leaves focus, keeping the sharp mask intact.
    ctx.globalAlpha = 1 - .46 * (1 - 1 / factor)
    ctx.filter = 'blur(1.68px)'
    ctx.drawImage(mask, 0, 0, level.width, level.height)
    levels.push(level)
  }
  return levels
}

// On a tilted plane, camera depth varies linearly along a single local axis.
// Blend adjacent masks along that axis so focus can cross even a single word.
function paintMask(ctx: CanvasRenderingContext2D, levels: HTMLCanvasElement[], scratch: CanvasRenderingContext2D,
  lens: LandingFocus, x: number, y: number, z: number) {
  const {width, height} = ctx.canvas
  const dx = lens.view.m13 / density, dy = lens.view.m23 / density
  const span = Math.abs(dx) * width + Math.abs(dy) * height
  const depth = lens.depthAt(x, y, z)
  const steps = 12
  const weights = []
  for (let i = 0; i <= steps; i++) {
    const sigma = density * lens.sigma(depth + (i / steps - .5) * span, z)
    weights.push(Math.min(levels.length - 1, sigma <= 3.36 ? sigma / 3.36 : 1 + Math.log2(sigma / 3.36)))
  }
  const first = Math.floor(Math.min(...weights))
  const last = Math.ceil(Math.max(...weights))
  ctx.globalCompositeOperation = 'copy'
  if (!last || !span) {
    ctx.drawImage(levels[0], 0, 0)
    return
  }
  const half = .5 * span / (dx * dx + dy * dy)
  for (let level = first; level <= last; level++) {
    const gradient = scratch.createLinearGradient(
      width / 2 - dx * half, height / 2 - dy * half, width / 2 + dx * half, height / 2 + dy * half)
    for (const [i, value] of weights.entries()) {
      gradient.addColorStop(i / steps, `rgba(0,0,0,${Math.max(0, 1 - Math.abs(value - level))})`)
    }
    scratch.globalCompositeOperation = 'copy'
    scratch.drawImage(levels[level], 0, 0, width, height)
    scratch.globalCompositeOperation = 'destination-in'
    scratch.fillStyle = gradient
    scratch.fillRect(0, 0, width, height)
    ctx.drawImage(scratch.canvas, 0, 0)
    ctx.globalCompositeOperation = 'lighter'
  }
}

// Render a single moving spectrum and sample it at each label's position.
// Local masks keep the ink in the same transformed layer as the shadows and focus.
export function landingInk(layer: HTMLElement, colors: string[], speed: number) {
  const host = document.createElement('span')
  host.style.cssText = 'position:absolute;left:0;top:0;width:768px;height:48px;opacity:0;pointer-events:none'
  const strip = document.createElement('canvas')
  host.append(strip)
  layer.parentElement!.append(host)
  const renderer = renderGlass(strip)
  if (!renderer) {
    host.remove()
    return
  }
  const focus = new WeakMap<HTMLElement, {lens: LandingFocus, z: number}>()
  const targets = Array.from(layer.querySelectorAll<HTMLElement>(
    '.smart-bar :is(.brand-button,.device-link > span,.more-button > span:first-child,.nav-divider,.support-text)'
  ), label => {
    const canvas = document.createElement('canvas')
    canvas.className = 'landing-spectrum'
    const logo = label.querySelector('img')
    const divider = label.matches('.nav-divider')
    label.append(canvas)
    const ctx = canvas.getContext('2d')!
    const mask = document.createElement('canvas')
    const glyph = mask.getContext('2d')!
    const scratch = document.createElement('canvas').getContext('2d')!
    const node = label.closest<HTMLElement>('[data-flip-id]')!
    const target = {node, canvas, ctx, scratch, levels: [mask], x: 0, y: 0}
    let lastSize = ''
    const size = () => {
      const {cx, cy, width: w, height: h} = barBounds(label, layer)
      if (!w || !h) return
      target.x = cx
      target.y = cy
      const key = [w, h, logo?.naturalWidth, document.fonts.status].join(':')
      if (lastSize === key) return
      lastSize = key
      canvas.width = mask.width = scratch.canvas.width = (w + 2 * pad) * density
      canvas.height = mask.height = scratch.canvas.height = (h + 2 * pad) * density
      // Composite the actual high-resolution pixels instead of asking CSS to
      // rasterize a mask at the small, unprojected navigation font size.
      canvas.style.transform = `translate(${-pad}px, ${-pad}px) scale(${1 / density})`
      glyph.scale(density, density)
      glyph.translate(pad, pad)
      if (logo) {
        if (logo.naturalWidth) glyph.drawImage(logo, 0, 0, w, h)
      } else if (divider) {
        glyph.roundRect(0, 0, w, h, w / 2)
        glyph.fill()
      } else {
        const style = getComputedStyle(label)
        glyph.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`
        glyph.letterSpacing = style.letterSpacing
        glyph.textAlign = 'center'
        const text = label.textContent || ''
        const m = glyph.measureText(text)
        glyph.fillText(text, w / 2, (h + m.fontBoundingBoxAscent - m.fontBoundingBoxDescent) / 2)
      }
      target.levels = [mask]
    }
    logo?.addEventListener('load', size)
    const observer = new ResizeObserver(size)
    observer.observe(label)
    size()
    return {logo, target, observer, size}
  })
  let disposed = false
  document.fonts.ready.then(() => { if (!disposed) targets.forEach(t => t.size()) })
  renderer.update({
    colors, speed, gradient:false, paused:false, intensity:1, glow:0,
    inkPass(source, seconds) {
      const unit = source.height / 48
      for (const [i, {target}] of targets.entries()) {
        const {node, canvas, levels, ctx, scratch, x, y} = target
        if (node.style.visibility !== 'inherit') continue
        const state = focus.get(node)
        if (state?.lens.focus.radius) {
          if (levels.length === 1) target.levels = maskLevels(levels[0])
          paintMask(ctx, target.levels, scratch, state.lens, x, y, state.z)
        } else {
          ctx.globalCompositeOperation = 'copy'
          ctx.drawImage(levels[0], 0, 0)
        }
        // Stable, uneven sampling keeps each reflection in sync with its label.
        const index = i % (targets.length / 2)
        const phase = index * 2.39996
        const rate = 1.35 + .32 * Math.cos(phase)
        const span = canvas.width / density * (.84 + .13 * Math.sin(phase))
        const travel = 12 * Math.sin(rate * seconds + phase)
        const offset = 24 + ((index * 137.51) % 480) + travel
        ctx.globalCompositeOperation = 'source-in'
        ctx.drawImage(source, offset*unit, 3*unit, span * unit, 42*unit, 0, 0, canvas.width, canvas.height)
      }
      layer.classList.add('has-spectrum')
    }
  })
  const dispose = () => {
    disposed = true
    renderer.dispose()
    host.remove()
    layer.classList.remove('has-spectrum')
    for (const {observer, target, logo, size} of targets) {
      logo?.removeEventListener('load', size)
      observer.disconnect()
      target.canvas.remove()
    }
  }
  return {
    dispose,
    draw: renderer.drawInk,
    focus(node: HTMLElement, lens: LandingFocus, z: number) {
      focus.set(node, {lens, z})
    },
  }
}
