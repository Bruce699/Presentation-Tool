import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { STAGE_H } from '../../engine/Stage'
import type { SceneProps } from '../../engine/types'
import {
  buildFastSpeechTimeline,
  buildSpeechTimeline,
  buildTypingTimeline,
  extraPromptParagraphs,
  promptStyle,
  promptText,
  promptTiming,
  speechExpansionDuration,
} from './promptDemo'
import './problem.css'
import dictationMask from './dictation-mask.png'

const settings = {
  buttonSize: 268,
  iconSize: 118,
  greaterThanSize: 48,
  greaterThanWeight: 1.7,
  gap: 110,
  glassOpacity: 0.68,
  glassBlur: 18,
  shadowBlur: 54,
  shadowOffset: 14,
  shadowOpacity: 0.11,
}

// Convert stroke weight from the original icon grid to fixed stage pixels.
const strokeUnit = 118 / 24

const promptIconPose = { scale: 0.3, y: -330 }
const restingIconPose = { scale: 1, y: 0 }
const iconTransition = { duration: 0.42, ease: [0.2, 0.8, 0, 1] } as const

const keyboardFade = { duration: 0.22, ease: 'easeOut' } as const
const speechCenter = { duration: 0.36, delay: 0.18, ease: [0.5, 0, 0, 1] } as const
const stickerPlacements = [
  { x: -287, y: 634, size: 456.3, angle: -17, color: '#d74050' },
  { x: 218, y: 1021, size: 395.46, angle: 16, color: '#ed5860' },
  { x: -253, y: 1459, size: 365.04, angle: 11, color: '#ed5860' },
  { x: 183, y: 2034, size: 476.58, angle: -12, color: '#ce3949' },
]
const angerMark = 'M42 20C43 38 39 44 20 44M61 18C59 37 65 42 83 41M18 62C37 59 43 65 41 83M82 59C65 59 59 66 62 84'

export function AngerStickerArt() {
  return (
    <svg viewBox="0 0 100 100" focusable="false">
      <path d="M42 21Q51 15 61 19L83 42Q90 50 82 60L62 84Q51 90 41 83L18 62Q12 53 20 44Z" fill="#fff9f5" stroke="none" />
      <path d={angerMark} stroke="#fff9f5" strokeWidth={24} />
      <path d={angerMark} stroke="currentColor" strokeWidth={12} />
    </svg>
  )
}

function AngerStickers({ thumbnail }: { thumbnail?: boolean }) {
  return stickerPlacements.map(({ x, y, size, angle, color }, index) => {
    const delay = speechCenter.delay + speechCenter.duration + 0.06 + index * 0.18
    const tilt = index % 2 === 0 ? -1 : 1
    const style = {
      left: `calc(50% + ${x}px)`,
      top: y,
      width: size,
      color,
      '--sticker-angle': `${angle}deg`,
      '--sticker-start-angle': `${angle + 8 * tilt}deg`,
      '--sticker-overshoot-angle': `${angle - 5 * tilt}deg`,
      '--sticker-delay': `${delay}s`,
    } as CSSProperties

    return (
      <div
        key={x}
        aria-hidden="true"
        className={thumbnail ? 'problem-sticker' : 'problem-sticker problem-sticker--pop'}
        data-sticker={index + 1}
        data-sticker-x={x}
        data-sticker-y={y}
        style={style}
      >
        <AngerStickerArt />
      </div>
    )
  })
}

export function PromptComparisonSlide(props: SceneProps) {
  const demo = props.sceneId === 'prompt-demo'
  const frustration = props.sceneId === 'frustration'
  const expanded = props.sceneId === 'speech-expansion' || frustration
  const [transcriptBottom, setTranscriptBottom] = useState(0)

  return (
    <ComparisonSlide {...props} transcriptBottom={transcriptBottom}>
      {(demo || expanded) && (
        <PromptDemo
          expanded={expanded}
          frustration={frustration}
          thumbnail={props.thumbnail}
          onMeasure={props.thumbnail ? undefined : setTranscriptBottom}
        />
      )}
    </ComparisonSlide>
  )
}

function SpokenWords({ words, timeline }: { words: string[]; timeline?: number[] }) {
  return words.map((word, index) => (
    <span key={index} aria-hidden="true">
      <span
        className={timeline ? 'problem-transcripts__word problem-transcripts__spoken' : 'problem-transcripts__word'}
        style={timeline ? { animationDelay: `${timeline[index]}ms` } : undefined}
        data-word={word}
      >
        {word}
      </span>{' '}
    </span>
  ))
}

