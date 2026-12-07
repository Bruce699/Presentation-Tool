import { motion, useReducedMotion } from 'motion/react'
import { useLayoutEffect, useRef, useState, type CSSProperties } from 'react'
import { STAGE_H, STAGE_W } from '../../engine/Stage'
import type { SceneProps } from '../../engine/types'
import { AngerStickerArt } from './Slides'
import './carousel.css'

const examples = [
  { theme: 'color', height: 307, caption: 'Carousel 1', prompt: ['Change ', 'this carousel', ''], detail: 'the first carousel with the colorful images', label: 'Wide colorful carousel mockup' },
  { theme: 'mono', height: 390, caption: 'Carousel 2', prompt: ['Adjust ', 'the carousel', ' spacing'], detail: 'the second carousel with the tall black-and-white cards', label: 'Portrait black-and-white carousel mockup' },
  { theme: 'text', height: 373, caption: 'Carousel 3', prompt: ['Place ', 'this carousel', ' here'], detail: 'the third carousel with gray text lines and no pictures', label: 'Near-square text-only carousel mockup with gray placeholder lines' },
] as const

const carouselRowHeight = 390
const promptTop = 648
const carouselScale = 0.88
const arrowToPromptGap = 14
const promptLift = 129

function arrowHeight(shotHeight: number) {
  const shotBottom = (carouselRowHeight + shotHeight * carouselScale) / 2
  return Math.round(promptTop - arrowToPromptGap - shotBottom - 9)
}

function PromptArrow({ shotHeight }: { shotHeight: number }) {
  const height = arrowHeight(shotHeight)

  return (
    <svg width="76" height={height} viewBox={`0 0 76 ${height}`} aria-hidden="true">
      <path
        d={`M46 ${height - 5} C57 ${height - 56}, 61 ${height * 0.49}, 46 ${height * 0.35} Q32 ${height * 0.20} 35 9`}
        pathLength={1}
      />
      <path className="carousel-examples__arrowhead" d="M21 24Q28 16 35 8Q42 16 49 23" pathLength={1} />
    </svg>
  )
}

const connections = [
  { from: 0, to: 1, startOffset: 3, endOffset: -26, bend: 37, branch: false },
  { from: 1, to: 0, startOffset: -14, endOffset: 39, bend: 66, branch: false },
  { from: 1, to: 2, startOffset: 13, endOffset: -29, bend: 51, branch: true },
  { from: 2, to: 1, startOffset: -14, endOffset: 41, bend: 32, branch: false },
  { from: 2, to: 0, startOffset: 17, endOffset: -36, bend: 102, branch: true },
]

type CarouselAnchor = { x: number; y: number; height: number }

function originalArrow(anchor: CarouselAnchor, mirrored: boolean) {
  const height = arrowHeight(anchor.height)
  const top = anchor.y + promptTop - arrowToPromptGap - height
  const x = (value: number) => anchor.x + (value - 38) * (mirrored ? -1 : 1)
  return {
    stem: `M${x(46)} ${top + height - 5} C${x(57)} ${top + height - 56},${x(61)} ${top + height * 0.49},${x(46)} ${top + height * 0.35} Q${x(32)} ${top + height * 0.2} ${x(35)} ${top + 9}`,
    head: `M${x(21)} ${top + 24} Q${x(28)} ${top + 16} ${x(35)} ${top + 8} Q${x(42)} ${top + 16} ${x(49)} ${top + 23}`,
  }
}

function routedArrow(source: CarouselAnchor, target: CarouselAnchor, route: (typeof connections)[number]) {
  const fromX = source.x + route.startOffset
  const fromY = source.y + promptTop - arrowToPromptGap - 5
  const toX = target.x + route.endOffset
  const toY = target.y + (carouselRowHeight + target.height * carouselScale) / 2 + 13
  const dx = toX - fromX
  const lane = fromY - route.bend
  return {
    stem: `M${fromX} ${fromY} C${fromX + dx * 0.27} ${lane},${toX - dx * 0.28} ${lane - 21},${toX - dx * 0.08} ${toY + 84} Q${toX + 8} ${toY + 44} ${toX} ${toY}`,
    head: `M${toX - 15} ${toY + 15} Q${toX - 8} ${toY + 7} ${toX} ${toY - 1} Q${toX + 7} ${toY + 8} ${toX + 14} ${toY + 15}`,
  }
}

