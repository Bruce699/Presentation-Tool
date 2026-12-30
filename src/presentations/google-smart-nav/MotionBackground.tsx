import { useEffect, useLayoutEffect, useRef } from 'react'
import { STAGE_H, STAGE_W } from '../../engine/Stage'
import type { SceneProps } from '../../engine/types'
import { startAurora } from './aurora'
import './aurora.css'

export function MotionBackground({ thumbnail }: Pick<SceneProps, 'thumbnail'>) {
  const surface = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)

  // Extend only the background into any margins outside the fitted 16:9 stage.
  useLayoutEffect(() => {
    if (thumbnail) return
    const el = surface.current!
    const fit = () => {
      const aspect = window.innerWidth / window.innerHeight
      el.style.width = Math.max(STAGE_W, STAGE_H * aspect) + 'px'
      el.style.height = Math.max(STAGE_H, STAGE_W / aspect) + 'px'
    }
    fit()
    window.addEventListener('resize', fit)
    return () => window.removeEventListener('resize', fit)
  }, [thumbnail])

  useEffect(() => {
    if (canvas.current) return startAurora(canvas.current)
  }, [thumbnail])

  return (
    <div ref={surface} className="smart-nav-aurora" aria-hidden="true">
      <div className="smart-nav-light">
        {!thumbnail && <canvas ref={canvas} width={1280} height={238} />}
      </div>
    </div>
  )
}
