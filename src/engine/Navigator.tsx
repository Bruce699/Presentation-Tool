import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Squircle } from './Squircle'
import { Miniature } from './Stage'
import type { Presentation } from './types'

const TRAY_HEIGHT = 0.1 // fraction of the window height the tray occupies
const BOTTOM_GAP = 12
const REVEAL_ZONE = 48 // px from the bottom edge that opens the tray

// Everything in the tray is derived from its height so it stays proportional.
function trayMetrics() {
  const tray = Math.round(window.innerHeight * TRAY_HEIGHT)
  const pad = Math.max(5, Math.round(tray * 0.1))
  const thumbH = tray - pad * 2
  const thumbRadius = Math.round(thumbH * 0.14)
  return {
    tray,
    pad,
    thumbW: Math.round((thumbH * 16) / 9),
    thumbRadius,
    // Concentric corners: outer radius = inner radius + padding.
    trayRadius: thumbRadius + pad,
    labelSize: Math.max(9, Math.round(thumbH * 0.15)),
    labelInset: Math.max(5, Math.round(thumbH * 0.1)),
  }
}

interface Props {
  presentation: Presentation
  current: number
  onSelect: (index: number) => void
}

export function Navigator({ presentation, current, onSelect }: Props) {
  const [open, setOpen] = useState(false)
  const [m, setM] = useState(trayMetrics)
  const scroller = useRef<HTMLDivElement>(null)
  const wasOpen = useRef(false)

  useEffect(() => {
    const onResize = () => setM(trayMetrics())
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [])

  useEffect(() => {
    const onMove = (e: MouseEvent) => {
      const fromBottom = window.innerHeight - e.clientY
      // Tray stays open while the pointer is over it, plus a little slack above.
      const keepZone = BOTTOM_GAP + trayMetrics().tray + 40
      if (fromBottom <= REVEAL_ZONE) setOpen(true)
      else if (fromBottom > keepZone) setOpen(false)
    }
    const onLeave = () => setOpen(false)
    window.addEventListener('mousemove', onMove)
    document.documentElement.addEventListener('mouseleave', onLeave)
    return () => {
      window.removeEventListener('mousemove', onMove)
      document.documentElement.removeEventListener('mouseleave', onLeave)
    }
  }, [])

  // Vertical wheel scrolls the strip horizontally.
  useEffect(() => {
    const el = scroller.current
    if (!el) return
    const onWheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
        e.preventDefault()
        el.scrollLeft += e.deltaY
      }
    }
    el.addEventListener('wheel', onWheel, { passive: false })
    return () => el.removeEventListener('wheel', onWheel)
  }, [open])

  // Position the newly mounted strip before it becomes visible.
  useLayoutEffect(() => {
    const opening = open && !wasOpen.current
    wasOpen.current = open
    const strip = scroller.current
    if (!open || !strip) return
    const item = strip.querySelector<HTMLElement>(`[data-index="${current}"]`)
    if (!item) return

    const stripBounds = strip.getBoundingClientRect()
    const itemBounds = item.getBoundingClientRect()
    const left = strip.scrollLeft + itemBounds.left - stripBounds.left + (itemBounds.width - strip.clientWidth) / 2
    if (opening) strip.scrollLeft = left
    else strip.scrollTo({ left, behavior: 'smooth' })
  }, [open, current])

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="navigator"
          style={{ bottom: BOTTOM_GAP }}
          initial={{ opacity: 0, y: 24, filter: 'blur(8px)' }}
          animate={{ opacity: 1, y: 0, filter: 'blur(0px)', transitionEnd: { filter: 'none' } }}
          exit={{ opacity: 0, y: 24, filter: 'blur(8px)' }}
          transition={{ type: 'spring', stiffness: 380, damping: 34 }}
          onClick={(e) => e.stopPropagation()}
        >
          <Squircle
            radius={m.trayRadius}
            smoothing={0.6}
            background="rgba(255, 255, 255, 0.62)"
            blur={32}
            stroke="rgba(0, 0, 0, 0.06)"
            shadow="0 1px 2px rgba(0,0,0,0.04), 0 12px 40px rgba(0,0,0,0.10)"
          >
            <div ref={scroller} className="navigator-strip" style={{ gap: m.pad, padding: m.pad, height: m.tray }}>
              {presentation.scenes.map((scene, i) => {
                const Scene = scene.component
                const active = i === current
                return (
                  <button
                    key={scene.id}
                    data-index={i}
                    className="navigator-item"
                    onClick={() => onSelect(i)}
                    title={scene.title}
                  >
                    <Squircle
                      radius={m.thumbRadius}
                      smoothing={0.6}
                      stroke={active ? 'rgba(10, 132, 255, 1)' : 'rgba(0, 0, 0, 0.08)'}
                      strokeWidth={active ? 2 : 1}
                    >
                      <Miniature width={m.thumbW}>
                        <Scene sceneId={scene.id} step={Math.max(1, scene.steps ?? 1) - 1} thumbnail />
                      </Miniature>
                      <span
                        className={active ? 'navigator-number active' : 'navigator-number'}
                        style={{ top: m.labelInset, left: m.labelInset + 1, fontSize: m.labelSize }}
                      >
                        {i + 1}
                      </span>
                    </Squircle>
                  </button>
                )
              })}
            </div>
          </Squircle>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