function SpeechExpansion({ instant, timing }: { instant: boolean; timing: typeof promptTiming }) {
  const [paragraphs] = useState(() => {
    const paragraphs = extraPromptParagraphs.map((text) => ({ text, words: text.split(' ') }))
    const timeline = buildFastSpeechTimeline(paragraphs.flatMap(({ words }) => words), timing)
    let index = 0

    return paragraphs.map((paragraph) => {
      const start = index
      index += paragraph.words.length
      return { ...paragraph, timeline: timeline.slice(start, index) }
    })
  })

  return paragraphs.map(({ text, words, timeline }) => (
    <p className="problem-transcripts__extra" key={text} aria-label={text}>
      <SpokenWords words={words} timeline={instant ? undefined : timeline} />
    </p>
  ))
}

function PromptDemo({
  thumbnail,
  expanded,
  frustration,
  onMeasure,
}: {
  thumbnail?: boolean
  expanded: boolean
  frustration: boolean
  onMeasure?: (bottom: number) => void
}) {
  const reducedMotion = useReducedMotion()
  const instant = Boolean(thumbnail || reducedMotion)

  const style = promptStyle
  const timing = promptTiming
  const [{ text, tokens, words, speechTimeline, typingTimeline }] = useState(() => {
    const text = promptText.trim().replace(/\s+/g, ' ')
    const tokens = text ? text.split(' ') : []
    return {
      text,
      tokens,
      words: tokens.map((word) => Array.from(word)),
      speechTimeline: buildSpeechTimeline(tokens, timing),
      typingTimeline: buildTypingTimeline(text, timing),
    }
  })
  const [typedLength, setTypedLength] = useState(() => expanded ? typingTimeline.length : 0)
  const elapsedTyping = useRef(0)
  const transcript = useRef<HTMLDivElement>(null)

  useLayoutEffect(() => {
    const element = transcript.current
    if (!expanded || !element || !onMeasure) return
    const measure = () => onMeasure(element.offsetTop + element.offsetHeight)
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(element)
    return () => observer.disconnect()
  }, [expanded, onMeasure])

  useEffect(() => {
    if (instant || expanded || typingTimeline.length === 0) return
    const startedAt = performance.now() - elapsedTyping.current
    let cursor = 0
    let timer: number

    function reveal() {
      const elapsed = performance.now() - startedAt
      while (cursor < typingTimeline.length && elapsed >= typingTimeline[cursor]) cursor++
      setTypedLength(cursor)
      if (cursor < typingTimeline.length) {
        timer = window.setTimeout(reveal, Math.max(0, typingTimeline[cursor] - elapsed))
      }
    }

    timer = window.setTimeout(reveal, Math.max(0, timing.startDelay - elapsedTyping.current))
    return () => {
      elapsedTyping.current = performance.now() - startedAt
      window.clearTimeout(timer)
    }
  }, [expanded, instant, timing.startDelay, typingTimeline])

  const transcriptStyle = {
    '--column-width': `${style.columnWidth}px`,
    '--column-gap': `${style.columnGap}px`,
    '--text-top': `${style.textTop}px`,
    '--text-size': `${style.fontSize}px`,
    '--text-leading': style.lineHeight,
    '--text-tracking': `${style.letterSpacing}em`,
    '--text-color': style.textColor,
    '--speech-blue': `linear-gradient(104deg, ${style.speechBlueStart} 5%, ${style.speechBlueMiddle} 55%, ${style.speechBlueEnd} 100%)`,
    '--speech-fade': `${timing.speechFade}ms`,
    '--speech-color-settle': `${timing.speechColorSettle}ms`,
  } as CSSProperties

  const cursorPosition = instant ? typingTimeline.length : typedLength
  let wordStart = 0
  return (
    <div className="problem-transcripts" ref={transcript} style={transcriptStyle}>
      <motion.div
        initial={false}
        animate={{ x: frustration ? (style.columnWidth + style.columnGap) / 2 : 0 }}
        transition={instant ? { duration: 0 } : speechCenter}
      >
        <p aria-label={`Spoken feedback. ${text}`}>
          <SpokenWords words={tokens} timeline={instant || expanded ? undefined : speechTimeline} />
        </p>
        {expanded && <SpeechExpansion instant={instant || frustration} timing={timing} />}
      </motion.div>
      <motion.p
        aria-label={`Typed feedback. ${text}`}
        aria-hidden={frustration}
        initial={false}
        animate={{ opacity: frustration ? 0 : 1 }}
        transition={instant ? { duration: 0 } : keyboardFade}
      >
        {words.length === 0 && <span className="problem-transcripts__cursor" aria-hidden="true" />}
        {words.map((word, i) => {
          const visibleLength = Math.max(0, cursorPosition - wordStart)
          const hasCursor = cursorPosition >= wordStart && cursorPosition <= wordStart + word.length
          wordStart += word.length + 1
          return (
            <span key={i} aria-hidden="true">
              <span className="problem-transcripts__word">
                {word.slice(0, visibleLength).join('')}
                {hasCursor && <span className="problem-transcripts__cursor" />}
                <span className="problem-transcripts__pending">{word.slice(visibleLength).join('')}</span>
              </span>{' '}
            </span>
          )
        })}
      </motion.p>
    </div>
  )
}

