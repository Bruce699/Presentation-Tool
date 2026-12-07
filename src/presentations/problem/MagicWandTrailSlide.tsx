import { cubicBezier, useReducedMotion } from 'motion/react'
import { useId, useLayoutEffect, useRef, useState } from 'react'
import { STAGE_H, STAGE_W } from '../../engine/Stage'
import type { SceneProps } from '../../engine/types'
import bundledRecording from './recorded-trail.json'

// Match Magic Wand Kit's purple laser, tapered ribbon, and short trail lifetime.
const cursorColor = '#9900fc'
const cursorCore = '#c771ff'
const trailLifetime = 295
const trailLimit = 240
const entryDelay = 110
const recordedReplaySpeed = 1.2
const travelDuration = 2750
const endHold = 160
const endFade = 240
const travelEase = cubicBezier(0.42, 0, 0.58, 1)
const gesture = 'M350 228C427 209 482 206 531 249C580 291 574 334 640 352C723 376 805 311 879 345C964 381 926 467 996 508C1067 550 1141 492 1210 527C1288 564 1260 638 1338 684C1401 722 1479 716 1551 795'
const ribbonWidths = [3.2, 1.55, 0.55]

const recordingKey = 'work-showcase:magic-wand-slide-51'

type Point = { x: number; y: number }
type RecordedPoint = Point & { time: number; distance: number }
type Recording = { duration: number; points: RecordedPoint[] }
type Track = {
  start: number
  duration: number
  distanceAt: (time: number) => number
  pointAtDistance: (distance: number) => Point
}

function readRecording(): Recording {
  try {
    const value = JSON.parse(localStorage.getItem(recordingKey) ?? 'null') as Recording | null
    if (value && Number.isFinite(value.duration) && Array.isArray(value.points) && value.points.length > 1
      && value.points.every((point) => [point.x, point.y, point.time, point.distance].every(Number.isFinite))) return value
  } catch {
    // The live slide can still record and replay when browser storage is unavailable.
  }
  return bundledRecording
}

function interpolate(points: RecordedPoint[], value: number, axis: 'time' | 'distance') {
  let low = 0
  let high = points.length - 1
  while (high - low > 1) {
    const mid = Math.floor((low + high) / 2)
    if (points[mid][axis] <= value) low = mid
    else high = mid
  }
  const a = points[low]
  const b = points[high]
  const span = b[axis] - a[axis]
  const amount = span > 0 ? Math.max(0, Math.min(1, (value - a[axis]) / span)) : 0
  return {
    x: a.x + (b.x - a.x) * amount,
    y: a.y + (b.y - a.y) * amount,
    distance: a.distance + (b.distance - a.distance) * amount,
  }
}

function recordedTrack({ points, duration }: Recording): Track {
  return {
    start: points[0].time,
    duration,
    distanceAt: (time) => interpolate(points, time, 'time').distance,
    pointAtDistance: (distance) => interpolate(points, distance, 'distance'),
  }
}