function ReroutedArrows({ thumbnail, hidden }: { thumbnail?: boolean; hidden: boolean }) {
  const overlay = useRef<SVGSVGElement>(null)
  const [anchors, setAnchors] = useState<CarouselAnchor[]>([])
  const [started, setStarted] = useState(false)
  const reducedMotion = useReducedMotion()
  const instant = Boolean(thumbnail || reducedMotion)

  useLayoutEffect(() => {
    const figures = overlay.current?.parentElement?.querySelectorAll<HTMLElement>('.carousel-examples__figure')
    if (!figures || figures.length !== examples.length) return

    setAnchors(Array.from(figures, (figure, index) => ({
      x: figure.offsetLeft + figure.offsetWidth / 2,
      y: figure.offsetTop - promptLift,
      height: examples[index].height,
    })))
    if (instant) return
    const frame = requestAnimationFrame(() => setStarted(true))
    return () => cancelAnimationFrame(frame)
  }, [instant])

  return (
    <svg className="carousel-routes" ref={overlay} aria-hidden={hidden} viewBox={`0 0 ${STAGE_W} ${STAGE_H}`}
      role="img" aria-label="Prompt 1 points to Carousel 2. Prompt 2 points to Carousels 1 and 3. Prompt 3 points to Carousels 2 and 1.">
      {anchors.length === examples.length && connections.map((route, index) => {
        const original = originalArrow(anchors[route.from], route.from === 1)
        const target = routedArrow(anchors[route.from], anchors[route.to], route)
        const current = started || instant ? target : original
        const color = started || instant || route.branch ? '#d23c43' : '#53545d'
        const opacity = started || instant || !route.branch ? 1 : 0
        const transition = { duration: instant || !started ? 0 : 0.58, delay: instant || !started ? 0 : index * 0.135, ease: [0.5, 0, 0, 1] as const }

        return (
          <g key={`${route.from}-${route.to}`} data-route={`${route.from + 1}-${route.to + 1}`}>
            <motion.path initial={false} animate={{ d: current.stem, stroke: color, opacity }} transition={transition} />
            <motion.path initial={false} animate={{ d: current.head, stroke: color, opacity }} transition={transition} />
          </g>
        )
      })}
    </svg>
  )
}

const carouselStickers = [
  { x: 877, y: 315, width: 108, angle: 18, color: '#d74050' },
  { x: 1573, y: 427, width: 92, angle: -15, color: '#ce3949' },
  { x: 393, y: 247, width: 88, angle: -20, color: '#ed5860' },
  { x: 1192, y: 207, width: 82, angle: 11, color: '#d74050' },
]

function CarouselStickers({ thumbnail }: { thumbnail?: boolean }) {
  return carouselStickers.map((sticker, index) => (
    <div
      key={sticker.x}
      aria-hidden="true"
      className={thumbnail ? 'problem-sticker carousel-reaction' : 'problem-sticker problem-sticker--pop carousel-reaction'}
      style={{
        left: sticker.x,
        top: sticker.y,
        width: sticker.width,
        color: sticker.color,
        '--sticker-angle': `${sticker.angle}deg`,
        '--sticker-start-angle': `${sticker.angle - 8}deg`,
        '--sticker-overshoot-angle': `${sticker.angle + 5}deg`,
        '--sticker-delay': `${90 + index * 155}ms`,
      } as CSSProperties}
    >
      <AngerStickerArt />
    </div>
  ))
}

const promptEase = [0.5, 0, 0, 1] as const
const promptHighlight = {
  unresolved: { backgroundColor: '#ffb36d', color: '#392b21' },
  resolved: { backgroundColor: '#aee69d', color: '#263d27' },
}

