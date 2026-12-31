import { useLayoutEffect, useRef } from 'react'
import { landingInk } from './landingInk'
import { barBounds, landingFocus } from './landingFocus'
import googleGradient from './google-gradient.svg'
import { cubicBezier } from 'motion/react'
import { Iridescence } from '../../engine/effects/Iridescence'
import type { SurfaceCamera } from '../../engine/effects/renderGlass'
import { SmartNavBar } from '../smart-navigation/nav-bar/SmartNavBar.jsx'
import { SEQUENCE_LENGTH as length } from '../smart-navigation/scenes/layout'

const glassColors = ['#41a9fc','#cbb4f6','#398bff','#8290f7']
// Gemini Sky in the glass study’s accent, bloom, cool and warm order.
const inkColors = ['#41a9fc', '#97d0fc', '#5fb6fc', '#7cc3fb']
const height = 60
// The timeline camera is already zoomed 2x. Leave 1/32 of the viewport on either side.
const landingWidth = 15 / 16
const landingScale = (orbitWidth: number) => orbitWidth * landingWidth / length
export const dockingRatio = .8 / landingWidth
const clamp = (x: number) => Math.min(1, Math.max(0, x))
const smooth = (x: number) => clamp(x) ** 2 * (3 - 2 * clamp(x))
const mix = (a: number, b: number, t: number) => a + (b - a) * t
const fall = cubicBezier(.22, .72, .22, 1)
const landingMs = 7200
const pullLead = 720
const cameraLead = 300
const dropLead = 1500 // milliseconds before the orbit ends
const dropMs = 1550
// Hold the G a little longer into the orbit so the first three drops can
// overlap without sending Fi Wireless ahead of the camera.
const firstDrop = 700
const beats = [firstDrop, 605, 590, 480, 390, 240, 95, 80, 60, 50, 40]
// Keep the camera on its original clock, independent of the earlier drops.
const turnLead = 550
const cameraCue = 3070
const turnMs = turnLead + 1800
const turnEase = cubicBezier(.42, 0, .35, 1)
const selectors = '.brand-button,.device-link,.more-anchor,.nav-divider,.support-anchor,.utility-anchor,.avatar'

// Clip the vertical drop against each side of the camera frustum in homogeneous
// coordinates. The same bound covers the full path from the glass to the launch.
function visibleHeight(view: DOMMatrix, w: number, h: number, x: number, y: number, width: number, height: number) {
  let limit = 112
  for (const u of [x, x + width]) {
    for (const v of [y, y + height]) {
      const p = view.transformPoint(new DOMPoint(u, v, 3))
      for (const side of [-1, 1]) {
        for (const [edge, pos, slope] of [[.48*w, p.x, view.m31], [.48*h, p.y, view.m32]]) {
          const room = edge * p.w - side * pos
          if (room <= 0) return 0
          const rate = side * slope - edge * view.m34
          if (rate > 0) limit = Math.min(limit, room / rate)
        }
      }
    }
  }
  return limit
}

function Contents() {
  return <SmartNavBar logo={<img className="google-mark" src={googleGradient} alt="" />} categories={['phones','wireless','watches','earbuds','home','accessories','offers','laptops','glasses']}
    visibleItems={4} itemPadding={14} utilities={{search:true, stores:false, cart:false, ecosystem:true}}
    divider animateDivider dividerSpacing={{before:8, after:8}} length={length} fixedType evenGaps />
}

