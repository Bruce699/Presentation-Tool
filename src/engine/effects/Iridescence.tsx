import { useLayoutEffect, useRef, type CSSProperties } from 'react'
import { renderGlass, type SurfaceCamera } from './renderGlass'
import './iridescence.css'

export const glassPalette = ['#6541ec', '#f36deb', '#62bdf7', '#ff9752'] as const

export type IridescenceProps = {
  /** One to four hex colors. In order: accent, bloom, cool halo, warm halo. */
  colors?: readonly string[]
  /** Map the four colors left to right (true) or top to bottom. */
  gradient?: boolean | "vertical"
  /** Use overlay to preserve the host's own background. */
  mode?: 'glass' | 'overlay'
  /** Defaults to the host's CSS corner radius. */
  radius?: number
  /** Multipliers relative to the reference. */
  intensity?: number
  glow?: number
  speed?: number
  /** Offset the glass highlights in seconds without retiming the camera or ripples. */
  shimmerOffset?: number
  /** Horizontal phase of the moving light field. */
  shimmerShift?: number
  /** Diagonal starting fill, blended into glass by --glass-mix. */
  morphFrom?: [string, string]
  camera?: SurfaceCamera
  ripples?: boolean
  paused?: boolean
  /** Paint over an opaque image or video inside the host. */
  foreground?: boolean
}

/**
 * Add as a child of a positioned, isolated element (or use className="iridescent").
 * This layer has no layout or pointer footprint. Keep overflow visible for the halo.
 */
export function Iridescence({
  colors = glassPalette, gradient = false, mode = 'glass', radius, speed = 1, shimmerOffset = 0, shimmerShift = 0, intensity = 1,
  glow = 1, camera, morphFrom, ripples, paused = false, foreground = false,
}: IridescenceProps) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const renderer = useRef<ReturnType<typeof renderGlass>>(null)
  const palette = glassPalette.map((fallback, i) => {
    const hex = colors[i % colors.length] ?? fallback
    if (/^#[0-9a-f]{3}$/i.test(hex)) return '#' + [...hex.slice(1)].map(c => c + c).join('')
    return /^#[0-9a-f]{6}$/i.test(hex) ? hex : fallback
  })
  useLayoutEffect(() => {
    renderer.current = renderGlass(canvas.current!)
    return () => renderer.current?.dispose()
  }, [])
  useLayoutEffect(() => {
    renderer.current?.update({ colors: palette, gradient, speed, shimmerOffset, shimmerShift, intensity, glow, paused, ripples, morphFrom, camera })
  })

  return (
    <span aria-hidden="true" className="iridescence" data-surface={mode} data-gradient={gradient || undefined}
      style={{
        borderRadius: radius, zIndex: foreground ? 1 : -1,
        '--glass-accent': palette[0], '--glass-bloom': palette[1],
        '--glass-cool': palette[2], '--glass-warm': palette[3],
        '--glass-intensity': intensity, '--glass-glow': glow,
      } as CSSProperties}>
      <canvas ref={canvas} />
    </span>
  )
}
