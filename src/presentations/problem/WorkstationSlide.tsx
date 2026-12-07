import { cubicBezier } from 'motion/react'
import { useLayoutEffect, useRef, useState, type CSSProperties } from 'react'
import type { SceneProps } from '../../engine/types'
import { AngerStickerArt } from './Slides'
import capturedCover from './captured-cover.png'
import desktopScreen from './desktop-screen.jpg'
import './workstation.css'

const pointerPath = 'M2 2v23l6-6 5 9 4-2-5-9h9z'

const reachDuration = 6000
const grabDelay = 420
const pickupDistance = 17
const easeReach = cubicBezier(0.45, 0, 0.35, 1)

function screenOutline(screen: DOMRect, stage: DOMRect, scale: number, radius: number) {
  const left = (screen.left - stage.left) / scale
  const right = (screen.right - stage.left) / scale
  const top = (screen.top - stage.top) / scale
  const bottom = (screen.bottom - stage.top) / scale

  return `M ${left + radius} ${top} H ${right - radius} Q ${right} ${top} ${right} ${top + radius}
    V ${bottom - radius} Q ${right} ${bottom} ${right - radius} ${bottom}
    H ${left + radius} Q ${left} ${bottom} ${left} ${bottom - radius}
    V ${top + radius} Q ${left} ${top} ${left + radius} ${top} Z`.replace(/\s+/g, ' ')
}

const reactions = [
  { x: 0, y: -55, size: 74, angle: 15, color: '#ed5860' },
  { x: -52, y: 27, size: 86, angle: -14, color: '#d74050' },
  { x: 52, y: 28, size: 91, angle: -9, color: '#ce3949' },
]

function CursorReactions({ x, y, thumbnail }: { x: number; y: number; thumbnail?: boolean }) {
  return reactions.map((sticker, index) => (
    <div
      key={sticker.x}
      aria-hidden="true"
      className={thumbnail ? 'problem-sticker workstation-reaction' : 'problem-sticker problem-sticker--pop workstation-reaction'}
      style={{
        left: x + sticker.x,
        top: y + sticker.y,
        width: sticker.size,
        color: sticker.color,
        '--sticker-angle': `${sticker.angle}deg`,
        '--sticker-start-angle': `${sticker.angle - 8}deg`,
        '--sticker-overshoot-angle': `${sticker.angle + 5}deg`,
        '--sticker-delay': `${0.08 + index * 0.16}s`,
      } as CSSProperties}
    >
      <AngerStickerArt />
    </div>
  ))
}

