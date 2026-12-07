import { animate, motion, useMotionValue, useTransform } from 'motion/react'
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { cardPullDurations, cardPullSettings, legLength, poseAt, pullFrame, restLeg, type Leg, type Pose, type Zoom } from './cardPull'
import {
  builtInEntries,
  createPresentation,
  deletePresentation,
  loadLibrary,
  presentationsFor,
  renamePresentation,
  type LibraryEntry,
} from '../presentations'
import { readLastScene } from './lastScene'
import { Library } from './Library'
import { Player } from './Player'
import { STAGE_H, STAGE_W } from './Stage'

// Escape zooms a presentation out into its tile in the library; clicking a tile zooms back in.
// The tile's corner radius (.library-thumb in styles.css), which the zoom rounds to.
const TILE_RADIUS = 12

function zoomFor(slug: string): Zoom | null {
  const tile = document.querySelector(`[data-thumb="${CSS.escape(slug)}"]`)?.getBoundingClientRect()
  if (!tile) return null
  const k = Math.min(innerWidth / STAGE_W, innerHeight / STAGE_H)
  const sw = STAGE_W * k, sh = STAGE_H * k
  return { sx: (innerWidth - sw) / 2, sy: (innerHeight - sh) / 2, sw, sh, tile }
}

// URL: #/ is the library; #/<presentation-slug>/<scene-number> plays one.
const slugInHash = () => location.hash.split('/')[1] || null

export function App() {
  const [entries, setEntries] = useState<LibraryEntry[]>(builtInEntries)
  const presentations = useMemo(() => presentationsFor(entries), [entries])
  const [open, setOpen] = useState<string | null>(() => {
    const slug = slugInHash()
    return slug && presentations.some((p) => p.slug === slug) ? slug : null
  })
  const [phase, setPhase] = useState<'still' | 'leaving' | 'entering'>('still')

  useEffect(() => {
    loadLibrary().then((loaded) => {
      setEntries(loaded)
      if (loaded.some((entry) => entry.deleted && entry.slug === slugInHash())) {
        history.replaceState(null, '', '#/')
        setOpen(null)
      }
    })
  }, [])

  // The pull's clock, in linear time: each corner eases itself. It only ever climbs, by 1 per leg
  // (cardPull.ts), so every change of leg is a fresh value that redraws the frame.
  // With no leg, the player simply fills the window.
  const progress = useMotionValue(0)
  const legStart = useRef(0)
  const zoom = useRef<Zoom | null>(null)
  const leg = useRef<Leg | null>(null)
  // Where the card was on the last frame, so a leg can turn around from exactly there.
  const pose = useRef<Pose | null>(null)
  /** The next leg: from the card's current pose if it is mid-flight, otherwise from rest. */
  const nextLeg = (mode: Leg['mode']): Leg =>
    leg.current && pose.current
      ? { mode, from: pose.current.o, leanFrom: pose.current.lean }
      : restLeg(mode, cardPullSettings(innerWidth, innerHeight))
  // The window-sized player layer is warped so the slide's four corners each sit partway between the
  // tile's and the window's, and clipped from the whole window down to the slide.
  const frame = useTransform(progress, (p) => {
    const z = zoom.current
    if (!z || !leg.current) return null
    const s = cardPullSettings(innerWidth, innerHeight)
    pose.current = poseAt(p - legStart.current, leg.current, z, s)
    return pullFrame(pose.current, z, s, TILE_RADIUS)
  })
  /** Sets off on a leg, drawing its first frame now, and runs it to the end. */
  const begin = (next: Leg | null) => {
    leg.current = next
    legStart.current = progress.get() + 1
    progress.jump(legStart.current)
  }
  const run = (which: 'open' | 'close') => {
    // A reversed leg takes less time because it has less distance left to cover.
    const length = leg.current ? legLength(leg.current) : 1
    return animate(progress, legStart.current + 1, {
      duration: cardPullDurations[which] * Math.max(0.4, length),
      ease: 'linear',
    })
  }

  const transform = useTransform(frame, (f) => f?.transform ?? 'none')
  const clipPath = useTransform(frame, (f) => f?.clipPath ?? 'none')

  // Escape leaves the presentation for the library, even partway through zooming in: the zoom turns
  // around from wherever it has got to.
  useEffect(() => {
    if (!open || phase === 'leaving') return
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || e.metaKey || e.ctrlKey || e.altKey) return
      if ((e.target as HTMLElement | null)?.closest('input, textarea, select, [contenteditable]')) return
      setPhase('leaving')
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, phase])

  // Leaving: the library is now laid out beneath the player, so its tile can be measured. Partway
  // through opening, the tile it set off from is kept, so the card turns around on the spot.
  useLayoutEffect(() => {
    if (phase !== 'leaving' || !open) return
    if (!leg.current) zoom.current = zoomFor(open)
    const finish = () => {
      history.replaceState(null, '', '#/')
      begin(null)
      setOpen(null)
      setPhase('still')
    }
    if (!zoom.current) return finish()
    begin(nextLeg('leave'))
    let cancelled = false
    const leaving = run('close')
    leaving.then(() => !cancelled && finish())
    return () => {
      cancelled = true
      leaving.stop()
    }
  }, [phase, open, progress])

  useLayoutEffect(() => {
    if (phase !== 'entering') return
    begin(nextLeg('enter'))
    let cancelled = false
    const entering = run('open')
    entering.then(() => {
      if (cancelled) return
      // Fully open: drop the warp altogether, so the slide is drawn untransformed and sharp.
      begin(null)
      setPhase('still')
    })
    return () => {
      cancelled = true
      entering.stop()
    }
  }, [phase, progress])

  const openPresentation = (slug: string) => {
    if (phase !== 'still') return
    zoom.current = zoomFor(slug)
    // Drawn in its tile from the first frame; the entering leg then sets off from right there.
    begin(zoom.current ? restLeg('enter', cardPullSettings(innerWidth, innerHeight)) : null)
    history.replaceState(null, '', `#/${slug}/${readLastScene(slug) + 1}`)
    setOpen(slug)
    setPhase(zoom.current ? 'entering' : 'still')
  }

  const presentation = presentations.find((p) => p.slug === open)
  return (
    <>
      {(!presentation || phase !== 'still') && (
        <Library
          presentations={presentations}
          hidden={phase !== 'still' ? open : null}
          onOpen={openPresentation}
          onCreate={async (title) => {
            const entry = await createPresentation(title)
            setEntries((list) => [...list, entry])
          }}
          onDelete={async (slug, title) => {
            const deleted = await deletePresentation(slug, title)
            setEntries((list) => list.some((entry) => entry.slug === slug)
              ? list.map((entry) => entry.slug === slug ? deleted : entry)
              : [...list, deleted])
          }}
          onRename={(slug, title) => {
            setEntries((list) => list.map((e) => (e.slug === slug ? { ...e, title } : e)))
            renamePresentation(slug, title)
          }}
        />
      )}
      {presentation && (
        <motion.div
          className="player-layer"
          style={{ transform, clipPath }}
          // Clicking it while it shrinks away turns the zoom around and opens it again.
          onPointerDownCapture={(e) => {
            if (phase !== 'leaving') return
            e.stopPropagation()
            setPhase('entering')
          }}
        >
          <Player key={presentation.slug} presentation={presentation} chrome={phase === 'still'} />
        </motion.div>
      )}
    </>
  )
}
