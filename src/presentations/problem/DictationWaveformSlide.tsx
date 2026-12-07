import { cubicBezier, useReducedMotion } from 'motion/react'
import { useLayoutEffect, useRef, useState, type CSSProperties, type Ref } from 'react'
import { STAGE_H, STAGE_W } from '../../engine/Stage'
import type { SceneProps } from '../../engine/types'
import { AngerStickerArt } from './Slides'
import { extraPromptParagraphs, promptText } from './promptDemo'
import capturedCover from './captured-cover.png'
import figmaAppIcon from './figma-app-icon.png'
import './waveform.css'

// The sample clock and amplitude curve are adapted from Smart Dictation Kit's public/voice-waveform.js.
const sampleInterval = 80
const barPitch = 14
const barWidth = 7
const playbackSpeed = 0.95
const settleDuration = 2300
const overviewTurnDuration = 630
const overviewCrossfadeDuration = 490
const overviewBarFadeDuration = 132
const overviewWaveScale = 0.46
const overviewColumnWidth = 540
const waveHeight = 208
const canvasHeight = 320
const waveColor = '#64646c'

const screenshotColor = [255, 133, 35] as const
const doodleColor = [255, 32, 60] as const
const linkColor = [55, 124, 236] as const
const figmaMcpLink = 'https://mcp.figma.example/design/DemoNight?node-id=12-34'
const waveformCaptures = [
  { id: 'cover', x: 0.22, side: 'up', delay: 260, label: 'Screenshot of the colorful cover' },
  { id: 'mono', x: 0.51, side: 'down', delay: 2500, label: 'Screenshot of a black-and-white carousel mockup' },
  { id: 'text', x: 0.80, side: 'up', delay: 4700, label: 'Screenshot of a text-only carousel mockup' },
] as const

const doodlePaths = {
  curve: 'M20 69C35 71 56 62 70 47S95 18 119 27M104 13L120 27 104 39',
  loop: 'M14 65C36 73 63 75 76 52C92 24 56 14 52 40C48 59 82 67 116 43M97 40L116 43 107 59',
  pair: 'M16 30Q42 16 67 29M54 16L67 29 49 35M56 66Q82 80 111 59M91 55L111 59 103 76',
} as const

const waveformDoodles = [
  { id: 'curve', screenshot: 'cover', x: 0.22, side: 'up', delay: 260, label: 'Screenshot annotated with a red curved arrow' },
  { id: 'loop', screenshot: 'mono', x: 0.51, side: 'down', delay: 1300, label: 'Screenshot annotated with a red looped arrow' },
  { id: 'pair', screenshot: 'text', x: 0.80, side: 'up', delay: 2400, label: 'Screenshot annotated with two red arrows' },
] as const

const waveformLinks = [
  { id: 'code', x: 0.22, side: 'up', delay: 260, label: 'Carousel layout code', code: `.carousel {
  display: flex;
  gap: 16px;
  padding-inline: 24px;
  overflow-x: auto;
  scroll-snap-type: x mandatory;
}

.carousel > * {
  flex: 0 0 min(82%, 360px);
  scroll-snap-align: start;
  border-radius: 12px;
}` },
  { id: 'figma-component', x: 0.51, side: 'down', delay: 2500, label: 'Mock Figma link for the carousel component', url: figmaMcpLink },
  { id: 'figma-variants', x: 0.80, side: 'up', delay: 4700, label: 'Mock Figma link for the carousel variants', url: 'https://mcp.figma.example/design/CarouselVariants?node-id=56-78' },
] as const

type WaveformMarker = typeof waveformCaptures[number] | typeof waveformDoodles[number] | typeof waveformLinks[number]
type MarkerColor = readonly [number, number, number]
type ScheduledAttachment = WaveformMarker & { arrival: number; color: MarkerColor }

const scheduledAttachments: readonly ScheduledAttachment[] = [
  ...waveformCaptures.map((marker) => ({ ...marker, arrival: marker.delay, color: screenshotColor })),
  ...waveformDoodles.map((marker) => ({ ...marker, arrival: marker.delay + 6500, color: doodleColor })),
  ...waveformLinks.map((marker) => ({ ...marker, arrival: marker.delay + 10900, color: linkColor })),
]