export function ComparisonSlide({
  sceneId,
  thumbnail,
  columnCenterDistance = promptStyle.columnWidth + promptStyle.columnGap,
  transcriptBottom = 0,
  children,
}: SceneProps & { columnCenterDistance?: number; transcriptBottom?: number; children?: ReactNode }) {
  const frustration = sceneId === 'frustration'
  const expanded = sceneId === 'speech-expansion' || frustration
  const demo = sceneId === 'prompt-demo' || expanded
  const reducedMotion = useReducedMotion()
  const instant = Boolean(thumbnail || reducedMotion)
  const usableHeight = STAGE_H - 24
  const overviewScale = Math.min(1 / 3, usableHeight / Math.max(1, transcriptBottom))
  const overviewOffset = Math.max(0, Math.min(110, usableHeight - transcriptBottom * overviewScale))
  const pullback = expanded ? { y: overviewOffset, scale: overviewScale } : { y: 0, scale: 1 }
  const iconPose = demo ? promptIconPose : restingIconPose
  const restingCenterDistance = settings.buttonSize + 2 * settings.gap + settings.greaterThanSize
  const iconShift = demo ? (columnCenterDistance - restingCenterDistance) / 2 : 0
  const flipped = sceneId === 'comparison-flip'
  const iconsOnly = demo || sceneId === 'icons-only'
  const label = iconsOnly ? 'Microphone and keyboard' : flipped ? 'Speech is less than typing' : 'Speech is greater than typing'
  // Resize the chevron path without scaling the SVG coordinate system or the stroke.
  const units = settings.greaterThanSize / 24
  const rise = 16.1875 * units
  const run = 18.5 * units
  const style = {
    '--problem-button-size': `${settings.buttonSize}px`,
    '--problem-icon-size': `${settings.iconSize}px`,
    '--problem-gap': `${settings.gap}px`,
    '--problem-glass-opacity': settings.glassOpacity,
    '--problem-glass-blur': `${settings.glassBlur}px`,
    '--problem-shadow': `0 ${settings.shadowOffset}px ${settings.shadowBlur}px rgb(35 45 55 / ${settings.shadowOpacity})`,
  } as CSSProperties

  return (
    <motion.div
      className="problem-comparison"
      role={demo ? undefined : 'img'}
      aria-label={demo ? undefined : label}
      style={style}
      initial={false}
      animate={pullback}
      transition={instant ? { duration: 0 } : {
        duration: expanded ? speechExpansionDuration / 1000 : 1.5,
        ease: [0.5, 0, 0, 1],
      }}
    >
      <motion.span
        className="problem-comparison__badge"
        aria-hidden="true"
        initial={false}
        animate={{ ...iconPose, x: -iconShift + (frustration ? columnCenterDistance / 2 : 0) }}
        transition={instant ? { duration: 0 } : { ...iconTransition, x: speechCenter }}
      >
        <svg viewBox="0 0 24 24">
          <rect x="8.5" y="2.5" width="7" height="12" rx="3.5" />
          <path d="M4.75 12.5a7.25 7.25 0 0 0 14.5 0M12 20v2" />
        </svg>
      </motion.span>
      {iconsOnly ? (
        <span aria-hidden="true" style={{ width: settings.greaterThanSize }} />
      ) : (
        <motion.span
          className="problem-comparison__sign"
          aria-hidden="true"
          initial={false}
          animate={{ rotate: flipped ? 180 : 0 }}
          transition={{ duration: 0.3, ease: [0.2, 0.8, 0, 1] }}
        >
          <svg style={{ width: settings.greaterThanSize }} height={36 * units}>
            <path
              d={`M ${2.75 * units} ${18 * units - rise} l ${run} ${rise} l ${-run} ${rise}`}
              style={{ strokeWidth: settings.greaterThanWeight * strokeUnit }}
            />
          </svg>
        </motion.span>
      )}
      <motion.span
        className="problem-comparison__badge"
        aria-hidden="true"
        initial={false}
        animate={{ ...iconPose, x: iconShift, opacity: frustration ? 0 : 1 }}
        transition={instant ? { duration: 0 } : { ...iconTransition, opacity: keyboardFade }}
      >
        <svg viewBox="0 0 24 24">
          <rect x="2.75" y="5.75" width="18.5" height="12.5" rx="3" />
          <path d="M7 10h.1m4.85 0h.1m4.85 0h.1M7 13.75h.1m4.85 0h5" />
        </svg>
      </motion.span>
      {children}
      {frustration && <AngerStickers thumbnail={thumbnail} />}
    </motion.div>
  )
}

