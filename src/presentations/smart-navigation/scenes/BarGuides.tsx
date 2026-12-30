import { cancelFrame, frame } from 'motion'
import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'

// Construction lines drawn over the bar, measured from the rendered DOM:
// 1. gray: the bar's top and bottom edges, edge to edge across the window
// 2. gray: the bar's left and right ends, top to bottom (completing the box)
// 3. blue: the content band, from the top to the bottom of the G and the avatar, running past the bar
// 4. blue: tight to the sides of the text items that face a gap (not the outer edges of the first and
//    last), reaching well past the bar
// 5. once drawn, each gap gets a dimension line (arrows at both ends) between its lines above the bar,
//    and a tag floating over the line ends showing the padding on each side of a label (half the gap)
//    in the bar's own px

const GRAY = 'rgba(29, 29, 31, 0.2)'
const BLUE = '#4285f4'
const STROKE = 1.5 // stage px
// Blue lines poke out past the box, measured in bar heights:
const BLUE_H_OVERHANG = 0.4 // past each end of the bar
const BLUE_V_REACH = 0.8 // above and below the content band (more than half of each line ends up outside the bar)
const TAG_LIFT = 8 // stage px between the line ends and the tag (≥4px on screen in windows 960px+ wide)
const DIMENSION_RISE = 0.28 // dimension lines sit this far above the bar, in bar heights
const ARROW = { length: 5, half: 3 } // arrowhead size, stage px
const LABEL_FONT = 14 // stage px

const EASE = [0.22, 1, 0.36, 1] as const
const TIMING = {
  grayH: { at: 0, pair: 0.06, duration: 0.7 },
  grayV: { at: 0.25, pair: 0.06, duration: 0.7 },
  blueH: { at: 0.55, pair: 0.06, duration: 0.6 },
  blueV: { at: 0.85, stagger: 0.035, duration: 0.5 },
  // After every line is in (~1.8s): each gap's measure line spreads out, then its label fades up.
  gaps: { at: 1.8, stagger: 0.06, line: 0.3, label: 0.35, labelAfter: 0.12 },
}
// When a gap's size changes, its number rolls: the old one blurs out upward, the new one blurs in rising
// from below. It counts one step at a time towards the measured value, each roll finishing before the next.
const ROLL = { duration: 0.28, ease: EASE }
const ROLL_INTERVAL = 300 // ms between steps
const ROLL_DISTANCE = 8 // stage px

type Line = {
  key: string
  x: number
  y: number
  length: number
  vertical: boolean
  color: string
  delay: number
  duration: number
}

type Gap = { key: string; from: number; to: number; lineY: number; tagY: number; px: number; delay: number }

type Box = { left: number; right: number; top: number; bottom: number }

