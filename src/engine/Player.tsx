import { AnimatePresence, LayoutGroup, motion } from 'motion/react'
import { useCallback, useEffect, useState } from 'react'
import { writeLastScene } from './lastScene'
import { Navigator } from './Navigator'
import { Stage } from './Stage'
import type { Presentation, SceneTransition } from './types'

const defaultTransition: SceneTransition = {
  initial: { opacity: 0, scale: 1.015, filter: 'blur(12px)' },
  // A lingering filter (even blur(0)) would flatten CSS 3D and isolate backdrop blur, so drop it.
  animate: { opacity: 1, scale: 1, filter: 'blur(0px)', transitionEnd: { filter: 'none' } },
  exit: { opacity: 0, scale: 0.99, filter: 'blur(12px)' },
  transition: { duration: 0.7, ease: [0.22, 1, 0.36, 1] },
}

const stepsOf = (p: Presentation, i: number) => Math.max(1, p.scenes[i]?.steps ?? 1)

function readHash(p: Presentation) {
  const n = Number(location.hash.split('/')[2])
  return Number.isInteger(n) && n >= 1 && n <= p.scenes.length ? n - 1 : 0
}

/** `chrome` shows the scene tray; it is hidden while the player zooms to or from the library. */
export function Player({ presentation, chrome = true }: { presentation: Presentation; chrome?: boolean }) {
  const [pos, setPos] = useState(() => ({ scene: readHash(presentation), step: 0 }))
  const count = presentation.scenes.length

  const goTo = useCallback(
    (scene: number, step = 0) => {
      const s = Math.min(Math.max(scene, 0), count - 1)
      setPos({ scene: s, step: Math.min(Math.max(step, 0), stepsOf(presentation, s) - 1) })
    },
    [count, presentation],
  )

  const next = useCallback(() => {
    setPos(({ scene, step }) => {
      if (step < stepsOf(presentation, scene) - 1) return { scene, step: step + 1 }
      if (scene < count - 1) return { scene: scene + 1, step: 0 }
      return { scene, step }
    })
  }, [count, presentation])

  const prev = useCallback(() => {
    setPos(({ scene, step }) => {
      if (step > 0) return { scene, step: step - 1 }
      if (scene > 0) return { scene: scene - 1, step: stepsOf(presentation, scene - 1) - 1 }
      return { scene, step }
    })
  }, [presentation])

  useEffect(() => {
    history.replaceState(null, '', `#/${presentation.slug}/${pos.scene + 1}`)
    writeLastScene(presentation.slug, pos.scene)
  }, [presentation.slug, pos.scene])

  useEffect(() => {
    document.title = presentation.title
  }, [presentation.title])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return
      // Let scene content (inputs, menus) keep its own keys.
      const target = e.target as HTMLElement | null
      if (target?.closest('input, textarea, select, [contenteditable]')) return
      // Only the arrow keys move through the presentation; clicks belong to scene content.
      switch (e.key) {
        case 'ArrowRight':
        case 'ArrowDown':
          e.preventDefault()
          next()
          break
        case 'ArrowLeft':
        case 'ArrowUp':
          e.preventDefault()
          prev()
          break
        case 'f':
          if (document.fullscreenElement) document.exitFullscreen()
          else document.documentElement.requestFullscreen()
          break
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [next, prev])

  const def = presentation.scenes[pos.scene]
  // A new presentation has no scenes yet: just its empty canvas.
  if (!def) {
    return (
      <Stage fullBleed={presentation.fullBleed}>
        <div className="stage-surface" />
      </Stage>
    )
  }
  const t = { ...defaultTransition, ...def.transition }
  const Scene = def.component
  const canAdvance = pos.scene < count - 1 || pos.step < stepsOf(presentation, pos.scene) - 1

  return (
    <>
      <Stage fullBleed={presentation.fullBleed}>
        <div className="stage-surface">
          {/* LayoutGroup lets elements with a shared layoutId morph between scenes. */}
          <LayoutGroup>
            <AnimatePresence initial={false}>
              <motion.div
                key={def.group ?? def.id}
                className="scene"
                initial={t.initial}
                animate={t.animate}
                exit={t.exit}
                transition={t.transition}
              >
                <Scene sceneId={def.id} step={pos.step} />
              </motion.div>
            </AnimatePresence>
          </LayoutGroup>
          {chrome && presentation.showNextButton && canAdvance && (
            <button className="player-next" type="button" onClick={next}>Next</button>
          )}
        </div>
      </Stage>
      {chrome && <Navigator presentation={presentation} current={pos.scene} onSelect={goTo} />}
    </>
  )
}