export function ImageSlide() {
  return (
    <div style={{ display: 'grid', placeItems: 'center', width: '100%', height: '100%' }}>
      <img
        src={dictationMask}
        alt="A man holding a dictation mask over his mouth while looking at a computer."
        width={1094}
        height={730}
        style={{ borderRadius: 12 }}
      />
    </div>
  )
}

const chapterNumbers = {
  'circled-one': { name: 'one', path: 'M135 141Q155 130 180 105Q176 156 178 216M149 221Q177 216 204 220' },
  'circled-two': { name: 'two', path: 'M132 132C137 107 173 100 190 113C213 131 194 161 174 182L137 221Q174 216 205 220' },
  'circled-three': { name: 'three', path: 'M134 127C147 105 181 102 195 120C207 136 187 157 170 161C188 159 207 169 205 192C202 219 163 232 136 213' },
} as const

export function CircledNumberSlide({ sceneId, thumbnail }: SceneProps) {
  const chapter = chapterNumbers[sceneId as keyof typeof chapterNumbers] ?? chapterNumbers['circled-one']
  const style = [
    'problem-circled-number',
    !thumbnail && 'problem-circled-number--draw',
    !thumbnail && chapter.name === 'three' && 'problem-circled-number--pop',
  ].filter(Boolean).join(' ')

  return (
    <div className={style}>
      <svg viewBox="0 0 360 360" role="img" aria-label={`Hand-drawn number ${chapter.name} circled in ink`}>
        <path className="problem-circled-number__glyph" d={chapter.path} strokeWidth={12} />
        <path
          className="problem-circled-number__ring"
          d="M186 48C115 36 53 91 47 164C36 247 90 308 167 315C245 326 309 273 319 198C331 119 284 57 213 49C200 47 188 48 175 50"
          pathLength={1}
          strokeWidth={10}
        />
        <circle className="problem-circled-number__dot" cx="222" cy="221" r="7" />
      </svg>
    </div>
  )
}