function WebsiteMockup() {
  return (
    <div className="workstation-browser" role="img" aria-label="A compact chat beside a web page wireframe with a colorful cover">
      <div className="workstation-browser__toolbar" aria-hidden="true">
        <div className="workstation-browser__traffic"><i /><i /><i /></div>
        <span className="workstation-browser__address" />
      </div>
      <div className="workstation-browser__content" aria-hidden="true">
        <div className="workstation-chat">
          <div className="workstation-chat__heading">
            <strong>Chat</strong>
            <span>···</span>
          </div>
          <div className="workstation-chat__messages">
            <span className="workstation-chat__sent" />
            <span className="workstation-chat__received" />
          </div>
          <div className="workstation-chat__composer"><i>↑</i></div>
        </div>
        <div className="workstation-webpage">
          <div className="workstation-webpage__nav">
            <div className="workstation-webpage__brand"><i /><span /></div>
            <div className="workstation-webpage__links"><span /><span /><span /></div>
          </div>
          <div className="workstation-webpage__cover"><i /><i /><i /></div>
          <div className="workstation-webpage__cards">
            {[0, 1, 2].map((card) => (
              <div key={card}><i /><span /><span /></div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

export function WorkstationSlide({ sceneId, thumbnail }: SceneProps) {
  const capturing = sceneId === 'workstation-capture'
  const reaching = sceneId === 'workstation-reach'
  const dismissing = sceneId === 'workstation-dismiss'
  const reacting = sceneId === 'workstation-reaction'
  const restored = sceneId === 'workstation-restored'
  const grabbing = sceneId === 'workstation-grab'
  const missed = sceneId === 'workstation-missed'
  const dropReaction = sceneId === 'workstation-drop-reaction'
  const usesDragPath = grabbing || missed || dropReaction
  const parked = dismissing || reacting || restored || usesDragPath
  const hasRoute = reaching || parked
  const measureThumbnail = parked && Boolean(thumbnail)
  const stage = useRef<HTMLDivElement>(null)
  const [selection, setSelection] = useState<CSSProperties>()
  const [reach, setReach] = useState<{ path: string; dragPath: string; clip: string; targetX: number; targetY: number; dropX: number; dropY: number }>()
  const reachCursor = useRef<HTMLDivElement>(null)
  const reachGuide = useRef<SVGPathElement>(null)
  const showCapture = hasRoute || (capturing && Boolean(thumbnail || selection))

  const laptopClass = [
    'workstation-laptop__screen',
    showCapture && !reacting && 'workstation-laptop__screen--captured',
    dismissing && 'workstation-laptop__screen--restoring',
  ].filter(Boolean).join(' ')
  const previewClass = [
    'workstation-capture-preview',
    capturing && !thumbnail && 'workstation-capture-preview--pop',
    dismissing && !thumbnail && 'workstation-capture-preview--dismiss',
    grabbing && !thumbnail && 'workstation-capture-preview--picked',
    (reacting || missed || dropReaction || (thumbnail && (dismissing || grabbing))) && 'workstation-capture-preview--dismissed',
  ].filter(Boolean).join(' ')

  useLayoutEffect(() => {
    const canvas = stage.current
    const anchor = canvas?.querySelector('.workstation-webpage__brand i')
    const monitor = canvas?.querySelector('.workstation-browser')
    if ((!capturing && !hasRoute) || (thumbnail && !measureThumbnail) || !canvas || !anchor || !monitor) return

    const frame = canvas.getBoundingClientRect()
    const logo = anchor.getBoundingClientRect()
    const monitorScreen = monitor.getBoundingClientRect()
    const stageScale = frame.width / canvas.offsetWidth
    // The supplied crop shows the 38px logo at (36, 26).
    const cropScale = logo.width / stageScale / 38
    const monitorClip = [
      monitorScreen.top - frame.top,
      frame.right - monitorScreen.right,
      frame.bottom - monitorScreen.bottom,
      monitorScreen.left - frame.left,
    ].map((inset) => `${inset / stageScale}px`).join(' ')

    const x = (logo.left - frame.left) / stageScale - 36 * cropScale
    const y = (logo.top - frame.top) / stageScale - 26 * cropScale
    const width = 268 * cropScale
    const height = 124 * cropScale

    if (hasRoute) {
      const laptop = canvas.querySelector('.workstation-laptop__screen')
      const preview = laptop?.querySelector<HTMLElement>('.workstation-capture-preview')
      const chatPane = canvas.querySelector('.workstation-chat')
      const composer = chatPane?.querySelector('.workstation-chat__composer')
      if (!laptop || !preview || !chatPane || !composer) return

      const chat = composer.getBoundingClientRect()
      const display = laptop.getBoundingClientRect()
      const laptopEdge = (display.left - frame.left) / stageScale
      const targetX = laptopEdge + preview.offsetLeft - 10
      const targetY = (display.top - frame.top) / stageScale + preview.offsetTop + preview.offsetHeight / 2
      const startX = x + width
      const startY = y + height
      const dx = targetX - startX
      const dy = targetY - startY
      const path = `M ${startX} ${startY} C ${startX + dx * 0.36} ${startY + dy * 0.23}, ${targetX - dx * 0.19} ${targetY - dy * 0.06}, ${targetX} ${targetY}`
      const clip = `${screenOutline(monitorScreen, frame, stageScale, 7)} ${screenOutline(display, frame, stageScale, 7)}`
      const dropX = (chatPane.getBoundingClientRect().right - frame.left) / stageScale + 18
      const dropY = (chat.top - frame.top) / stageScale - 12
      const dragPath = `M ${targetX + pickupDistance} ${targetY} C ${targetX - 320} ${targetY - 28}, ${dropX + 292} ${dropY - 69}, ${dropX} ${dropY}`
      setReach({ path, dragPath, clip, targetX, targetY, dropX, dropY })
      return
    }

    setSelection({
      '--capture-monitor-clip': `inset(${monitorClip} round 7px)`,
      '--capture-x': `${x}px`,
      '--capture-y': `${y}px`,
      '--capture-width': `${width}px`,
      '--capture-height': `${height}px`,
    } as CSSProperties)
  }, [capturing, hasRoute, measureThumbnail, thumbnail])

  useLayoutEffect(() => {
    const canvas = stage.current
    const pointer = reachCursor.current
    const guide = reachGuide.current
    if (!hasRoute || !reach || !canvas || !pointer || !guide) return

    const length = guide.getTotalLength()
    const pathStart = guide.getPointAtLength(0)
    const justAhead = guide.getPointAtLength(Math.min(0.5, length))
    const initialTangent = Math.atan2(justAhead.y - pathStart.y, justAhead.x - pathStart.x) * 180 / Math.PI
    const startRotation = -initialTangent
    const travelRotation = 122
    const centerX = canvas.offsetWidth / 2
    const centerY = canvas.offsetHeight / 2

    if (thumbnail || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      pointer.style.offsetDistance = '100%'
      return
    }

    const start = performance.now()
    let frame: number
    function pan(delta: number, center: number, zoom: number) {
      const limit = (zoom - 1) * center
      return limit > 0 ? limit * Math.tanh(delta / limit) : 0
    }

    const draw = (now: number) => {
      const elapsed = now - start
      const time = Math.max(0, Math.min(1, (elapsed - (grabbing ? grabDelay : 0)) / reachDuration))
      const progress = easeReach(time)
      const point = guide.getPointAtLength(progress * length)
      const pickup = grabbing ? easeReach(Math.min(1, elapsed / grabDelay)) : 1
      const pointX = point.x - (1 - pickup) * pickupDistance
      const zoom = usesDragPath ? 2.05 - 0.45 * progress : 1 + 1.05 * progress ** 1.2
      const follow = 0.9 * (usesDragPath ? 1 : progress) * zoom
      const x = pan((centerX - pointX) * follow, centerX, zoom)
      const y = pan((centerY - point.y) * follow, centerY, zoom)

      pointer.style.offsetDistance = `${progress * 100}%`
      // Cancel the starting tangent to match the original up-left pointer, then turn into the path.
      const turn = easeReach(Math.min(1, time / 0.22))
      if (usesDragPath) {
        pointer.style.offsetRotate = '0deg'
        const arrowTurn = easeReach(Math.min(1, time / 0.14))
        pointer.style.setProperty('--drag-arrow-angle', `${130 * (1 - arrowTurn)}deg`)
        pointer.style.translate = `${-(1 - pickup) * pickupDistance}px 0`
      } else {
        pointer.style.offsetRotate = `auto ${startRotation + (travelRotation - startRotation) * turn}deg`
      }
      canvas.style.transform = `translate(${x}px, ${y}px) scale(${zoom})`

      if (time < 1) frame = requestAnimationFrame(draw)
    }

    draw(parked && !grabbing ? start + reachDuration : start)
    return () => {
      cancelAnimationFrame(frame)
      canvas.style.removeProperty('transform')
      pointer.style.removeProperty('translate')
      pointer.style.removeProperty('--drag-arrow-angle')
    }
  }, [grabbing, hasRoute, parked, reach, thumbnail, usesDragPath])

  const activePath = usesDragPath ? reach?.dragPath : reach?.path

  return (
    <div className="workstation-slide" ref={stage} style={{ '--workstation-grab-delay': `${grabDelay}ms` } as CSSProperties}>
      <div className="workstation-monitor">
        <div className="workstation-monitor__stand" aria-hidden="true" />
        <div className="workstation-monitor__foot" aria-hidden="true" />
        <div className="workstation-monitor__frame">
          <WebsiteMockup />
        </div>
      </div>
      <div className="workstation-laptop">
        <div className="workstation-laptop__lid">
          <div className={laptopClass}>
            <img src={desktopScreen} alt="Your Mac desktop with a purple wallpaper, widgets, folders, and Dock." />
            {showCapture && (
              <div className={previewClass} aria-hidden={dismissing || reacting || missed || dropReaction}>
                <img src={capturedCover} width={268} height={124} alt="Captured crop of the logo and upper-left corner of the cover." />
              </div>
            )}
          </div>
        </div>
        <div className="workstation-laptop__base" aria-hidden="true" />
      </div>
      {hasRoute && reach && activePath && (!thumbnail || parked) && (
        <div className="workstation-reach-mask" style={{ clipPath: `path("${reach.clip}")` }} aria-hidden="true">
          <svg width="0" height="0"><path ref={reachGuide} d={activePath} /></svg>
          <div
            className={[
              'workstation-reach-cursor',
              (reacting || dropReaction) && !thumbnail && 'workstation-reach-cursor--agitated',
              usesDragPath && 'workstation-reach-cursor--grabbing',
            ].filter(Boolean).join(' ')}
            ref={reachCursor}
            style={{ offsetPath: `path("${activePath}")` }}
          >
            {(grabbing || (missed && !thumbnail)) && (
              <div className={missed ? 'workstation-carried-capture workstation-carried-capture--missed' : 'workstation-carried-capture'}>
                <img src={capturedCover} alt="" width={268} height={124} />
              </div>
            )}
            <svg className="workstation-drag-arrow" viewBox="0 0 25 30" focusable="false">
              <path d={pointerPath} />
            </svg>
          </div>
        </div>
      )}
      {(reacting || dropReaction) && reach && (
        <CursorReactions
          x={dropReaction ? reach.dropX : reach.targetX}
          y={dropReaction ? reach.dropY : reach.targetY}
          thumbnail={thumbnail}
        />
      )}
      {capturing && !thumbnail && selection && (
        <div className="workstation-capture" style={selection} aria-hidden="true">
          <div className="workstation-capture__shade">
            <div className="workstation-capture__selection" />
          </div>
          <div className="workstation-capture__cursor">
            <svg className="workstation-capture__pointer" viewBox="0 0 25 30">
              <path d={pointerPath} />
            </svg>
            <span className="workstation-capture__crosshair" />
          </div>
        </div>
      )}
    </div>
  )
}
