import { getSvgPath } from 'figma-squircle'
import { useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'

interface SquircleProps {
  /** Corner radius in px. */
  radius?: number
  /** Figma-style corner smoothing, 0 (plain arc) to 1. iOS uses ~0.6. */
  smoothing?: number
  /** Fill, clipped to the squircle shape (e.g. 'rgba(255,255,255,0.6)'). */
  background?: string
  /** Backdrop blur in px — turns the surface into frosted glass. */
  blur?: number
  /** Inner hairline, e.g. 'rgba(0,0,0,0.06)'. */
  stroke?: string
  strokeWidth?: number
  /** Box-shadow drawn behind the shape (not clipped). */
  shadow?: string
  className?: string
  style?: CSSProperties
  children?: ReactNode
}

/**
 * A surface with continuous (squircle) corners that match Figma's
 * "corner smoothing" exactly. The shape is a clip-path, so backdrop blur,
 * images and video are all clipped precisely to it.
 */
export function Squircle({
  radius = 24,
  smoothing = 0.6,
  background,
  blur,
  stroke,
  strokeWidth = 1,
  shadow,
  className,
  style,
  children,
}: SquircleProps) {
  const ref = useRef<HTMLDivElement>(null)
  const [size, setSize] = useState({ w: 0, h: 0 })

  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const measure = () => setSize({ w: el.offsetWidth, h: el.offsetHeight })
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  const path =
    size.w && size.h
      ? getSvgPath({ width: size.w, height: size.h, cornerRadius: radius, cornerSmoothing: smoothing })
      : null

  const backdrop = blur ? `blur(${blur}px) saturate(180%)` : undefined

  return (
    <div className={className} style={{ position: 'relative', ...style }}>
      {shadow && (
        <div
          aria-hidden
          style={{ position: 'absolute', inset: 0, borderRadius: radius, boxShadow: shadow, pointerEvents: 'none' }}
        />
      )}
      <div
        ref={ref}
        style={{
          position: 'relative',
          width: '100%',
          height: '100%',
          clipPath: path ? `path('${path}')` : undefined,
          borderRadius: path ? undefined : radius,
          backdropFilter: backdrop,
          WebkitBackdropFilter: backdrop,
          background,
        }}
      >
        {children}
        {stroke && path && (
          <svg
            aria-hidden
            width={size.w}
            height={size.h}
            style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}
          >
            {/* Doubled width: the clip hides the outer half, leaving a crisp inner stroke. */}
            <path d={path} fill="none" stroke={stroke} strokeWidth={strokeWidth * 2} />
          </svg>
        )}
      </div>
    </div>
  )
}