/** Lines and gap measurements in the overlay's own (unscaled) coordinates. */
function measure(overlay: HTMLElement): { lines: Line[]; gaps: Gap[] } | null {
  const root = overlay.parentElement
  const frame = root?.querySelector('.search-morph-frame')
  const logo = root?.querySelector('.smart-bar > .brand-button .google-mark')
  const avatar = root?.querySelector('.smart-bar .avatar')
  if (!root || !frame || !logo || !avatar) return null

  const origin = overlay.getBoundingClientRect()
  const scale = origin.width / overlay.offsetWidth || 1
  const local = (el: Element): Box => {
    const r = el.getBoundingClientRect()
    return {
      left: (r.left - origin.left) / scale,
      right: (r.right - origin.left) / scale,
      top: (r.top - origin.top) / scale,
      bottom: (r.bottom - origin.top) / scale,
    }
  }
  // The visible window, so the gray guides run edge to edge however wide it is.
  const view: Box = {
    left: -origin.left / scale,
    right: (window.innerWidth - origin.left) / scale,
    top: -origin.top / scale,
    bottom: (window.innerHeight - origin.top) / scale,
  }

  const bar = local(frame)
  // Overlay px per bar px, to label gaps in the bar's own pixels.
  const barUnit = (bar.right - bar.left) / ((frame as HTMLElement).offsetWidth || 1)
  const g = local(logo)
  const face = local(avatar)
  const content = { top: Math.min(g.top, face.top), bottom: Math.max(g.bottom, face.bottom) }

  // Text items, left to right: category labels, More (label through chevron), Support.
  const items: Box[] = [...root.querySelectorAll('.smart-bar .device-link > span')].map(local)
  const more = root.querySelector('.smart-bar .more-button')
  if (more?.firstElementChild && more.lastElementChild) {
    items.push({ ...local(more.firstElementChild), right: local(more.lastElementChild).right })
  }
  const support = root.querySelector('.smart-bar .support-text')
  if (support) items.push(local(support))
  items.sort((a, b) => a.left - b.left)

  const lines: Line[] = []
  const horizontal = (key: string, y: number, from: number, to: number, color: string, delay: number, duration: number) =>
    lines.push({ key, x: from, y, length: to - from, vertical: false, color, delay, duration })
  const vertical = (key: string, x: number, from: number, to: number, color: string, delay: number, duration: number) =>
    lines.push({ key, x, y: from, length: to - from, vertical: true, color, delay, duration })

  const { grayH, grayV, blueH, blueV } = TIMING
  const barHeight = bar.bottom - bar.top
  const blueLeft = bar.left - BLUE_H_OVERHANG * barHeight
  const blueRight = bar.right + BLUE_H_OVERHANG * barHeight
  const blueTop = content.top - BLUE_V_REACH * barHeight
  const blueBottom = content.bottom + BLUE_V_REACH * barHeight
  horizontal('gray-top', bar.top, view.left, view.right, GRAY, grayH.at, grayH.duration)
  horizontal('gray-bottom', bar.bottom, view.left, view.right, GRAY, grayH.at + grayH.pair, grayH.duration)
  vertical('gray-left', bar.left, view.top, view.bottom, GRAY, grayV.at, grayV.duration)
  vertical('gray-right', bar.right, view.top, view.bottom, GRAY, grayV.at + grayV.pair, grayV.duration)
  horizontal('blue-top', content.top, blueLeft, blueRight, BLUE, blueH.at, blueH.duration)
  horizontal('blue-bottom', content.bottom, blueLeft, blueRight, BLUE, blueH.at + blueH.pair, blueH.duration)
  items.forEach((item, i) => {
    const delay = blueV.at + i * 2 * blueV.stagger
    if (i > 0) vertical(`blue-${i}-left`, item.left, blueTop, blueBottom, BLUE, delay, blueV.duration)
    if (i < items.length - 1) vertical(`blue-${i}-right`, item.right, blueTop, blueBottom, BLUE, delay + blueV.stagger, blueV.duration)
  })

  const gaps: Gap[] = items.slice(1).map((item, i) => ({
    key: `gap-${i}`,
    from: items[i].right,
    to: item.left,
    lineY: bar.top - DIMENSION_RISE * barHeight,
    tagY: blueTop,
    // Padding on each side of a label: half the space between two words.
    px: Math.round((item.left - items[i].right) / barUnit / 2),
    delay: TIMING.gaps.at + i * TIMING.gaps.stagger,
  }))
  return { lines, gaps }
}

/** A line across the gap with an arrowhead at each end, tips touching the two lines. */
function DimensionLine({ gap, still }: { gap: Gap; still: boolean }) {
  const from = gap.from + STROKE / 2
  const width = gap.to - STROKE / 2 - from
  const height = ARROW.half * 2
  const mid = ARROW.half
  return (
    <motion.svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      style={{ position: 'absolute', left: from, top: gap.lineY - mid, overflow: 'visible', transformOrigin: '50% 50%' }}
      initial={still ? false : { scaleX: 0, opacity: 0 }}
      animate={{ scaleX: 1, opacity: 1 }}
      transition={{ duration: TIMING.gaps.line, delay: gap.delay, ease: EASE }}
    >
      <line x1={ARROW.length} y1={mid} x2={width - ARROW.length} y2={mid} stroke={BLUE} strokeWidth={STROKE} />
      <path d={`M0 ${mid} L${ARROW.length} 0 L${ARROW.length} ${height} Z`} fill={BLUE} />
      <path d={`M${width} ${mid} L${width - ARROW.length} 0 L${width - ARROW.length} ${height} Z`} fill={BLUE} />
    </motion.svg>
  )
}

/** Shows `value`, stepping towards it one number at a time; each changed digit rolls with a blur. */
function RollingNumber({ value }: { value: number }) {
  const [shown, setShown] = useState(value)
  const lastStep = useRef(0)
  useEffect(() => {
    if (shown === value) return
    const wait = Math.max(0, lastStep.current + ROLL_INTERVAL - performance.now())
    const id = setTimeout(() => {
      lastStep.current = performance.now()
      setShown(n => n + Math.sign(value - n))
    }, wait)
    return () => clearTimeout(id)
  }, [value, shown])
  // One slot per digit, keyed by place (ones, tens…), so only digits that change roll.
  const digits = String(shown).split('')
  return (
    <span style={{ display: 'inline-flex' }}>
      {digits.map((digit, i) => (
        <RollingDigit key={digits.length - 1 - i} digit={digit} />
      ))}
    </span>
  )
}