function FocusedPrompt({
  prompt,
  detail,
  resolved,
  thumbnail,
}: {
  prompt: readonly [string, string, string]
  detail: string
  resolved: boolean
  thumbnail?: boolean
}) {
  const reducedMotion = useReducedMotion()
  const instant = Boolean(thumbnail || reducedMotion)
  const prefix = `“${prompt[0].trimEnd()}`
  const suffix = `${prompt[2].trimStart()}…”`
  // Keep the closing words and punctuation with the last highlighted word.
  const suffixSpace = prompt[2] ? '\u00a0\u2060' : '\u2060'
  const transition = { duration: instant ? 0 : 0.38, ease: promptEase }
  const move = { layout: transition }

  return (
    <span className="carousel-prompt-parts" aria-hidden="true">
      <motion.span className="carousel-prompt-parts__word" layout={instant ? false : 'position'} transition={move}>
        {prefix}
      </motion.span>{' '}
      <mark className="carousel-prompt-parts__measurement">{resolved ? detail : prompt[1]}</mark>{suffixSpace}
      <motion.span className="carousel-prompt-parts__word" layout={instant ? false : 'position'} transition={move}>
        {suffix}
      </motion.span>
      {[prompt[1], detail].map((phrase, index) => {
        const expanded = index === 1
        const visible = expanded === resolved
        return (
          // Each copy wraps in the final column width while only its highlight is visible.
          <motion.span
            className="carousel-prompt-parts__overlay"
            key={phrase}
            initial={false}
            animate={{ opacity: visible ? 1 : 0, filter: visible ? 'blur(0px)' : 'blur(6px)' }}
            transition={transition}
          >
            <span className="carousel-prompt-parts__word">{prefix}</span>{' '}
            <motion.mark
              initial={false}
              animate={expanded && resolved ? promptHighlight.resolved : promptHighlight.unresolved}
              transition={transition}
            >
              {phrase}
            </motion.mark>{suffixSpace}
            <span className="carousel-prompt-parts__word">{suffix}</span>
          </motion.span>
        )
      })}
    </span>
  )
}

const resolvedSlides = ['carousel-specific-one', 'carousel-specific-two', 'carousel-specific-three']

export function CarouselSlide({ sceneId, thumbnail }: SceneProps) {
  const reacting = sceneId === 'carousel-reaction'
  const resolvedCount = resolvedSlides.indexOf(sceneId) + 1
  const focused = sceneId === 'carousel-prompt-focus' || resolvedCount > 0
  const rerouted = sceneId === 'carousel-rerouted' || reacting || focused
  const showPrompts = sceneId === 'carousel-prompts' || rerouted
  return (
    <div className={[
      'carousel-examples',
      showPrompts && 'carousel-examples--prompts',
      focused && 'carousel-examples--focus',
      thumbnail && 'carousel-examples--static',
    ].filter(Boolean).join(' ')} style={{
      '--carousel-row-height': `${carouselRowHeight}px`,
      '--carousel-prompt-top': `${promptTop}px`,
      '--carousel-prompt-scale': carouselScale,
      '--carousel-arrow-gap': `${arrowToPromptGap}px`,
      '--carousel-prompt-lift': `${-promptLift}px`,
    } as CSSProperties}>
      {examples.map(({ theme, height, caption, label, prompt, detail }, index) => (
        <figure className={`carousel-examples__figure carousel-examples__figure--${theme}`} key={theme} style={{ '--shot-height': `${height}px` } as CSSProperties}>
          <div className={`carousel-shot carousel-shot--${theme}`} role="img" aria-label={label}>
            <div className="carousel-shot__rail" aria-hidden="true">
              {(theme === 'mono' ? [0, 1, 2] : [0, 1]).map((card) => (
                <div className="carousel-shot__card" key={card}>
                  {theme === 'text' && (
                    <div className="carousel-shot__copy">
                      <i /><i /><i /><i /><i /><i />
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
          <figcaption aria-hidden={showPrompts}>{caption}</figcaption>
          {showPrompts && (
            <blockquote
              className="carousel-examples__prompt"
              aria-label={focused ? `“${prompt[0]}${index < resolvedCount ? detail : prompt[1]}${prompt[2]}…”` : undefined}
            >
              {!rerouted && <PromptArrow shotHeight={height} />}
              {focused
                ? <FocusedPrompt prompt={prompt} detail={detail} resolved={index < resolvedCount} thumbnail={thumbnail} />
                : <>“{prompt[0]}<mark>{prompt[1]}</mark>{prompt[2]}…”</>}
            </blockquote>
          )}
        </figure>
      ))}
      {rerouted && <ReroutedArrows thumbnail={thumbnail} hidden={focused} />}
      {(reacting || focused) && (
        <div className="carousel-reactions" aria-hidden="true">
          <CarouselStickers thumbnail={thumbnail} />
        </div>
      )}
    </div>
  )
}
