import { useLayoutEffect, useRef } from 'react'

// Project the endpoints onto the screen so the beam follows the two moving planes.
export function AgentBeam({ still }: { still?: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useLayoutEffect(() => {
    const canvas = ref.current!
    const camera = canvas.parentElement!
    const host = camera.parentElement!
    const source = camera.querySelector('.gemini-layer > svg')!
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)')
    let frame = 0
    const start = performance.now()
    // Reuse the same feathered lights along every curve.
    const lights = new Map<string, HTMLCanvasElement>()
    function sprite(color: string) {
      const cached = lights.get(color)
      if (cached) return cached
      const tile = document.createElement('canvas')
      tile.width = tile.height = 64
      const brush = tile.getContext('2d')!
      const g = brush.createRadialGradient(32, 32, 0, 32, 32, 32)
      g.addColorStop(0, color)
      g.addColorStop(.45, color + '88')
      g.addColorStop(1, color + '00')
      brush.fillStyle = g
      brush.fillRect(0, 0, 64, 64)
      lights.set(color, tile)
      return tile
    }
    function measure() {
      const bounds = canvas.getBoundingClientRect()
      const scale = 1536 / bounds.height
      const star = source.getBoundingClientRect()
      const sx = (star.left + star.width / 2 - bounds.left) * scale
      const sy = (star.top + star.height / 2 - bounds.top) * scale
      const paths = Array.from(camera.querySelectorAll('.beam-target'), target => {
        // Intersect a fan from the star with the projected centerline of each
        // bar. Fixed percentages can put two targets on the same sightline.
        const left = target.getBoundingClientRect()
        const right = target.nextElementSibling!.getBoundingClientRect()
        const x = (left.left - bounds.left) * scale - sx
        const y = (left.top - bounds.top) * scale - sy
        const w = (right.left - left.left) * scale
        const h = (right.top - left.top) * scale
        const lang = target.parentElement!.lang
        const side = lang === 'en' ? 1 : lang === 'ja' ? -1 : 0
        const slope = side * .68
        const divisor = w + slope * h
        const u = Math.abs(divisor) < .001 ? .5 : Math.max(0, Math.min(1, -(x + slope * y) / divisor))
        const dx = x + w * u
        const dy = y + h * u
        return { dx, dy, side, length: Math.hypot(dx, dy) }
      })
      return { sx, sy, paths }
    }
    let geometry: ReturnType<typeof measure>
    function paint(now: number) {
      const { sx, sy, paths } = geometry
      const t = still || reduced.matches ? .5 : (now - start) / 1000
      const c = ctx!
      c.setTransform(.5, 0, 0, .5, 0, 0)
      c.clearRect(0, 0, 1280, 1536)
      paths.forEach(({ dx, dy, side, length }, index) => {
        if (length > 1) {
          c.save()
          c.translate(sx, sy)
          c.rotate(Math.atan2(dx, -dy))
          // Overlapping, feathered light volumes along a slowly bending arc.
          const light = (x: number, y: number, rx: number, ry: number, color: string, opacity: number) => {
            c.globalAlpha = opacity
            c.drawImage(sprite(color), x - rx, y - ry, rx * 2, ry * 2)
          }
          const sway = Math.sin(t * .7)
          const steps = Math.max(32, Math.ceil(length / 7))
          for (let i = 0; i <= steps; i++) {
            const p = i / steps
            const arch = Math.sin(Math.PI * p)
            const x = arch * (side * Math.min(30, length * .075) + 7 * sway + 5 * Math.sin(3.6 * p - t * .85))
            const y = -length * p
            const spread = 1 - Math.exp(-6 * p)
            const width = 9 + spread * (22 + 24 * p ** 4 + 4 * Math.cos(4 * p))
            light(x - 7 * spread, y, width, 16 + 20 * spread, '#41a9fc', .043)
            light(x + 10 * spread, y, width * 1.1, 16 + 26 * spread, '#ae99fa', .038)
            light(x, y, width * .66, 32, '#f4fbff', .047)
          }
          light(0, -length, 102, 28, '#89baff', .3)
          if (index === 0) light(0, -5, 22, 24, '#41a9fc', .46)
          c.restore()
        }
      })
      if (!still && !reduced.matches) frame = requestAnimationFrame(paint)
    }
    const refresh = () => {
      cancelAnimationFrame(frame)
      geometry = measure()
      paint(performance.now())
    }
    // The beam fades in once the planes have finished moving.
    const timer = window.setTimeout(refresh, still || reduced.matches ? 0 : 800)
    camera.addEventListener('transitionend', onEnd)
    function onEnd(event: TransitionEvent) {
      if (event.propertyName === 'translate' && event.target === camera) refresh()
    }
    host.addEventListener('posechange', refresh)
    reduced.addEventListener('change', refresh)
    window.addEventListener('resize', refresh)
    return () => {
      window.clearTimeout(timer)
      camera.removeEventListener('transitionend', onEnd)
      cancelAnimationFrame(frame)
      host.removeEventListener('posechange', refresh)
      reduced.removeEventListener('change', refresh)
      window.removeEventListener('resize', refresh)
    }
  }, [still])
  return <canvas ref={ref} width={640} height={768} className="agent-beam" aria-hidden="true"/>
}
