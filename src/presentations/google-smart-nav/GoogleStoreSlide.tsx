import { useLayoutEffect, useRef } from 'react'
import { cubicBezier } from 'motion'
import type { SceneProps } from '../../engine/types'
import artwork from './google-store.png'
import './google-store.css'

// Horizontal slices of the original transparent Google Store artwork.
const charms = [719, 1036, 1353, 1670]
// Each strike picks up speed. Only the approach changes shape at each beat.
const strikes = [
  { at: 0, rise: 185, peak: 1.03, attack: cubicBezier(.25, .35, .12, 1) },
  { at: 660, rise: 180, peak: 1.038, attack: cubicBezier(.23, .45, .1, 1) },
  { at: 930, rise: 170, peak: 1.046, attack: cubicBezier(.21, .6, .06, 1) },
  { at: 1060, rise: 155, peak: 1.055, attack: cubicBezier(.2, .8, 0, 1) },
]
// Compensate fixed pauses for the slower playback of the motion timeline.
const motionSpeed = 0.75
const openStart = 955 * motionSpeed + 45
const last = charms.length - 1
const returnDuration = 390
const settle = cubicBezier(.3, 0, .32, 1)
const openEnd = openStart + strikes[last].at + strikes[last].rise + returnDuration
const closeStart = openEnd + 4000 * motionSpeed
// Overlap right to left at 100 ms intervals in playback time.
const exitStagger = 100 * motionSpeed
const exitDurations = [210, 195, 180, 170]
const shrink = cubicBezier(.54, 0, .22, 1)
const pinkExit = closeStart + last * exitStagger
const returnStart = pinkExit + 65
const returningO = { at: returnStart, rise: 155, peak: 1.055, attack: cubicBezier(.2, .8, 0, 1) }
const cycle = returnStart + returningO.rise + returnDuration
const letterWidth = 290
// The g's ink begins 16 artwork pixels inside its slice.
const oOffset = (1983 - 1967) / 2 + 2 // Optical adjustment for the curved edges.
const slotWidth = 325
const unit = 132 / (1357 - 883)

function smooth(t: number) {
  const x = Math.max(0, Math.min(1, t))
  return x * x * (3 - 2 * x)
}

function pop(elapsed: number, { rise, peak, attack }: typeof strikes[number]) {
  if (elapsed <= 0) return 0
  if (elapsed < rise) return peak * attack(elapsed / rise)
  if (elapsed < rise + returnDuration) {
    return 1 + (peak - 1) * (1 - settle((elapsed - rise) / returnDuration))
  }
  return 1
}

function charmScale(time: number, i: number) {
  const order = last - i
  const duration = exitDurations[order]
  const elapsed = time - closeStart - order * exitStagger
  if (elapsed < 0) return pop(time - openStart - strikes[i].at, strikes[i])
  return elapsed >= duration ? 0 : 1 - shrink(elapsed / duration)
}

// The layout stays fully expanded. Move each slice by half the missing
// width on its right minus half the missing width on its left.
function pose(time: number) {
  const scales = charms.map((_, i) => charmScale(time, i))
  const gaps = scales.map((scale, i) => (1 - scale) * (i === 0 ? slotWidth - letterWidth : slotWidth))
  let shift = gaps.reduce((sum, gap) => sum + gap, 0) / 2
  const transform = (x: number, scale = 1) => `translate3d(${x * unit}px, 0, 0) scale(${scale})`
  const elapsed = time - returningO.at
  const returningScale = pop(elapsed, returningO)
  const o = 1 - smooth((time - openStart + 45) / 140) + returningScale
  // Ease the letters outward to the o's crest, then share its exact settling curve.
  const expansion = elapsed < returningO.rise
    ? (returningO.peak - 1) * smooth(elapsed / returningO.rise)
    : returningScale - 1
  const push = letterWidth * expansion * .75
  const left = transform(shift - push)
  const right = transform(-shift + push)
  const oCenter = shift - slotWidth * last / 2 - gaps[0] / 2 + oOffset
  const photos = scales.map((scale, i) => {
    const center = shift - gaps[i] / 2
    shift -= gaps[i]
    return transform(center, scale)
  })
  return [left, transform(oCenter, o), ...photos, right]
}

// Sample only moving sections. Shared offsets keep all seven layers
// synchronized on the compositor, including at high refresh rates.
const times = [0]
for (const [start, end] of [[openStart - 45, openEnd], [closeStart, cycle]]) {
  for (let t = start; t < end; t += 5) times.push(t)
  times.push(end)
}
const poses = times.map(pose)


function lettering(left: number, width: number) {
  return (
    <span className="store-slice store-lettering" style={{
      width: width * unit,
      maskImage: `url("${artwork}")`,
      maskSize: `${3840 * unit}px auto`,
      maskPosition: `${-left * unit}px ${-883 * unit}px`,
    }} />
  )
}

function slice(left: number, width: number) {
  return (
    <span className="store-slice" style={{ width: width * unit }}>
      <img src={artwork} alt="" draggable={false} style={{ left: -left * unit }} />
    </span>
  )
}

export function GoogleStoreSlide({ thumbnail }: SceneProps) {
  const mark = useRef<HTMLDivElement>(null)

  useLayoutEffect(() => {
    if (thumbnail) return
    const layers = mark.current!.querySelectorAll(':scope > .store-lettering, .store-o, .store-charm')
    const animations = Array.from(layers, (layer, i) => layer.animate(
      poses.map((frame, j) => ({ offset: times[j] / cycle, transform: frame[i] })),
      { duration: cycle / motionSpeed, iterations: Infinity },
    ))
    return () => animations.forEach(animation => animation.cancel())
  }, [thumbnail])

  return (
    <div className="store-cover">
      <div ref={mark} className="store-mark" role="img" aria-label="Google Store">
        {lettering(13, 654)}
        <span className="store-inset" style={{ minWidth: letterWidth * unit }}>
          {/* Reuse the first o from the artwork in the space reserved for the second. */}
          {!thumbnail && <span className="store-o">{lettering(392, 275)}</span>}
          {charms.map(left => (
            <span key={left} className="store-charm" style={{ width: slotWidth * unit }}>
              {slice(left, 289)}
            </span>
          ))}
        </span>
        {lettering(1967, 1864)}
      </div>
    </div>
  )
}