export function MagicWandTrailSlide({ thumbnail }: SceneProps) {
  const gradientId = useId()
  const [recording, setRecording] = useState(false)
  const reducedMotion = useReducedMotion()
  const surfaceRef = useRef<SVGSVGElement>(null)
  const routeRef = useRef<SVGPathElement>(null)
  const gradientRef = useRef<SVGLinearGradientElement>(null)
  const ribbonsRef = useRef<Array<SVGPathElement | null>>([])
  const headRef = useRef<SVGCircleElement>(null)
  const penRef = useRef<SVGGElement>(null)

  useLayoutEffect(() => {
    const surface = surfaceRef.current
    const route = routeRef.current
    const gradient = gradientRef.current
    const head = headRef.current
    const pen = penRef.current
    if (!surface || !route || !gradient || !head || !pen) return
    const routeLength = route.getTotalLength()
    const demo: Track = {
      start: 0,
      duration: travelDuration,
      distanceAt: (elapsed) => routeLength * travelEase(Math.min(1, Math.max(0, elapsed / travelDuration))),
      pointAtDistance: (distance) => route.getPointAtLength(distance),
    }
    let saved = readRecording()

    const paint = (track: Track, elapsed: number) => {
      const opacity = Math.max(0, Math.min(1, (elapsed - track.start) / 95, (track.duration + endHold + endFade - elapsed) / endFade))
      pen.setAttribute('opacity', `${opacity}`)
      if (opacity === 0) return
      const cursorDistance = track.distanceAt(elapsed)
      const tailDistance = Math.max(cursorDistance - trailLimit, track.distanceAt(elapsed - trailLifetime))
      const tip = track.pointAtDistance(cursorDistance)
      const tail = track.pointAtDistance(tailDistance)
      head.setAttribute('cx', `${tip.x}`)
      head.setAttribute('cy', `${tip.y}`)
      gradient.setAttribute('x1', `${tail.x}`)
      gradient.setAttribute('y1', `${tail.y}`)
      gradient.setAttribute('x2', `${tip.x}`)
      gradient.setAttribute('y2', `${tip.y}`)

      if (cursorDistance - tailDistance < 1) {
        for (const ribbon of ribbonsRef.current) ribbon?.setAttribute('d', '')
        return
      }

      const samples = Array.from({ length: 20 }, (_, index) => {
        const fraction = index / 19
        const distance = tailDistance + (cursorDistance - tailDistance) * fraction
        const point = track.pointAtDistance(distance)
        const before = track.pointAtDistance(Math.max(0, distance - 1))
        const after = track.pointAtDistance(Math.min(cursorDistance, distance + 1))
        const dx = after.x - before.x
        const dy = after.y - before.y
        const tangentLength = Math.hypot(dx, dy) || 1
        const halfWidth = 2.5 * Math.sqrt(fraction) * Math.max(0, Math.min(1, (track.duration + trailLifetime - elapsed) / trailLifetime))
        return { x: point.x, y: point.y, nx: -dy / tangentLength * halfWidth, ny: dx / tangentLength * halfWidth }
      })

      for (const [index, scale] of ribbonWidths.entries()) {
        const ribbon = ribbonsRef.current[index]
        const upper = samples.map(({ x, y, nx, ny }) => `${x + nx * scale},${y + ny * scale}`)
        const lower = samples.map(({ x, y, nx, ny }) => `${x - nx * scale},${y - ny * scale}`).reverse()
        ribbon?.setAttribute('d', `M${upper.join('L')}L${lower.join('L')}Z`)
      }
    }

    let frame = 0
    let active: { started: number; points: RecordedPoint[] } | null = null
    let pointer: Point | null = null

    const replay = (animate: boolean) => {
      cancelAnimationFrame(frame)
      const track = saved ? recordedTrack(saved) : demo
      const speed = saved ? recordedReplaySpeed : 1
      if (!animate) {
        paint(track, track.start + (track.duration - track.start) * 0.53)
        return
      }
      const started = performance.now()
      const tick = (now: number) => {
        const elapsed = (now - started - entryDelay) * speed
        paint(track, elapsed)
        if (elapsed < track.duration + endHold + endFade) frame = requestAnimationFrame(tick)
      }
      paint(track, -entryDelay)
      frame = requestAnimationFrame(tick)
    }

    const move = (event: PointerEvent) => {
      if (!event.isPrimary) return
      const bounds = surface.getBoundingClientRect()
      if (!bounds.width || !bounds.height) return
      const coalesced = active ? event.getCoalescedEvents?.() : undefined
      for (const sample of coalesced?.length ? coalesced : [event]) {
        const x = (sample.clientX - bounds.left) * STAGE_W / bounds.width
        const y = (sample.clientY - bounds.top) * STAGE_H / bounds.height
        if (x < 0 || x > STAGE_W || y < 0 || y > STAGE_H) {
          pointer = null
          continue
        }
        pointer = { x, y }
        if (!active) continue
        const previous = active.points.at(-1)
        const time = Math.max(previous?.time ?? 0, sample.timeStamp - active.started)
        const distance = previous ? previous.distance + Math.hypot(x - previous.x, y - previous.y) : 0
        if (previous && time - previous.time > 40) {
          // Preserve a dwell between pointer events instead of interpolating a slow drift across it.
          active.points.push({ ...previous, time: time - 16 })
        }
        active.points.push({ x, y, time, distance })
      }
    }

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.repeat || event.metaKey || event.ctrlKey || event.altKey) return
      if ((event.target as HTMLElement | null)?.closest('input, textarea, select, [contenteditable]')) return
      const key = event.key.toLowerCase()
      if (key !== 'q' && !(key === 'escape' && active)) return
      event.preventDefault()

      if (active) {
        const { started, points } = active
        active = null
        setRecording(false)
        if (key === 'q' && (points.at(-1)?.distance ?? 0) > 0) {
          saved = { duration: Math.max(points.at(-1)!.time, performance.now() - started), points }
          try {
            localStorage.setItem(recordingKey, JSON.stringify(saved))
          } catch {
            // Replay still works immediately if the browser declines the save.
          }
        }
        replay(true)
        return
      }

      cancelAnimationFrame(frame)
      active = { started: performance.now(), points: pointer ? [{ ...pointer, time: 0, distance: 0 }] : [] }
      setRecording(true)
      pen.setAttribute('opacity', '0')
      const tick = (now: number) => {
        if (!active) return
        if (active.points.length) paint(recordedTrack({ points: active.points, duration: Infinity }), now - active.started)
        frame = requestAnimationFrame(tick)
      }
      frame = requestAnimationFrame(tick)
    }

    replay(!thumbnail && !reducedMotion)
    if (!thumbnail) {
      window.addEventListener('pointermove', move)
      window.addEventListener('keydown', onKeyDown)
    }
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('pointermove', move)
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [thumbnail, reducedMotion])

  return (
    <div className="problem-magic-wand-slide" data-recording={recording || undefined}>
      <svg ref={surfaceRef} className="problem-magic-wand" viewBox={`0 0 ${STAGE_W} ${STAGE_H}`} role="img" aria-label="A purple Magic Wand cursor leaves a short trail across the slide">
        <defs>
          <linearGradient id={`${gradientId}-trail`} gradientUnits="userSpaceOnUse" ref={gradientRef}>
            <stop offset="0" stopColor={cursorColor} stopOpacity="0" />
            <stop offset="0.62" stopColor={cursorColor} stopOpacity="0.53" />
            <stop offset="1" stopColor={cursorCore} />
          </linearGradient>
          <radialGradient id={`${gradientId}-head`}>
            <stop offset="0" stopColor="white" />
            <stop offset="0.2" stopColor={cursorCore} />
            <stop offset="0.42" stopColor={cursorColor} stopOpacity="0.96" />
            <stop offset="0.68" stopColor={cursorColor} stopOpacity="0.5" />
            <stop offset="1" stopColor={cursorColor} stopOpacity="0" />
          </radialGradient>
        </defs>
        <path ref={routeRef} d={gesture} fill="none" />
        <g ref={penRef} opacity="0">
          {[0.22, 0.78, 0.96].map((opacity, index) => (
            <path key={opacity} ref={(element) => { ribbonsRef.current[index] = element }} fill={`url(#${gradientId}-trail)`} opacity={opacity} />
          ))}
          <circle ref={headRef} r="10" fill={`url(#${gradientId}-head)`} />
        </g>
      </svg>
      {recording && <div className="problem-magic-wand-recording" role="status">Recording trail <span>·</span> Q to finish</div>}
    </div>
  )
}

