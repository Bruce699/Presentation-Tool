import { cubicBezier } from 'motion/react'

// The card pull: zooming a tile up into the window (and back), with each corner on its own clock.
// Opening, the corner nearest the force point (by default the bottom center of the window) sets off first
// and the farthest one last, so the card tilts and stretches as if pulled by its feet, then settles flat.
// Closing runs the other way round: the farthest corner heads back to the tile first, the feet last.

type Point = { x: number; y: number }
type Ease = [number, number, number, number]

export interface PullSettings {
  forcePoint: Point // window px
  stagger: number
  closeStagger: number
  falloff: number
  verticalWeight: number
  finishTogether: boolean
  pullOnClose: boolean
  openEase: Ease
  closeEase: Ease
  tilt: number
  perspective: number
}

export const cardPullDurations = { open: 0.45, close: 0.35 }

export function cardPullSettings(width: number, height: number): PullSettings {
  return {
    forcePoint: { x: width / 2, y: height },
    stagger: 0.08,
    closeStagger: 0.18,
    falloff: 1,
    verticalWeight: 1.6,
    finishTogether: true,
    pullOnClose: true,
    openEase: [0.5, 0, 0, 1],
    closeEase: [0.5, 0, 0, 1],
    tilt: 8,
    perspective: 1400,
  }
}

/** Where the slide sits in the window, and the tile it grows from. */
export type Zoom = { sx: number; sy: number; sw: number; sh: number; tile: DOMRect }

const clamp01 = (t: number) => (t < 0 ? 0 : t > 1 ? 1 : t)
const easeCache = new Map<string, (t: number) => number>()
function easeFn(e: Ease) {
  const key = e.join()
  let fn = easeCache.get(key)
  if (!fn) easeCache.set(key, (fn = cubicBezier(...e)))
  return fn
}

// Corners in order: top-left, top-right, bottom-right, bottom-left.
const cornersOf = (x: number, y: number, w: number, h: number): Point[] => [
  { x, y },
  { x: x + w, y },
  { x: x + w, y: y + h },
  { x, y: y + h },
]

/** Each corner's head start, 0 for the nearest to the force point up to `stagger` for the farthest. */
function delays(tile: DOMRect, s: PullSettings, stagger: number) {
  const d = cornersOf(tile.left, tile.top, tile.width, tile.height).map((c) =>
    Math.hypot(c.x - s.forcePoint.x, (c.y - s.forcePoint.y) * s.verticalWeight),
  )
  const min = Math.min(...d)
  const span = Math.max(...d) - min
  return d.map((di) => (span < 1e-6 ? 0 : stagger * ((di - min) / span) ** s.falloff))
}

/**
 * One run of the pull, opening or closing. It sets off from wherever the card is (`from`: each corner's
 * openness, 0 at the tile and 1 at the full slide, and the lean's direction), so an Escape or click
 * partway through turns the card around on the spot.
 */
export type Leg = { mode: 'enter' | 'leave'; from: number[]; leanFrom: number }
/** Where the card is: each corner's openness and the lean's direction (1 toward the force, -1 away). */
export type Pose = { o: number[]; lean: number }

const leanTarget = (mode: Leg['mode'], s: PullSettings) => (mode === 'leave' && s.pullOnClose ? -1 : 1)

/** A leg setting off from rest: closed in the tile to open, or open to the tile. */
export const restLeg = (mode: Leg['mode'], s: PullSettings): Leg => ({
  mode,
  from: mode === 'enter' ? [0, 0, 0, 0] : [1, 1, 1, 1],
  leanFrom: leanTarget(mode, s),
})

/** How far each corner still has to go, 0 to 1: a turned-around leg is shortened to match. */
export const legLength = (leg: Leg) => Math.max(...leg.from.map((o) => (leg.mode === 'enter' ? 1 - o : o)))