export function NavigationLanding({ scene, speed }: { scene: string, speed: number }) {
  const layer = useRef<HTMLDivElement>(null)
  const docked = scene === 'intent-store'
  const landing = scene === 'intent-pill' || docked
  // Returning from the Store keeps the camera flat until we leave the sequence.
  const settled = useRef(docked)
  useLayoutEffect(() => {
    if (!landing || docked) settled.current = docked
  }, [landing, docked])
  const spectrum = useRef<ReturnType<typeof landingInk>>(undefined)
  useLayoutEffect(() => {
    if (!landing) return
    spectrum.current = landingInk(layer.current!, inkColors, speed)
    return () => {
      spectrum.current?.dispose()
      spectrum.current = undefined
    }
  }, [landing, speed])
  const starts = useRef<number[]>([])
  const heights = useRef<number[]>([])
  const items = useRef<(ReturnType<typeof barBounds> & {
    node: HTMLElement, mirror: HTMLElement, originX: number, originY: number, softDrop: boolean
  })[]>([])
  useLayoutEffect(() => {
    const el = layer.current!
    const read = () => {
      const [reflection, bar] = el.querySelectorAll('.smart-bar')
      const mirrors = reflection.querySelectorAll<HTMLElement>(selectors)
      items.current = Array.from(bar.querySelectorAll<HTMLElement>(selectors), (node, i) => {
        const origin = barBounds(node, el)
        // The flex spacer after Support can still be behind the lens while the
        // word is in view. Only project the ink for clipping and launch timing.
        const text = node.querySelector<HTMLElement>('.support-text')
        const bounds = text ? barBounds(text, el) : origin
        const softDrop = node.matches('.more-anchor,.nav-divider,.support-anchor')
        return {node, mirror: mirrors[i], ...bounds, originX: origin.x, originY: origin.y, softDrop}
      })
    }
    read()
    const observer = new ResizeObserver(read)
    for (const {node} of items.current) observer.observe(node)
    return () => observer.disconnect()
  }, [])
  useLayoutEffect(() => {
    starts.current = []
    heights.current = []
    if (!landing) {
      layer.current!.style.visibility = 'hidden'
    }
  }, [landing])

  const camera: SurfaceCamera = ({ width:w, height:h, barHeight, orbit, afterOrbitMs, reduced: still }) => {
    const reduced = still || settled.current
    if (!layer.current) return
    // Take over the shader orbit once the far cap is out of view.
    if (!reduced && afterOrbitMs < -dropLead) return
    const cue = cameraCue
    // Accelerate the camera and the drops together after Fi Wireless.
    // Ramp to 1.3x over 800ms so the pullback never jumps in velocity.
    const ramp = Math.max(0, afterOrbitMs - 420)
    const advance = .3 * (ramp < 800 ? ramp * ramp / 1600 : ramp - 400)
    const elapsed = reduced ? cue + turnMs : afterOrbitMs + cameraLead + advance
    const travel = elapsed + (pullLead - cameraLead) * (1 - smooth(elapsed / cue))
    const turn = clamp((elapsed - cue) / turnMs)
    // Preserve the approach velocity through the turn, then accelerate the pullback.
    const a = clamp((travel + (landingMs - cue - turnMs) * turn ** 2) / landingMs)
    const b = turnEase(turn)
    const dropTime = elapsed + dropLead - cameraLead
    const pull = smooth(a ** mix(1.3, 1.55, smooth(a / .34)))
    const strength = (reduced ? 1 : smooth((orbit - .55) / .45)) * (1 - b)
    // A single plane projection for the glass and live controls.
    // Match projectBar's position, rotation and scale at the handoff.
    const t = reduced ? 1 : orbit
    const tilt = t * t
    const yaw = (90 * tilt - 9 * smooth(a / .65)) * (1 - b)
    const pitch = 70 * tilt * (1 - b)
    const perspective = new DOMMatrix()
    perspective.m34 = -(1 - b) / (h * (1 + .7 * smooth(a / .38)))
    const endScale = landingScale(w)
    const angledScale = .75 * h / (length * Math.sin(58 * Math.PI / 180) *
      (Math.cos(38 * Math.PI / 180) + .75 / 1.7 * Math.sin(38 * Math.PI / 180)))
    const approach = mix(barHeight, .19 * w, tilt) / height
    const scale = mix(1 / mix(1 / approach, 1 / angledScale, pull), endScale, b)
    // Orbit around the tracked point, shifting it to the midpoint for the final framing.
    const track = smooth(a / .77)
    const pivot = mix(.32 * length * track, length / 2, b)
    const x = -.4 * w * (1 - t) ** 2
    const y = (.18 * t * (1 - t) - .39 * tilt + .18 * track) * h * (1 - b)
    const view = new DOMMatrix().translate(x,y).multiply(perspective)
      .rotateAxisAngle(1,0,0,pitch).rotateAxisAngle(0,0,1,yaw).scale(scale,scale,scale)
      .translate(-pivot, 0)
    // Ease in as the extended glass takes over, and resolve to the sharp
    // controls before handing the gradient lettering back to the DOM.
    const amount = reduced ? 0 : strength * smooth(dropTime / 350) * (1 - smooth((b - .35) / .55))
    const lens = landingFocus(view, scale, h, amount, items.current[0]?.cx ?? .035 * length)
    layer.current!.style.visibility = landing ? 'visible' : 'hidden'
    if (landing) {
      const ink = smooth((b - .27) / .68)
      layer.current.style.setProperty('--landing-ink', String(ink))
      if (ink === 1 && spectrum.current) {
        spectrum.current.dispose()
        spectrum.current = undefined
      }
      // Resolve all drops first. Every layer sees the same plane this frame,
      // including the outgoing label while focus passes to its successor.
      const drops = []
      for (const [i, item] of items.current.entries()) {
        const {node, mirror, x:ox, y:oy, cx, cy} = item
        const closeUp = node.matches('.brand-button,.device-link,.more-anchor')
        const beat = (i ? starts.current[i - 1] ?? Infinity : 0) + (beats[i] ?? 40)
        if (starts.current[i] === undefined && dropTime >= beat) {
          // Test framing only at launch. Re-clamping height as the camera retreats
          // can lift a partially visible word back up in the middle of its fall.
          const room = visibleHeight(view, w, h, ox, oy, item.width, item.height)
          const leading = Math.max(.2, .53 - .18 * (i - 2))
          const ready = !closeUp || reduced || room >= 12 || (i < 2
            ? visibleHeight(view, w, h * 1.06, ox + item.width * .14, oy, item.width * .72, item.height) >= 12
            : visibleHeight(view, w, h * 1.14, ox, oy, item.width * leading, item.height) >= 8)
          if (ready) {
            starts.current[i] = closeUp ? dropTime : beat
            heights.current[i] = item.softDrop ? 14 : Math.max(closeUp ? 12 : 0, room)
          }
        }
        const start = starts.current[i] ?? Infinity
        const duration = closeUp || item.softDrop ? dropMs : 1080
        const progress = reduced ? 1 : clamp((dropTime - start) / duration)
        // Keep queued controls out of the perspective near plane entirely.
        if (!progress) {
          node.style.visibility = mirror.style.visibility = 'hidden'
          node.style.transform = mirror.style.transform = 'none'
          continue
        }
        const airborne = 1 - fall(item.softDrop ? progress * (.64 + .36 * progress) : progress)
        const z = (3 + (heights.current[i] ?? 0) * airborne) * (1 - b)
        // Offscreen utilities can pass behind the camera during the low orbit.
        // Keep the whole box in front of the lens before dividing by perspective.
        const nearW = view.m44 + view.m34 * z + view.m14 * ox + view.m24 * oy
          + Math.min(0, view.m14 * item.width) + Math.min(0, view.m24 * item.height)
        if (nearW < .05) {
          node.style.visibility = mirror.style.visibility = 'hidden'
          continue
        }
        node.style.visibility = 'inherit'
        drops.push({ item, progress, closeUp, airborne, z })
        if (!node.matches('.nav-divider')) {
          // The last few controls launch offscreen. Keep focus on the visible
          // subject until the pullback brings their landing points into view.
          const target = view.transformPoint(new DOMPoint(cx, cy, z))
          const edge = Math.max(Math.abs(target.x) / w, Math.abs(target.y) / h)
          const visible = target.w > 0 ? smooth((.5 - edge / target.w) / .14) : 0
          const follow = smooth(progress / (closeUp ? .26 : .42))
          lens.focus.depth = mix(lens.focus.depth, target.z, follow * visible)
        }
      }
      for (const { item, progress, closeUp, airborne, z } of drops) {
        const {node, mirror, x:ox, y:oy, cx, cy, originX, originY, softDrop} = item
        // Project the item's lowest corner so the whole silhouette starts above
        // the frame. Ease the extra travel to zero without crossing the near plane.
        let bottom = 0
        if (airborne > 0) {
          for (const u of [ox, ox + item.width]) {
            for (const v of [oy, oy + item.height]) {
              const point = view.transformPoint(new DOMPoint(u, v, z))
              bottom = Math.max(bottom, h / 2 + point.y / point.w)
            }
          }
        }
        const lift = ((closeUp || softDrop ? bottom : Math.min(h, bottom)) + .045 * h) * airborne
        const fade = softDrop ? smooth(progress / .43) : smooth(progress / .27)
        const alpha = airborne > 0 ? smooth((bottom - lift) / ((softDrop ? .18 : .075) * h)) * fade : 1
        const blur = lens.sigma(lens.depthAt(cx, cy, z), z)
        // Project each item at its height above the glass.
        const matrix = new DOMMatrix().translate(-originX,-originY).multiply(view)
        node.style.transform = new DOMMatrix().translate(0, -lift).multiply(matrix).translate(originX,originY,z).toString()
        const hasInk = spectrum.current && node.matches('.brand-button,.device-link,.more-anchor,.nav-divider,.support-anchor')
        // Fade the high-res canvas directly. Group opacity flattens it before projection.
        node.style.opacity = hasInk ? '1' : String(alpha)
        if (hasInk) {
          node.style.setProperty('--ink-alpha', String(alpha))
          spectrum.current?.focus(node, lens, z)
        }
        // Reflect through the glass plane, fading to the contact shadow on landing.
        const reflection = .17 * strength * alpha * Math.exp(-6 * airborne) * (1 - smooth((progress - .58) / .42))
        mirror.style.visibility = reflection > .001 ? 'inherit' : 'hidden'
        if (reflection > .001) {
          mirror.style.transform = matrix.translate(originX,originY,-z).toString()
          mirror.style.opacity = String(reflection)
          const reflected = lens.sigma(lens.depthAt(cx, cy, -z), -z)
          mirror.style.filter = `blur(${Math.hypot(1.7, reflected)}px)`
        }
        // Diffuse contact shadow, strongest just as each control settles.
        const shadow = .15 * alpha * (1 - b) * (1 - airborne) ** 2
        const shade = shadow > .001
          ? `drop-shadow(${1.7 + airborne * 8}px 0 ${1.6 + airborne * 4}px rgb(30 42 75 / ${shadow}))`
          : ''
        // Filtering the whole projected button flattens its contents at layout
        // resolution. Keep the ink sharp and let the camera handle focus.
        if (hasInk) {
          node.style.setProperty('--contact-shadow', String(shadow))
          node.style.filter = 'none'
        } else {
          node.style.filter = blur > .02 ? `blur(${blur}px) ${shade}` : shade || 'none'
        }
      }
      // Paint visible glyphs after their transforms and focus have been resolved.
      if (drops.length) spectrum.current?.draw()
    }
    return { projection: view.scale(height,height,height), aspect: length / height, focus: lens.focus }
  }

  return <>
    <Iridescence mode="glass" colors={glassColors}
      morphFrom={['#00ae59','#79caff']} ripples={scene !== 'intent-navigation' && scene !== 'intent-zoom'}
      camera={camera} speed={speed} paused={scene === 'intent-navigation' || scene === 'intent-zoom'} />
    <div className="landing-paper" aria-hidden="true"
      style={{ width: `calc(var(--orbit-width) * ${landingWidth})`, aspectRatio: String(length / height) }} />
    <div className="landing-viewport" aria-hidden="true" inert>
      <div className="landing-items" ref={layer}><Contents /><Contents /></div>
    </div>
  </>
}