const dictationTitle = 'Smart Dictation Kit'
const wandTitle = 'Magic Wand Kit'
const thankYouTitle = 'Thank you'
const doodleLettering: Record<string, { width: number; path: string }> = {
  S: { width: 47, path: 'M40 13C35 3 14 3 9 15C3 30 39 27 39 43C39 59 14 65 5 52' },
  m: { width: 54, path: 'M5 57L6 26M6 39C13 23 27 22 27 39L27 56M27 40C33 23 48 23 48 39L48 57' },
  a: { width: 40, path: 'M31 33C26 21 11 23 7 36C1 54 13 63 25 54C31 49 33 37 33 27L33 56' },
  r: { width: 32, path: 'M6 57L7 27M7 39C13 29 20 24 27 27' },
  t: { width: 32, path: 'M15 13C13 25 11 43 15 53C17 59 24 59 28 53M5 31L26 28' },
  D: { width: 48, path: 'M8 55L10 9C26 2 43 15 42 33C41 48 28 57 8 55Z' },
  i: { width: 20, path: 'M10 29L9 57M10 17L10 16' },
  c: { width: 36, path: 'M30 31C24 20 9 25 6 38C2 53 14 63 29 53' },
  o: { width: 41, path: 'M23 25C13 22 5 31 5 43C5 56 18 63 28 54C38 46 37 29 23 25Z' },
  n: { width: 40, path: 'M6 57L7 28M7 40C13 26 31 20 33 37L33 56' },
  K: { width: 45, path: 'M8 56L10 8M38 9L10 35M18 28L39 56' },
  M: { width: 57, path: 'M7 57L10 8Q21 23 28 39Q40 23 49 9L51 56' },
  W: { width: 63, path: 'M5 9Q12 37 21 56Q28 45 33 27Q38 45 46 57Q55 34 58 11' },
  g: { width: 41, path: 'M33 32C25 23 12 23 7 36C1 52 13 60 24 53C32 48 34 37 34 27L33 58C32 74 18 78 8 69' },
  d: { width: 40, path: 'M33 8L32 56M32 35C25 23 11 24 7 37C1 53 14 62 25 53Q31 47 32 38' },
  T: { width: 46, path: 'M5 10Q24 7 42 9M24 10Q22 36 23 57' },
  h: { width: 40, path: 'M6 56Q7 26 8 8M7 39C16 26 31 22 33 38L33 57' },
  k: { width: 36, path: 'M7 57L8 9M29 25L8 42M16 37Q25 46 31 56' },
  y: { width: 37, path: 'M5 28Q11 43 19 53M32 26Q25 45 18 61Q14 71 7 75' },
  u: { width: 41, path: 'M7 28Q2 52 13 56Q23 60 32 43M33 27L33 56' },
  w: { width: 53, path: 'M5 28Q11 49 17 56Q23 46 26 32Q31 48 38 56Q44 44 48 27' },
  e: { width: 37, path: 'M6 42Q18 41 31 37C28 21 13 22 7 34C0 49 12 64 30 53' },
  v: { width: 37, path: 'M5 28Q11 45 18 56Q25 46 32 26' },
  s: { width: 33, path: 'M27 30C19 22 7 25 7 33C6 42 29 39 27 50C25 59 12 61 5 54' },
  C: { width: 48, path: 'M42 15C35 5 17 5 10 18C1 34 8 53 23 56C30 58 38 55 43 50' },
  l: { width: 21, path: 'M10 8Q8 33 9 56' },
  '+': { width: 43, path: 'M7 36Q22 34 36 35M21 20Q21 36 20 51' },
  z: { width: 36, path: 'M6 29Q17 27 30 28L6 55Q17 54 31 56' },
  '?': { width: 39, path: 'M5 17C7 5 30 3 33 16C36 28 18 29 18 41M18 55L18 56' },
  ' ': { width: 29, path: '' },
}

function doodleLine(text: string) {
  let width = 0
  const strokes = Array.from(text, (letter) => {
    const glyph = doodleLettering[letter]
    const stroke = { x: width, path: glyph.path }
    width += glyph.width
    return stroke
  })
  return { width, strokes }
}

function HandwrittenQuestion({ text }: { text: string }) {
  const { width, strokes } = doodleLine(text)

  return (
    <div className="problem-handwritten-question">
      <h1 aria-label={text}>
        <svg viewBox={`0 -13 ${width} 92`} aria-hidden="true">
          {strokes.map(({ x, path }) => path && <path key={x} d={path} transform={`translate(${x} 0)`} />)}
        </svg>
      </h1>
    </div>
  )
}

export function ScreenshotQuestionSlide() {
  return <HandwrittenQuestion text="Do we have to take screenshots?" />
}

export function CursorTrackingSlide() {
  return <HandwrittenQuestion text="Cursor tracking + laser doodle?" />
}

function CircledDoodleTitle({ title, draw = false }: { title: string; draw?: boolean }) {
  const { width: titleWidth, strokes: titleStrokes } = doodleLine(title)
  const ringScale = title === wandTitle ? 0.85 : title === thankYouTitle ? 0.59 : 1
  return (
    <div className={`problem-circled-number problem-circled-title${draw ? ' problem-circled-number--draw' : ''}`}>
      <svg viewBox="0 0 860 300" role="img" aria-label={`${title}.`}>
        <g transform={`translate(${430 - (titleWidth + 16) / 2} 115)`} strokeWidth="5.5">
          {titleStrokes.map(({ x, path }) => path && <path key={x} d={path} transform={`translate(${x} 0)`} />)}
          <circle className="problem-circled-number__dot" cx={titleWidth + 6} cy="54" r="3.6" />
        </g>
        <path
          className="problem-circled-number__ring"
          d="M675 56C580 19 448 25 326 33C167 44 41 83 35 149C27 225 203 270 425 266C614 263 812 226 824 148C834 99 763 69 667 54"
          transform={`translate(${430 * (1 - ringScale)} 0) scale(${ringScale} 1)`}
          pathLength={1}
          strokeWidth="7"
        />
      </svg>
    </div>
  )
}