const profileDuration = 2400
const focusDuration = 730
const annotationDuration = 1320
const audioRevealDuration = 1120
const audioColor = '#2563d6'
const componentRevealDuration = 1050
const componentColor = '#d73850'
const mutedCoordinateColor = '#c9c8d0'
const connectorLength = 68
const audioSnippet = [5, 9, 16, 29, 42, 26, 18, 7, 5, 14, 28, 37, 23, 15, 30, 46, 38, 21, 12, 7, 19, 28, 16, 9, 5]
const clampUnit = (value: number) => Math.min(1, Math.max(0, value))
const profileEase = cubicBezier(0.5, 0, 0, 1)
const earlyPurple = [222, 194, 250]
const latePurple = [69, 15, 132]
const trailCircleRadius = 5.2
const trailCircleSpacing = 5.8

function formatCoordinates(x: number, y: number, seconds: number, progress = 1) {
  return `(x ${Math.round(x * progress)}, y ${Math.round(y * progress)}, t ${(seconds * progress).toFixed(2)} s)`
}

function mixColor(from: string, to: string, amount: number) {
  return `color-mix(in srgb, ${from}, ${to} ${amount * 100}%)`
}

function drawWireframeCard(context: CanvasRenderingContext2D, x: number, centerY: number, reveal: number) {
  context.save()
  context.globalAlpha *= reveal
  const y = centerY - 60
  context.beginPath()
  context.roundRect(x, y, 181, 120, 13)
  context.fillStyle = '#fff5f6'
  context.fill()
  context.strokeStyle = componentColor
  context.stroke()

  const pills = [
    { x: 16, y: 18, width: 91, height: 12, color: componentColor },
    { x: 16, y: 43, width: 147, height: 6, color: '#f0aab4' },
    { x: 16, y: 56, width: 121, height: 6, color: '#f6c8ce' },
    { x: 16, y: 81, width: 66, height: 21, color: '#e66579' },
    { x: 91, y: 81, width: 59, height: 21, color: '#f6c8ce' },
  ]
  for (const pill of pills) {
    context.beginPath()
    context.roundRect(x + pill.x, y + pill.y, pill.width, pill.height, pill.height / 2)
    context.fillStyle = pill.color
    context.fill()
  }
  context.restore()
}