const stillAttachments = scheduledAttachments.filter(({ id }) => id === 'cover' || id === 'loop' || id === 'figma-variants')

function WaveformAttachments({ markers, anchors }: {
  markers: readonly ScheduledAttachment[]
  anchors: { current: Array<HTMLDivElement | null> }
}) {
  return markers.map((marker, index) => {
    const { id, x, side, arrival } = marker
    return (
      <div
        key={id}
        ref={(element) => { anchors.current[index] = element }}
        className={`problem-waveform-capture problem-waveform-capture--${side}`}
        style={{ left: `${x * 100}%`, '--capture-delay': `${arrival}ms` } as CSSProperties}
      >
        <AttachmentPreview marker={marker} />
      </div>
    )
  })
}

function AttachmentPreview({ marker }: { marker: WaveformMarker }) {
  const doodle = 'screenshot' in marker ? marker : undefined
  const variant = doodle?.screenshot ?? ('url' in marker ? 'link' : marker.id)
  let content
  if ('code' in marker) {
    content = <pre className="problem-waveform-capture__code"><code>{marker.code}</code></pre>
  } else if ('url' in marker) {
    const pathStart = marker.url.indexOf('/design/')
    content = (
      <span className="problem-waveform__draft-link">
        {marker.url.slice(0, pathStart)}<wbr />{marker.url.slice(pathStart)}
      </span>
    )
  } else if (variant === 'cover') {
    content = <img src={capturedCover} alt="" />
  } else {
    content = (
      <div className="problem-waveform-capture__mock" aria-hidden="true">
        <div className="problem-waveform-capture__mock-header"><i /><i /></div>
        <div className="problem-waveform-capture__mock-content"><span /><span /></div>
      </div>
    )
  }

  return (
    <div
      className={`problem-waveform-capture__preview problem-waveform-capture__preview--${variant}`}
      role={'code' in marker || 'url' in marker ? undefined : 'img'}
      aria-label={marker.label}
    >
      {content}
      {doodle && (
        <svg className="problem-waveform-capture__doodle" viewBox="0 0 136 90" aria-hidden="true">
          <path d={doodlePaths[doodle.id]} />
        </svg>
      )}
    </div>
  )
}

const overviewRows = [
  {
    prompt: 'Make the image carousel full width, and let the next cover peek in from the right so it’s clear you can swipe. Keep the main image large enough to read at a glance. Give the first card a little space from the edge, and use that same inset for the caption and the title above it.',
    images: [waveformCaptures[0], waveformDoodles[0]],
  },
  {
    prompt: 'Tighten the gap between the tall black-and-white cards and keep their heights aligned. I want the second card to feel like it belongs to the same row, even when only a sliver is visible. Keep the borders subtle and let the contrast in the artwork do most of the work.',
    images: [waveformDoodles[1], waveformCaptures[1]],
  },
  {
    prompt: 'Move the text carousel below the description. Give each line more breathing room, and keep the cards just wide enough to read without feeling like another full page. Leave a small piece of the next card visible on the right so this one still feels swipeable, even without images.',
    images: [waveformCaptures[2], waveformDoodles[2]],
  },
  {
    prompt: 'Have each card snap gently into place as you scroll. Keep a 16-pixel gap between cards and give the rail a little padding on both sides, so the first and last cards can settle at the same inset. On a smaller screen, keep enough of the next card visible to show that the row continues.',
    right: waveformLinks[0],
  },
  {
    prompt: 'Use our Figma carousel component for the shared layout and spacing. Start with the base instance, then swap in the right content for each row. Keep the controls and selection states consistent, and check the spacing on the narrow layout before making any overrides to the component.',
    left: waveformLinks[1],
  },
  {
    prompt: 'Match the Figma variants for the image, black-and-white, and text cards. Keep their corner treatment and swipe behavior consistent, but let the artwork and copy determine how much space each card needs. Test short and long captions for a comfortable fit.',
    right: waveformLinks[2],
  },
] as const satisfies readonly { prompt: string; images?: readonly WaveformMarker[]; left?: WaveformMarker; right?: WaveformMarker }[]

const overviewRowHeight = 152
const transcriptInsertStart = 250
const transcriptInsertInterval = 610
const transcriptInsertDuration = 490