function RollingDigit({ digit }: { digit: string }) {
  return (
    <span style={{ position: 'relative', display: 'inline-block' }}>
      <AnimatePresence initial={false} mode="popLayout">
        <motion.span
          key={digit}
          style={{ display: 'inline-block' }}
          initial={{ y: ROLL_DISTANCE, opacity: 0, filter: 'blur(3px)' }}
          animate={{ y: 0, opacity: 1, filter: 'blur(0px)', transitionEnd: { filter: 'none' } }}
          exit={{ y: -ROLL_DISTANCE, opacity: 0, filter: 'blur(3px)' }}
          transition={ROLL}
        >
          {digit}
        </motion.span>
      </AnimatePresence>
    </span>
  )
}

/**
 * Place inside the same positioned parent as the bar (it measures its siblings).
 * `still` renders the lines finished, for thumbnails.
 */
export function BarGuides({ visible, still = false }: { visible: boolean; still?: boolean }) {
  const ref = useRef<HTMLDivElement>(null)
  const [guides, setGuides] = useState<{ lines: Line[]; gaps: Gap[] } | null>(null)

  useLayoutEffect(() => {
    if (!visible) {
      setGuides(null)
      return
    }
    // Measure every frame, right after Motion has moved things, and commit in the same frame so the lines
    // stay on the text while the bar animates (and follow resizes). Only re-render when something moved.
    let fontsReady = false
    let last = ''
    const round = (_: string, v: unknown) => (typeof v === 'number' ? Math.round(v * 10) / 10 : v)
    const tick = () => {
      if (!fontsReady || !ref.current) return
      const next = measure(ref.current)
      const signature = JSON.stringify(next, round)
      if (signature !== last) {
        last = signature
        flushSync(() => setGuides(next))
      }
    }
    // Wait for the bar's fonts so the text edges are final.
    document.fonts.ready.then(() => (fontsReady = true))
    frame.postRender(tick, true)
    return () => cancelFrame(tick)
  }, [visible])

  return (
    <div ref={ref} style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}>
      <AnimatePresence>
        {visible && guides && (
          <motion.div key="guides" exit={{ opacity: 0 }} transition={{ duration: 0.3 }}>
            {guides.lines.map(line => {
              const axis = line.vertical ? 'scaleY' : 'scaleX'
              return (
                <motion.div
                  key={line.key}
                  style={{
                    position: 'absolute',
                    left: line.vertical ? line.x - STROKE / 2 : line.x,
                    top: line.vertical ? line.y : line.y - STROKE / 2,
                    width: line.vertical ? STROKE : line.length,
                    height: line.vertical ? line.length : STROKE,
                    background: line.color,
                    transformOrigin: line.vertical ? '50% 0' : '0 50%',
                  }}
                  initial={still ? false : { [axis]: 0 }}
                  animate={{ [axis]: 1 }}
                  transition={{ duration: line.duration, delay: line.delay, ease: EASE }}
                />
              )
            })}
            {guides.gaps.map(gap => (
              <div key={gap.key}>
                <DimensionLine gap={gap} still={still} />
                <motion.div
                  style={{
                    position: 'absolute',
                    left: (gap.from + gap.to) / 2,
                    top: gap.tagY - TAG_LIFT,
                    // Centred over the gap, floating clear of the line ends.
                    translate: '-50% -100%',
                    padding: '2px 5px',
                    borderRadius: 4,
                    background: BLUE,
                    color: '#fff',
                    fontFamily: "'Google Sans Tunable', 'Google Sans', system-ui, sans-serif",
                    fontSize: LABEL_FONT,
                    fontWeight: 500,
                    lineHeight: 1.2,
                    fontVariantNumeric: 'tabular-nums',
                    whiteSpace: 'nowrap',
                  }}
                  initial={still ? false : { opacity: 0, y: 4, filter: 'blur(4px)' }}
                  animate={{ opacity: 1, y: 0, filter: 'blur(0px)', transitionEnd: { filter: 'none' } }}
                  transition={{ duration: TIMING.gaps.label, delay: gap.delay + TIMING.gaps.labelAfter, ease: EASE }}
                >
                  <RollingNumber value={gap.px} />
                </motion.div>
              </div>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
