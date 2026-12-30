import { useEffect, useState, type ReactNode } from 'react'

// Every scene is authored on a fixed 1920×1080 canvas and scaled to fit,
// so pixel values in scenes are exact regardless of window size.
export const STAGE_W = 1920
export const STAGE_H = 1080

function fitScale() {
  return Math.min(window.innerWidth / STAGE_W, window.innerHeight / STAGE_H)
}

export function Stage({ children, fullBleed }: { children: ReactNode; fullBleed?: boolean }) {
  const [scale, setScale] = useState(fitScale)

  useEffect(() => {
    const onResize = () => setScale(fitScale())
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [])

  return (
    <div className="viewport">
      <div
        className="stage"
        style={{
          ...{ '--screen-px': `${1 / scale}px` },
          // Keep the design scale but extend every scene through the viewport margins.
          width: fullBleed ? `calc(100vw / ${scale} + 2px)` : STAGE_W,
          height: fullBleed ? `calc(100vh / ${scale} + 2px)` : STAGE_H,
          transform: `translate(-50%, -50%) scale(${scale})`,
        }}
      >
        {children}
      </div>
    </div>
  )
}

/** Renders a scene at full canvas size, shrunk to `width` px wide. */
export function Miniature({ width, children }: { width: number; children: ReactNode }) {
  const scale = width / STAGE_W
  return (
    <div style={{ width, height: STAGE_H * scale, overflow: 'hidden', position: 'relative' }}>
      <div
        className="stage-surface"
        inert
        style={{
          width: STAGE_W,
          height: STAGE_H,
          transform: `scale(${scale})`,
          transformOrigin: '0 0',
          pointerEvents: 'none',
        }}
      >
        {children}
      </div>
    </div>
  )
}