export function MagicWandFullTrailSlide({ sceneId, thumbnail }: SceneProps) {
  const [recording] = useState(readRecording)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const currentTurn = useRef(0)
  const currentFocus = useRef(0)
  const currentAnnotations = useRef(0)
  const currentAudio = useRef(0)
  const currentComponent = useRef(0)
  const reducedMotion = useReducedMotion()
  const component = sceneId === 'magic-wand-coordinate-component'
  const audio = component || sceneId === 'magic-wand-coordinate-audio'
  const focused = audio || sceneId === 'magic-wand-coordinate-focus'
  const annotated = focused || sceneId === 'magic-wand-time-coordinates'
  const profile = annotated || sceneId === 'magic-wand-time-profile'

  useLayoutEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const context = canvas.getContext('2d')
    if (!context) return
    const startTime = recording.points[0].time
    const timeSpan = Math.max(1, recording.points.at(-1)!.time - startTime)
    const timeHeight = STAGE_H * 0.72
    const axisX = 89
    const plotInset = 132
    const profileX = (x: number) => plotInset + x * (STAGE_W - plotInset) / STAGE_W
    const seconds = timeSpan / 1000
    const tickPower = 10 ** Math.floor(Math.log10(seconds / 6))
    const tickStep = ([1, 2, 2.5, 5].find((step) => step * tickPower >= seconds / 6) ?? 10) * tickPower
    const timeTicks = [0]
    for (let tick = tickStep; tick < seconds - tickStep * 0.42; tick += tickStep) timeTicks.push(tick)
    timeTicks.push(seconds)
    const points = recording.points.map((point) => {
      const time = (point.time - startTime) / timeSpan
      return { x: point.x, y: point.y - STAGE_H / 2, z: (time - 0.5) * timeHeight, time }
    })

    // Sample the recorded path at even intervals in the side view, with a little overlap.
    const samples = [points[0]]
    let nextSample = trailCircleSpacing
    for (let index = 1; index < points.length; index++) {
      const a = points[index - 1]
      const b = points[index]
      const length = Math.hypot(profileX(b.x) - profileX(a.x), b.z - a.z)
      while (nextSample <= length) {
        const t = nextSample / length
        samples.push({
          x: a.x + (b.x - a.x) * t,
          y: a.y + (b.y - a.y) * t,
          z: a.z + (b.z - a.z) * t,
          time: a.time + (b.time - a.time) * t,
        })
        nextSample += trailCircleSpacing + Math.sin(samples.length * 2.4) * 0.9
      }
      nextSample -= length
    }
    samples.push(points.at(-1)!)
    const trailCircles = samples.map((sample, index) => {
      const channels = earlyPurple.map((early, channel) => Math.round(early + (latePurple[channel] - early) * sample.time))
      return {
        ...sample,
        color: `rgb(${channels.join(',')})`,
        opacity: 0.46 + Math.sin(index * 2.21) * 0.13,
      }
    })

    // Look for clear reversals in the side profile at separated points in the recording.
    const bendTimes = annotated && (!thumbnail || focused) ? [0.14, 0.35, 0.60, 0.82] : []
    const bends = bendTimes.map((time) => {
      let best = 0
      let bestScore = -Infinity
      for (const [index, point] of points.entries()) {
        const before = points[Math.max(0, index - 4)]
        const after = points[Math.min(points.length - 1, index + 4)]
        const incoming = point.x - before.x
        const outgoing = after.x - point.x
        const reversal = incoming * outgoing < 0 ? Math.min(Math.abs(incoming), Math.abs(outgoing)) : 0
        const distance = Math.abs(point.time - time)
        const score = distance < 0.075 ? reversal - distance * 24 : -20 - distance * 24
        if (score > bestScore) {
          best = index
          bestScore = score
        }
      }
      return best
    })

    const labelFont = "500 22px 'TWK Lausanne', 'Helvetica Neue', sans-serif"
    context.font = labelFont
    const annotations = [...new Set(bends)].map((index) => {
      const point = points[index]
      const coordinates = [point.x, point.y + STAGE_H / 2, point.time * timeSpan / 1000] as const
      const label = formatCoordinates(...coordinates)
      const width = context.measureText(label).width
      const plotX = profileX(point.x)
      let position = { dx: plotX > STAGE_W / 2 ? -58 : 58, dy: -19 }
      let bestScore = Infinity
      for (const dx of [-158, -100, -58, 58, 100, 158]) {
        const left = plotX + dx - (dx < 0 ? width : 0)
        const right = left + width
        if (left < plotInset || right > STAGE_W - 20) continue
        for (const dy of [-78, -54, -28, 24, 48, 72]) {
          const top = STAGE_H / 2 - point.z + dy - 15
          const bottom = top + 30
          if (top < 18 || bottom > STAGE_H - 18) continue
          let score = Math.abs(dx) / 60 + Math.abs(dy) / 32
          for (let i = 1; i < points.length; i++) {
            const a = points[i - 1]
            const b = points[i]
            if (profileX(Math.min(a.x, b.x)) < right + 8 && profileX(Math.max(a.x, b.x)) > left - 8
              && STAGE_H / 2 - b.z < bottom && STAGE_H / 2 - a.z > top) score += 8
          }
          if (score < bestScore) {
            position = { dx, dy }
            bestScore = score
          }
        }
      }
      return { index, coordinates, width, ...position }
    })

    const selected = annotations.find((annotation) => annotation.index === bends[2]) ?? annotations[0]
    const projectedX = new Float64Array(points.length)
    const projectedY = new Float64Array(points.length)
    const stroke = () => {
      context.beginPath()
      context.moveTo(projectedX[0], projectedY[0])
      for (let index = 1; index < points.length; index++) context.lineTo(projectedX[index], projectedY[index])
      context.stroke()
    }

    const paint = (turn: number, focus: number, audioProgress: number, annotationProgress: number, componentProgress: number) => {
      currentTurn.current = turn
      currentFocus.current = focus
      currentAudio.current = audioProgress
      currentAnnotations.current = annotationProgress
      currentComponent.current = componentProgress
      const angle = turn * Math.PI / 2
      const cosine = Math.cos(angle)
      const sine = Math.sin(angle)
      // Rotate the original X/Y positions and their timestamp depth about the scene's horizontal axis.
      points.forEach((point, index) => {
        projectedX[index] = point.x + (profileX(point.x) - point.x) * turn
        projectedY[index] = STAGE_H / 2 + point.y * cosine - point.z * sine
      })
      context.clearRect(0, 0, STAGE_W, STAGE_H)
      context.save()
      if (selected && focus > 0) {
        const annotationX = projectedX[selected.index] + selected.dx
        const annotationY = projectedY[selected.index] + selected.dy
        const centerX = (projectedX[selected.index] + annotationX + Math.sign(selected.dx) * selected.width) / 2
        const centerY = (projectedY[selected.index] + annotationY) / 2
        const componentCamera = profileEase(clampUnit(componentProgress / 0.63))
        const zoom = 1 + (1.25 - 0.43 * componentCamera) * focus
        const cameraShift = 112 * profileEase(clampUnit(audioProgress / 0.55)) + 108 * componentCamera
        const pivotX = STAGE_W / 2 + (centerX - STAGE_W / 2) * focus + cameraShift
        const pivotY = STAGE_H / 2 + (centerY - STAGE_H / 2) * focus
        context.translate(STAGE_W / 2, STAGE_H / 2)
        context.scale(zoom, zoom)
        context.translate(-pivotX, -pivotY)
      }
      context.lineCap = 'round'
      context.lineJoin = 'round'
      if (turn < 1) {
        context.globalAlpha = 0.18 * (1 - turn)
        context.lineWidth = 14
        context.strokeStyle = cursorColor
        stroke()
        context.globalAlpha = 0.86 * (1 - turn)
        context.lineWidth = 6.5
        stroke()
        context.globalAlpha = 1 - turn
        context.lineWidth = 2.5
        context.strokeStyle = cursorCore
        stroke()
      }

      if (turn > 0) {
        for (const circle of trailCircles) {
          const x = circle.x + (profileX(circle.x) - circle.x) * turn
          const y = STAGE_H / 2 + circle.y * cosine - circle.z * sine
          context.globalAlpha = turn * circle.opacity
          context.fillStyle = circle.color
          context.beginPath()
          context.arc(x, y, trailCircleRadius, 0, Math.PI * 2)
          context.fill()
        }
      }

      if (annotated && (!thumbnail || focused) && turn > 0.94) {
        const axisProgress = profileEase(clampUnit(annotationProgress / 0.48))
        context.globalAlpha = Math.min(1, axisProgress * 4) * (1 - focus)
        context.font = labelFont
        context.textBaseline = 'middle'
        context.textAlign = 'right'
        context.fillStyle = '#68656e'
        context.strokeStyle = '#a6a2ac'
        context.lineWidth = 1.5
        const top = (STAGE_H - timeHeight) / 2
        const bottom = top + timeHeight
        context.beginPath()
        context.moveTo(axisX, bottom)
        context.lineTo(axisX, bottom - axisProgress * timeHeight)
        context.stroke()
        for (const tick of timeTicks) {
          const fraction = tick / seconds
          const reveal = profileEase(clampUnit((annotationProgress - fraction * 0.48) / 0.12))
          if (reveal === 0 || fraction > axisProgress) continue
          const y = bottom - fraction * timeHeight
          context.globalAlpha = reveal * (1 - focus)
          context.beginPath()
          context.moveTo(axisX - 9, y)
          context.lineTo(axisX, y)
          context.stroke()
          context.fillText(`${Number((tick * reveal).toPrecision(3))} s`, axisX - 15, y)
        }

        context.lineWidth = 1.5
        for (const [order, { index, coordinates, width, dx, dy }] of annotations.entries()) {
          const reveal = profileEase(clampUnit((annotationProgress - 0.19 - order * 0.115) / 0.19))
          if (reveal === 0) continue
          const count = profileEase(clampUnit((annotationProgress - 0.23 - order * 0.115) / 0.35))
          const label = formatCoordinates(...coordinates, count)
          context.globalAlpha = reveal * (index === selected?.index ? 1 : 1 - focus)
          const x = projectedX[index]
          const y = projectedY[index]
          const side = Math.sign(dx)
          const labelX = x + dx
          const labelY = y + dy
          context.strokeStyle = '#5f566c'
          context.beginPath()
          context.moveTo(x, y)
          context.lineTo(labelX - side * 30, labelY)
          context.lineTo(labelX - side * 7, labelY)
          context.stroke()
          context.beginPath()
          context.arc(x, y, 4.5 * reveal, 0, Math.PI * 2)
          context.fillStyle = '#191d20'
          context.fill()
          context.textAlign = 'left'
          const textStart = side > 0 ? labelX : labelX - width
          const isSelected = index === selected?.index
          const audioHighlight = isSelected ? profileEase(clampUnit((audioProgress - 0.22) / 0.45)) : 0
          const componentHighlight = isSelected ? profileEase(clampUnit((componentProgress - 0.21) / 0.48)) : 0
          let offset = 0
          for (const part of label.split(/([xyt]| [\d.]+ s)/)) {
            const base = /^[xyt]$/.test(part) ? '#9d9ba4' : '#191d20'
            const time = part === 't' || part.endsWith(' s')
            const position = /[xy\d]/.test(part) && !time
            const audioTextColor = mixColor(base, time ? audioColor : mutedCoordinateColor, audioHighlight)
            context.fillStyle = mixColor(audioTextColor, position ? componentColor : mutedCoordinateColor, componentHighlight)
            context.fillText(part, textStart + context.measureText(label.slice(0, offset)).width, labelY)
            offset += part.length
          }

          if (isSelected && audioProgress > 0.22) {
            const extensionX = textStart + width + 13
            const extension = profileEase(clampUnit((audioProgress - 0.22) / 0.4))
            context.beginPath()
            context.moveTo(extensionX, labelY)
            context.lineTo(extensionX + connectorLength * extension, labelY)
            context.stroke()

            const reveal = clampUnit((audioProgress - 0.59) / 0.41)
            context.fillStyle = mixColor(audioColor, '#000', componentHighlight)
            for (const [index, amplitude] of audioSnippet.entries()) {
              const bar = profileEase(clampUnit(reveal * 1.65 - index / audioSnippet.length * 0.65))
              if (bar === 0) continue
              const height = amplitude * bar
              context.beginPath()
              context.roundRect(extensionX + 79 + index * 5.5, labelY - height / 2, 2.7, height, 1.35)
              context.fill()
            }

            if (componentProgress > 0.21) {
              const connectorX = extensionX + 94 + (audioSnippet.length - 1) * 5.5
              const draw = profileEase(clampUnit((componentProgress - 0.21) / 0.42))
              context.beginPath()
              context.moveTo(connectorX, labelY)
              context.lineTo(connectorX + connectorLength * draw, labelY)
              context.stroke()

              const cardReveal = profileEase(clampUnit((componentProgress - 0.55) / 0.45))
              drawWireframeCard(context, connectorX + connectorLength + 12, labelY, cardReveal)
            }
          }
        }
      }
      context.restore()
    }

    const resize = () => {
      const scale = Math.min(window.innerWidth / STAGE_W, window.innerHeight / STAGE_H)
      const density = thumbnail ? 0.36 : Math.min(2, (window.devicePixelRatio || 1) * scale)
      canvas.width = Math.round(STAGE_W * density)
      canvas.height = Math.round(STAGE_H * density)
      context.setTransform(canvas.width / STAGE_W, 0, 0, canvas.height / STAGE_H, 0, 0)
      paint(currentTurn.current, currentFocus.current, currentAudio.current, annotated ? currentAnnotations.current : 0, currentComponent.current)
    }

    const end = profile ? 1 : 0
    const begin = currentTurn.current
    const focusEnd = focused ? 1 : 0
    const focusBegin = currentFocus.current
    const audioEnd = audio ? 1 : 0
    const audioBegin = currentAudio.current
    const annotationEnd = annotated ? 1 : 0
    const annotationBegin = annotated ? currentAnnotations.current : 0
    const componentEnd = component ? 1 : 0
    const componentBegin = currentComponent.current
    const duration = begin !== end ? profileDuration
      : componentBegin !== componentEnd ? componentRevealDuration
      : audioBegin !== audioEnd ? audioRevealDuration
      : focusBegin !== focusEnd ? focusDuration : 0
    const annotationDelay = annotationBegin === 0 && begin !== end ? profileDuration : 0
    const annotationTime = annotationBegin !== annotationEnd ? annotationDuration * (1 - annotationBegin) : 0
    const started = performance.now()
    let frame = 0
    const tick = (now: number) => {
      const elapsed = now - started
      const motionTime = duration ? clampUnit(elapsed / duration) : 1
      const progress = profileEase(motionTime)
      const reveal = annotationTime ? clampUnit((elapsed - annotationDelay) / annotationTime) : 1
      paint(
        begin + (end - begin) * progress,
        focusBegin + (focusEnd - focusBegin) * progress,
        audioBegin + (audioEnd - audioBegin) * motionTime,
        annotationBegin + (annotationEnd - annotationBegin) * reveal,
        componentBegin + (componentEnd - componentBegin) * motionTime,
      )
      if (elapsed < Math.max(duration, annotationDelay + annotationTime)) frame = requestAnimationFrame(tick)
    }

    resize()
    if (thumbnail || reducedMotion) paint(end, focusEnd, audioEnd, annotationEnd, componentEnd)
    else if (duration || annotationTime) frame = requestAnimationFrame(tick)
    if (!thumbnail) window.addEventListener('resize', resize)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('resize', resize)
    }
  }, [annotated, audio, component, focused, profile, recording, reducedMotion, thumbnail])

  return (
    <canvas
      ref={canvasRef}
      className="problem-magic-wand"
      role="img"
      aria-label={component
        ? 'The selected trail coordinate and waveform connected to a wireframe card'
        : audio ? 'The selected trail coordinate connected to a mock audio waveform'
        : focused ? 'Close-up of the selected bend and its coordinates'
        : annotated ? 'Your recorded trail seen from the side, with a vertical time axis and coordinate labels at four bends'
        : profile ? 'Your recorded trail seen from the side, with the earliest marks at the bottom and the latest at the top' : 'Your full recorded Magic Wand trail'}
    />
  )
}