/** The pose `t` of the way (0 to 1, linear time) through a leg. */
export function poseAt(t: number, leg: Leg, z: Zoom, s: PullSettings): Pose {
  const { mode } = leg
  const staggered = mode === 'enter' || s.pullOnClose
  const stagger = !staggered ? 0 : mode === 'enter' ? s.stagger : s.closeStagger
  const pull = delays(z.tile, s, stagger)
  // Opening, the corner nearest the force leads; closing, the farthest.
  const ds = mode === 'enter' ? pull : pull.map((d) => stagger - d)
  const window = (d: number) =>
    clamp01(s.finishTogether ? (t - d) / (1 - d || 1) : (t - d) / (1 - stagger || 1))
  const ease = easeFn(mode === 'enter' ? s.openEase : s.closeEase)
  const target = mode === 'enter' ? 1 : 0
  const lt = leanTarget(mode, s)
  return {
    o: ds.map((d, i) => leg.from[i] + (target - leg.from[i]) * ease(window(d))),
    lean: leg.leanFrom + (lt - leg.leanFrom) * ease(clamp01(t)),
  }
}

/**
 * The projective matrix taking the slide's rect in the window onto the quad `q` (TL, TR, BR, BL),
 * as a CSS matrix3d for an element whose transform-origin is 0 0.
 */
function rectToQuad(x: number, y: number, w: number, h: number, q: Point[]) {
  const [p0, p1, p2, p3] = q
  const dx1 = p1.x - p2.x, dx2 = p3.x - p2.x, dx3 = p0.x - p1.x + p2.x - p3.x
  const dy1 = p1.y - p2.y, dy2 = p3.y - p2.y, dy3 = p0.y - p1.y + p2.y - p3.y
  let g = 0, h2 = 0
  if (Math.abs(dx3) > 1e-9 || Math.abs(dy3) > 1e-9) {
    const det = dx1 * dy2 - dx2 * dy1
    g = (dx3 * dy2 - dx2 * dy3) / det
    h2 = (dx1 * dy3 - dx3 * dy1) / det
  }
  // Unit square → quad.
  const a = p1.x - p0.x + g * p1.x, b = p3.x - p0.x + h2 * p3.x, c = p0.x
  const d = p1.y - p0.y + g * p1.y, e = p3.y - p0.y + h2 * p3.y, f = p0.y
  // Compose with rect → unit square: u = (X - x) / w, v = (Y - y) / h.
  const A = a / w, B = b / h, C = c - A * x - B * y
  const D = d / w, E = e / h, F = f - D * x - E * y
  const G = g / w, H = h2 / h, I = 1 - G * x - H * y
  return `matrix3d(${A},${D},0,${G},${B},${E},0,${H},0,0,1,0,${C},${F},0,${I})`
}

/** The player layer's transform and clip for a pose. */
export function pullFrame(pose: Pose, z: Zoom, s: PullSettings, tileRadius: number) {
  const { o } = pose
  const from = cornersOf(z.tile.left, z.tile.top, z.tile.width, z.tile.height)
  const to = cornersOf(z.sx, z.sy, z.sw, z.sh)
  const q = from.map((p, i) => ({ x: p.x + (to[i].x - p.x) * o[i], y: p.y + (to[i].y - p.y) * o[i] }))
  const open = (o[0] + o[1] + o[2] + o[3]) / 4
  const closed = 1 - open

  let transform = rectToQuad(z.sx, z.sy, z.sw, z.sh, q)
  // A lean toward the force point that swells mid-flight and is gone at both ends.
  // Closing, the far edge leads, so it is the one that leans toward you.
  const lean = pose.lean * s.tilt * 4 * open * closed
  if (Math.abs(lean) > 0.01) {
    const cx = (q[0].x + q[1].x + q[2].x + q[3].x) / 4
    const cy = (q[0].y + q[1].y + q[2].y + q[3].y) / 4
    const dx = s.forcePoint.x - cx, dy = s.forcePoint.y - cy
    const len = Math.hypot(dx, dy) || 1
    transform =
      `translate(${cx}px, ${cy}px) perspective(${s.perspective}px) ` +
      `rotate3d(${dy / len}, ${-dx / len}, 0, ${lean}deg) translate(${-cx}px, ${-cy}px) ${transform}`
  }

  // The clip is in the layer's own space: from the whole window down to the slide, corners rounding.
  const width = (Math.hypot(q[1].x - q[0].x, q[1].y - q[0].y) + Math.hypot(q[2].x - q[3].x, q[2].y - q[3].y)) / 2
  const scale = width / z.sw || 1
  const clipPath =
    `inset(${z.sy * closed}px ${z.sx * closed}px ${z.sy * closed}px ${z.sx * closed}px ` +
    `round ${(tileRadius * closed) / scale}px)`
  return { transform, clipPath }
}