function WaveformOverview({ inserting, thumbnail }: { inserting: boolean; thumbnail?: boolean }) {
  const viewportRef = useRef<HTMLDivElement>(null)
  const followInsertions = useRef(true)
  const [splits, setSplits] = useState<number[]>([])

  useLayoutEffect(() => {
    const viewport = viewportRef.current
    if (!viewport) return
    const measure = document.createElement('p')
    Object.assign(measure.style, { position: 'absolute', visibility: 'hidden', margin: '0' })
    viewport.append(measure)
    const range = document.createRange()
    const offsets = overviewRows.flatMap((row) => {
      if (!('images' in row)) return []
      const paragraph = viewport.querySelector('p')
      if (!paragraph) return [row.prompt.indexOf('. ') + 2]
      const style = getComputedStyle(paragraph)
      Object.assign(measure.style, {
        width: `${overviewColumnWidth}px`,
        fontFamily: style.fontFamily,
        fontSize: style.fontSize,
        fontWeight: style.fontWeight,
        lineHeight: style.lineHeight,
        letterSpacing: style.letterSpacing,
      })
      measure.textContent = row.prompt
      const node = measure.firstChild!
      let line = 0
      let top = -Infinity
      for (const word of row.prompt.matchAll(/\S+/g)) {
        range.setStart(node, word.index)
        range.setEnd(node, word.index + 1)
        const y = range.getBoundingClientRect().top
        if (y > top + 1) {
          if (++line === 3) return [word.index]
          top = y
        }
      }
      return [row.prompt.indexOf('. ') + 2]
    })
    measure.remove()
    setSplits(offsets)
  }, [])

  useLayoutEffect(() => {
    const viewport = viewportRef.current
    if (!viewport) return
    viewport.scrollTop = 0
    followInsertions.current = true
    for (const row of viewport.querySelectorAll<HTMLElement>('.problem-waveform-overview__row')) {
      row.querySelectorAll<HTMLElement>('[data-slot]').forEach((slot) => slot.removeAttribute('style'))
      row.querySelectorAll<HTMLElement>('[data-card]').forEach((card) => {
        card.removeAttribute('style')
        delete card.dataset.moving
      })
      const paragraph = row.querySelector('p')
      if (paragraph) row.style.setProperty('--prompt-inset', `${Math.max(0, (overviewRowHeight - paragraph.offsetHeight) / 2)}px`)
    }
    if (!inserting) return

    const slots = Array.from(viewport.querySelectorAll<HTMLElement>('[data-slot]'), (gap) => {
      const row = gap.closest('li')
      const card = row?.querySelector<HTMLElement>(`[data-card="${gap.dataset.slot}"]`)
      const preview = card?.firstElementChild as HTMLElement | null
      if (!card || !preview) return null
      const image = card.dataset.image === 'true'
      const code = preview.classList.contains('problem-waveform-capture__preview--code')
      const startScale = code ? 0.5 : 0.92
      const endScale = image ? overviewColumnWidth / preview.offsetWidth : 1
      return { gap, card, image, startScale, endScale, width: preview.offsetWidth, height: preview.offsetHeight * endScale + 32 }
    }).filter((slot) => slot !== null)
    const animate = !thumbnail && !window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const started = performance.now()
    const end = transcriptInsertStart + (slots.length - 1) * transcriptInsertInterval + transcriptInsertDuration
    let frame = 0

    const render = (elapsed: number) => {
      // Open the text first, then bring the existing card into the space it just made.
      for (const [index, slot] of slots.entries()) {
        const time = elapsed - transcriptInsertStart - index * transcriptInsertInterval
        const opens = scrollEase(Math.max(0, Math.min(1, time / transcriptInsertDuration)))
        if (opens > 0) slot.gap.style.display = 'block'
        slot.gap.style.height = `${slot.height * opens}px`
      }
      for (const [index, slot] of slots.entries()) {
        const time = elapsed - transcriptInsertStart - index * transcriptInsertInterval
        if (time < 80) continue
        const move = scrollEase(Math.min(1, (time - 80) / (transcriptInsertDuration - 80)))
        const side = slot.card.classList.contains('problem-waveform-overview__attachment--left') ? -1 : 1
        const startX = side * (overviewColumnWidth / 2 + 154)
        const endY = slot.gap.offsetTop + slot.height / 2
        slot.card.dataset.moving = 'true'
        slot.card.style.setProperty('--card-x', `${startX * (1 - move)}px`)
        slot.card.style.setProperty('--card-y', `${overviewRowHeight / 2 + (endY - overviewRowHeight / 2) * move}px`)
        slot.card.style.setProperty('--card-scale', `${slot.startScale + (slot.endScale - slot.startScale) * move}`)
        if (!slot.image) slot.card.style.setProperty('--card-width', `${slot.width + (overviewColumnWidth - slot.width) * move}px`)
      }
    }

    const tick = (now: number) => {
      const elapsed = now - started
      render(elapsed)
      const index = Math.floor((elapsed - transcriptInsertStart + 125) / transcriptInsertInterval)
      const slot = slots[Math.min(index, slots.length - 1)]
      if (slot?.gap.offsetHeight && followInsertions.current) {
        const bounds = viewport.getBoundingClientRect()
        const distance = (slot.gap.getBoundingClientRect().top - bounds.top) * viewport.clientHeight / bounds.height
        const target = Math.min(viewport.scrollHeight - viewport.clientHeight, Math.max(0, viewport.scrollTop + distance - viewport.clientHeight * 0.37))
        viewport.scrollTop += (target - viewport.scrollTop) * 0.13
      }
      if (elapsed < end + 250) frame = requestAnimationFrame(tick)
    }

    if (animate) frame = requestAnimationFrame(tick)
    else render(end)
    return () => cancelAnimationFrame(frame)
  }, [inserting, splits, thumbnail])

  return (
    <div
      ref={viewportRef}
      className="problem-waveform-overview-viewport"
      role="region"
      aria-label="Dictated prompts and their attachments"
      tabIndex={inserting && !thumbnail ? 0 : undefined}
      onWheel={() => { followInsertions.current = false }}
      onTouchStart={() => { followInsertions.current = false }}
      onKeyDown={(event) => {
        if (!inserting) return
        if (event.key === 'ArrowUp' || event.key === 'ArrowDown') event.stopPropagation()
        if (['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' '].includes(event.key)) followInsertions.current = false
      }}
    >
      <ol className="problem-waveform-overview">
        {overviewRows.map((row, index) => {
          const hasImages = 'images' in row
          const split = hasImages ? splits[index] ?? row.prompt.length : row.prompt.length
          const attachments = hasImages ? row.images : ['left' in row ? row.left : row.right]
          return (
            <li className="problem-waveform-overview__row" key={row.prompt} style={{ '--row-delay': `${index * 48}ms` } as CSSProperties}>
              <p>
                <span>{row.prompt.slice(0, split)}</span>
                {hasImages && <span className="problem-waveform-overview__gap" data-slot={row.images[0].id} aria-hidden="true" />}
                {hasImages && <span>{row.prompt.slice(split)}</span>}
              </p>
              <div className="problem-waveform-overview__gap" data-slot={attachments.at(-1)?.id} aria-hidden="true" />
              {attachments.map((marker, attachmentIndex) => (
                <div
                  className={`problem-waveform-overview__attachment problem-waveform-overview__attachment--${hasImages ? (attachmentIndex === 0 ? 'left' : 'right') : ('left' in row ? 'left' : 'right')}`}
                  key={marker.id}
                  data-card={marker.id}
                  data-image={hasImages}
                >
                  <AttachmentPreview marker={marker} />
                </div>
              ))}
            </li>
          )
        })}
      </ol>
    </div>
  )
}

function noise(seed: number) {
  let bits = Math.imul(seed ^ (seed >>> 16), 0x7feb352d)
  bits = Math.imul(bits ^ (bits >>> 15), 0x846ca68b)
  return ((bits ^ (bits >>> 16)) >>> 0) / 4294967296
}

function smoothNoise(position: number, seed: number) {
  const sample = Math.floor(position)
  const fraction = position - sample
  const blend = fraction * fraction * (3 - 2 * fraction)
  const a = noise(sample + seed)
  const b = noise(sample + seed + 1)
  return a + (b - a) * blend
}

function speechLevel(index: number) {
  const phrase = smoothNoise(index / 21, 137)
  const syllable = smoothNoise(index / (3.1 + 3.8 * phrase), 239)
  const breath = smoothNoise(index / 8, 389)
  const texture = 0.68 + 0.32 * noise(index + 457)
  const emphasis = Math.max(0, syllable - 0.22) ** 1.35
  return 0.0015 + 0.016 * breath ** 2 + (0.13 + 0.39 * phrase ** 2) * emphasis * texture
}

function barAppearance(index: number) {
  const signal = Math.max(0, speechLevel(index) - 0.0003)
  const amplitude = Math.pow(1 - Math.exp(-signal * 7), 0.55)
  return {
    height: barWidth + amplitude * (waveHeight - barWidth),
    alpha: signal > 0 ? 0.55 + 0.35 * amplitude : 0.42 + 0.05 * (1 + Math.sin(index * 1.7)),
  }
}

const pointerPath = 'M2 2v23l6-6 5 9 4-2-5-9h9z'
const figmaQuote = '“Oh, we have a Figma component for this!”'
const transcript = [`${promptText} ${figmaQuote}`, ...extraPromptParagraphs].join('\n\n')

function StopDictation() {
  return (
    <div className="problem-waveform__stop-action">
      <div className="problem-waveform__stop problem-comparison__badge" role="img" aria-label="Stop dictation">
        <span className="problem-waveform__stop-square" aria-hidden="true" />
      </div>
      <svg className="problem-waveform__stop-cursor" viewBox="0 0 25 30" aria-hidden="true">
        <path d={pointerPath} />
      </svg>
    </div>
  )
}

const scrollEase = cubicBezier(0.5, 0, 0, 1)
const scrollGestures = [
  { start: 160, end: 640, from: 0, to: 0.56 },
  { start: 860, end: 1390, from: 0.56, to: 1 },
] as const
const scrollEnd = scrollGestures[1].end
const pasteDelay = 240
const sendTime = 870
type ComposerPhase = 'draft' | 'scroll' | 'paste' | 'send'

function ComposerActions() {
  return (
    <div className="problem-waveform__composer-actions" aria-hidden="true">
      <span>+</span>
      <div>
        <svg width="27" height="27" viewBox="0 0 24 24">
          <rect x="9" y="2.5" width="6" height="11" rx="3" />
          <path d="M5.5 12a6.5 6.5 0 0 0 13 0M12 19v3" />
        </svg>
        <span className="problem-waveform__composer-send">↑</span>
      </div>
    </div>
  )
}

function ComposerStickers({ instant }: { instant: boolean }) {
  return [-14, 16].map((angle, index) => (
    <div
      key={angle}
      aria-hidden="true"
      className={[
        'problem-sticker',
        'problem-waveform__composer-sticker',
        !instant && 'problem-sticker--pop',
      ].filter(Boolean).join(' ')}
      style={{
        '--sticker-angle': `${angle}deg`,
        '--sticker-start-angle': `${angle - 8}deg`,
        '--sticker-overshoot-angle': `${angle + 4}deg`,
        '--sticker-delay': `${index * 145}ms`,
      } as CSSProperties}
    ><AngerStickerArt /></div>
  ))
}

function TranscriptText({
  ref,
  hasLink,
  animateLink,
}: {
  ref: Ref<HTMLDivElement>
  hasLink: boolean
  animateLink?: boolean
}) {
  return (
    <div
      className="problem-waveform__transcript"
      ref={ref}
      role="textbox"
      aria-label="Transcribed dictation"
      aria-readonly="true"
      aria-multiline="true"
      tabIndex={0}
      onKeyDown={(event) => {
        if (['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End'].includes(event.key)) event.stopPropagation()
      }}
    >
      {transcript}
      {hasLink && (
        <div className="problem-waveform__link-line">
          <span
            className={animateLink ? 'problem-waveform__draft-link problem-waveform__draft-link--paste' : 'problem-waveform__draft-link'}
            data-link={figmaMcpLink}
          >{figmaMcpLink}</span>
        </div>
      )}
    </div>
  )
}

// An enlarged version of the kit's composer, with local playback for the draft and send.
function TranscriptComposer({ phase, thumbnail }: { phase: ComposerPhase; thumbnail?: boolean }) {
  const input = useRef<HTMLDivElement>(null)
  const [atBottom, setAtBottom] = useState(false)
  const [pasted, setPasted] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const reducedMotion = useReducedMotion()
  const instant = Boolean(thumbnail || reducedMotion)
  const hasLink = phase === 'send' || (phase === 'paste' && (pasted || instant))
  const sent = phase === 'send' && (submitted || instant)
  const showStickers = phase === 'send' || phase === 'paste' || (phase === 'scroll' && (atBottom || instant))

  useLayoutEffect(() => {
    if (phase !== 'scroll') return
    const editor = input.current
    if (!editor) return

    setAtBottom(false)
    if (instant) return

    editor.scrollTop = 0
    const started = performance.now()
    let frame = 0
    const scroll = (now: number) => {
      const elapsed = now - started
      const [first, second] = scrollGestures
      const gesture = elapsed < second.start ? first : second
      const progress = scrollEase(Math.max(0, Math.min(1, (elapsed - gesture.start) / (gesture.end - gesture.start))))
      editor.scrollTop = (editor.scrollHeight - editor.clientHeight) * (gesture.from + (gesture.to - gesture.from) * progress)
      if (elapsed >= scrollEnd) setAtBottom(true)
      else frame = requestAnimationFrame(scroll)
    }
    frame = requestAnimationFrame(scroll)
    return () => cancelAnimationFrame(frame)
  }, [instant, phase])

  useLayoutEffect(() => {
    setPasted(false)
    if (phase !== 'paste' || instant) return
    const paste = window.setTimeout(() => setPasted(true), pasteDelay)
    return () => window.clearTimeout(paste)
  }, [instant, phase])

  useLayoutEffect(() => {
    setSubmitted(false)
    if (phase !== 'send' || instant) return
    const send = window.setTimeout(() => setSubmitted(true), sendTime)
    return () => window.clearTimeout(send)
  }, [instant, phase])

  useLayoutEffect(() => {
    const editor = input.current
    if (!editor) return
    if (phase === 'paste' && hasLink && !instant) {
      const from = editor.scrollTop
      const to = editor.scrollHeight - editor.clientHeight
      const start = performance.now()
      let frame = 0
      const reveal = (now: number) => {
        const elapsed = Math.min(1, (now - start) / 440)
        editor.scrollTop = from + (to - from) * scrollEase(elapsed)
        if (elapsed < 1) frame = requestAnimationFrame(reveal)
      }
      frame = requestAnimationFrame(reveal)
      return () => cancelAnimationFrame(frame)
    }

    if (hasLink || phase === 'paste' || (phase === 'scroll' && instant)) editor.scrollTop = editor.scrollHeight
    else if (phase === 'draft') editor.scrollTop = 0
  }, [hasLink, instant, phase, sent])

  return (
    <>
      <section className={sent ? 'problem-waveform__composer problem-waveform__composer--sent' : 'problem-waveform__composer'} aria-label="Dictation composer">
        <div className="problem-waveform__draft-area">
          {sent ? (
            <span className="problem-waveform__placeholder">Ask anything</span>
          ) : (
            <TranscriptText ref={input} hasLink={hasLink} animateLink={phase === 'paste' && !instant} />
          )}
        </div>
        <ComposerActions />
        {phase === 'send' && !sent && (
          <svg className="problem-waveform__send-cursor" viewBox="0 0 25 30" aria-hidden="true">
            <path d={pointerPath} />
          </svg>
        )}
      </section>
      {showStickers && (
        <div className="problem-waveform__sticker-layer" aria-hidden="true">
          <ComposerStickers instant={instant} />
        </div>
      )}
    </>
  )
}

type CapturedSample = { index: number; height: number }

export function DictationWaveformSlide({ sceneId, step, thumbnail }: SceneProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const sampleTime = useRef(0)
  const attachmentRun = useRef<{ started: number; samples: Array<CapturedSample | undefined> } | null>(null)
  const captureAnchors = useRef<Array<HTMLDivElement | null>>([])
  const reducedMotion = useReducedMotion()
  const still = Boolean(thumbnail || reducedMotion)
  const settling = sceneId === 'dictation-waveform-settle'
  const overview = sceneId === 'dictation-waveform-overview'
  const inserting = overview && step > 0
  const attaching = sceneId === 'dictation-waveform-captures'
  const speed = attaching || settling || sceneId === 'dictation-waveform-return' ? playbackSpeed * 1.1 : playbackSpeed
  const markers = still ? (attaching ? stillAttachments : undefined) : (attaching || settling ? scheduledAttachments : undefined)
  const stopAction = sceneId === 'dictation-waveform-stop'
  const composerPhase = ({
    'dictation-transcript-scroll': 'scroll',
    'dictation-transcript-paste': 'paste',
    'dictation-transcript-send': 'send',
  } as Partial<Record<string, ComposerPhase>>)[sceneId] ?? 'draft'
  const restored = sceneId === 'dictation-transcript-restored' || composerPhase !== 'draft'
  const transcribed = sceneId === 'dictation-transcript' || restored
  const stopped = sceneId === 'dictation-waveform-figma' || stopAction || transcribed

  useLayoutEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const animate = !still
    const motionAllowed = animate && !stopped && !overview
    const stretching = animate && overview
    const targetLength = overviewColumnWidth / overviewWaveScale
    const drawingHeight = stretching ? Math.ceil(targetLength) + barWidth * 2 : canvasHeight
    const started = performance.now()
    const initialMotion = sampleTime.current
    let width = STAGE_W
    let frame = 0
    const previousRun = settling && motionAllowed ? attachmentRun.current : null
    const captured = previousRun?.samples ?? (markers ?? []).map<CapturedSample | undefined>(() => undefined)
    if (attaching) attachmentRun.current = { started, samples: captured }
    else if (!settling) attachmentRun.current = null

    let braking: { at: number; motion: number } | undefined

    const paint = (now: number) => {
      const elapsed = Math.max(0, now - started)
      let motion = motionAllowed ? initialMotion + speed * elapsed : initialMotion
      if (settling && motionAllowed) {
        // A card is clear once its right edge has crossed the left edge of the canvas.
        const clear = captured.every((sample) => !sample || width + barWidth / 2 + (sample.index - motion / sampleInterval) * barPitch < -180)
        if (clear) braking ??= { at: now, motion }
        if (braking) {
          const t = Math.min(1, (now - braking.at) / settleDuration)
          // Integral of the smoothstep velocity ramp from full speed to zero.
          motion = braking.motion + speed * settleDuration * (t - t ** 3 + 0.5 * t ** 4)
        }
      }
      sampleTime.current = motion
      const newest = Math.floor(motion / sampleInterval)
      const phase = (motion % sampleInterval) / sampleInterval * barPitch
      const bars = Math.ceil(width / barPitch) + 1
      const fadeWidth = width * 0.055
      const rightEdge = width + barWidth / 2
      const canvasInset = (width - STAGE_W) / 2
      const captureBars = new Map<number, { height: number; tint: number; color: MarkerColor }>()
      if (markers) for (const [i, capture] of markers.entries()) {
        const preview = captureAnchors.current[i]
        const captureElapsed = previousRun ? now - previousRun.started : elapsed
        let sample = captured[i]
        if ((!sample && settling) || (motionAllowed && captureElapsed < capture.arrival)) {
          if (preview) preview.style.visibility = 'hidden'
          continue
        }
        if (preview) preview.style.visibility = ''
        if (!sample) {
          const index = motionAllowed
            ? newest
            : Math.round((canvasInset + capture.x * STAGE_W - rightEdge) / barPitch + motion / sampleInterval)
          let height = barAppearance(index).height
          for (let j = 0; j < bars; j++) height = Math.max(height, barAppearance(newest - j).height)
          sample = { index, height: height * 0.9 }
          captured[i] = sample
        }

        const { index } = sample
        const tint = motionAllowed ? scrollEase(Math.min(1, (captureElapsed - capture.arrival) / 440)) : 1
        const naturalHeight = barAppearance(index).height
        const height = naturalHeight + (sample.height - naturalHeight) * tint
        captureBars.set(index, { height, tint, color: capture.color })

        if (preview) {
          const x = rightEdge + (index - newest) * barPitch - phase - canvasInset
          preview.style.left = `${x}px`
          preview.style.top = `calc(50% + ${height * (capture.side === 'up' ? -0.5 : 0.5)}px)`
        }
      }

      const turn = stretching ? scrollEase(Math.min(1, elapsed / overviewTurnDuration)) : 0
      ctx.clearRect(0, 0, width, drawingHeight)
      for (let i = 0; i < bars; i++) {
        const x = rightEdge - i * barPitch - phase
        const index = newest - i
        const bar = barAppearance(index)
        const capture = captureBars.get(index)
        const height = capture?.height ?? bar.height
        const tint = capture?.tint ?? 0
        const edge = Math.max(0, Math.min(1, x / fadeWidth, capture ? 1 : (width - x) / fadeWidth))
        if (capture) {
          const [r, g, b] = capture.color
          const red = Math.round(100 + (r - 100) * tint)
          const green = Math.round(100 + (g - 100) * tint)
          const blue = Math.round(108 + (b - 108) * tint)
          ctx.fillStyle = `rgb(${red}, ${green}, ${blue})`
        } else {
          ctx.fillStyle = waveColor
        }
        ctx.globalAlpha = (bar.alpha + (1 - bar.alpha) * tint) * edge
        ctx.beginPath()
        // Stretch along each bar's long axis while preserving its position and the waveform's pitch.
        const finalLength = targetLength * (0.94 + 0.06 * height / waveHeight)
        const length = height + (finalLength - height) * turn
        ctx.roundRect(x - barWidth / 2, (drawingHeight - length) / 2, barWidth, length, barWidth / 2)
        ctx.fill()
      }

      ctx.globalAlpha = 1
    }

    const resize = () => {
      const stageScale = Math.min(window.innerWidth / STAGE_W, window.innerHeight / STAGE_H)
      width = thumbnail ? STAGE_W : Math.max(STAGE_W, window.innerWidth / stageScale)
      const density = thumbnail ? 0.35 : Math.min(2, window.devicePixelRatio || 1) * stageScale
      canvas.style.width = `${width}px`
      canvas.style.height = `${drawingHeight}px`
      canvas.width = Math.round(width * density)
      canvas.height = Math.round(drawingHeight * density)
      ctx.setTransform(canvas.width / width, 0, 0, canvas.height / drawingHeight, 0, 0)
      paint(frame ? performance.now() : started)
    }

    const tick = (now: number) => {
      paint(now)
      if ((motionAllowed && (!braking || now - braking.at < settleDuration)) || (stretching && now - started < overviewTurnDuration)) {
        frame = requestAnimationFrame(tick)
      }
    }

    resize()
    if (motionAllowed || stretching) frame = requestAnimationFrame(tick)
    if (!thumbnail) window.addEventListener('resize', resize)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('resize', resize)
    }
  }, [attaching, markers, overview, settling, speed, still, stopped, thumbnail])

  return (
    <div className={[
      'problem-waveform',
      stopped && 'problem-waveform--stopped',
      transcribed && 'problem-waveform--transcribed',
      restored && 'problem-waveform--restored',
      overview && 'problem-waveform--overview',
      inserting && 'problem-waveform--inserting',
      thumbnail && 'problem-waveform--thumbnail',
    ].filter(Boolean).join(' ')} style={overview ? {
      '--overview-wave-scale': overviewWaveScale,
      '--overview-column-width': `${overviewColumnWidth}px`,
      '--overview-row-height': `${overviewRowHeight}px`,
      '--overview-turn-time': `${overviewTurnDuration}ms`,
      '--overview-crossfade-time': `${overviewCrossfadeDuration}ms`,
      '--overview-bar-fade-time': `${overviewBarFadeDuration}ms`,
    } as CSSProperties : undefined}>
      <canvas
        ref={canvasRef}
        role="img"
        aria-label={stopped ? 'Paused dictation waveform' : 'A full-width dictation waveform scrolling through varied speech volumes'}
        aria-hidden={transcribed || overview}
      />
      {markers && <WaveformAttachments markers={markers} anchors={captureAnchors} />}
      {overview && <WaveformOverview inserting={inserting} thumbnail={thumbnail} />}
      {stopped && (
        <p className={thumbnail ? 'problem-waveform__caption' : 'problem-waveform__caption problem-waveform__caption--enter'}>
          {figmaQuote}
        </p>
      )}
      {(stopAction || (transcribed && !restored && !thumbnail)) && <StopDictation />}
      {transcribed && <TranscriptComposer phase={composerPhase} thumbnail={thumbnail} />}
    </div>
  )
}

export function FigmaIconSlide({ thumbnail }: SceneProps) {
  return (
    <div className="problem-figma-icon">
      <img className={thumbnail ? undefined : 'problem-figma-icon__enter'} src={figmaAppIcon} alt="Figma app icon" />
    </div>
  )
}