export function CircledKitTitleSlide({ sceneId, thumbnail }: SceneProps) {
  const title = sceneId === 'circled-wand-title' ? wandTitle : dictationTitle
  return <CircledDoodleTitle title={title} draw={!thumbnail} />
}

export function KitTitlesTogetherSlide() {
  return (
    <div className="problem-kit-titles">
      <CircledDoodleTitle title={dictationTitle} />
      <CircledDoodleTitle title={wandTitle} />
    </div>
  )
}

export function ThankYouSlide({ thumbnail }: SceneProps) {
  return <CircledDoodleTitle title={thankYouTitle} draw={!thumbnail} />
}

const navigationQuoteEase = [0.5, 0, 0, 1] as const

function NavigationQuoteHighlight({ text, movement, instant }: { text: string; movement?: boolean; instant: boolean }) {
  return (
    <motion.span
      className="problem-navigation-quote__highlight"
      layout="position"
      transition={{ layout: { duration: instant ? 0 : 0.34, ease: navigationQuoteEase } }}
    >
      <AnimatePresence initial={false} mode="popLayout">
        <motion.mark
          key={text}
          className={movement ? 'problem-navigation-quote__movement' : undefined}
          initial={instant ? false : { opacity: 0, filter: 'blur(10px)' }}
          animate={{ opacity: 1, filter: 'blur(0px)' }}
          exit={{ opacity: 0, filter: 'blur(10px)', transition: { duration: instant ? 0 : 0.18, ease: navigationQuoteEase } }}
          transition={{ duration: instant ? 0 : 0.28, delay: instant ? 0 : 0.06, ease: navigationQuoteEase }}
        >
          {text}
        </motion.mark>
      </AnimatePresence>
    </motion.span>
  )
}

export function NavigationQuoteSlide({ sceneId, thumbnail }: SceneProps) {
  const reducedMotion = useReducedMotion()
  const instant = Boolean(thumbnail || reducedMotion)
  const showDoodle = sceneId === 'navigation-pill-doodle'
  const abbreviated = showDoodle || sceneId === 'navigation-pill-here-to-there'
  const reference = sceneId === 'navigation-pill-quote' ? 'the navigation pill' : 'this'
  const origin = abbreviated ? 'from here' : 'from the bottom left side of the screen'
  const destination = abbreviated ? 'to there' : 'to the top center of the screen'
  const move = { layout: { duration: instant ? 0 : 0.34, ease: navigationQuoteEase } }

  return (
    <div className="problem-navigation-quote-slide">
      {showDoodle && (
        <svg className={`problem-navigation-doodle${instant ? '' : ' problem-navigation-doodle--draw'}`} viewBox="0 0 1920 1080" aria-hidden="true">
          <g transform="translate(260 -5)">
            <path pathLength={1} d="M578 726C543 712 479 716 446 736C417 753 411 777 434 795C466 820 539 819 586 798C620 783 634 762 616 746C606 737 593 733 577 731" />
            <path pathLength={1} d="M616 746C715 697 800 633 858 540C913 457 945 362 960 264" />
            <path pathLength={1} d="M921 302Q943 279 960 264Q980 291 989 318" />
          </g>
        </svg>
      )}
      <motion.blockquote layout="position" transition={move} className="problem-navigation-quote" style={{
        '--text-size': `${promptStyle.fontSize}px`,
        '--text-leading': promptStyle.lineHeight,
        '--text-tracking': `${promptStyle.letterSpacing}em`,
        '--text-color': promptStyle.textColor,
      } as CSSProperties} aria-label={`“Please move ${reference} ${origin} ${destination}...”`}>
        <motion.span className="problem-navigation-quote__highlight" layout="position" transition={move}>“Please move</motion.span>{' '}
        <NavigationQuoteHighlight text={reference} instant={instant} />{' '}
        <NavigationQuoteHighlight text={origin} movement instant={instant} />{' '}
        <span className="problem-navigation-quote__ending">
          <NavigationQuoteHighlight text={destination} movement instant={instant} />
          <motion.span className="problem-navigation-quote__highlight" layout="position" transition={move}>...”</motion.span>
        </span>
      </motion.blockquote>
    </div>
  )
}
