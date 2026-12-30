import { AnimatePresence, motion, useMotionValue, useTransform, useVelocity } from 'motion/react'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { STAGE_H, STAGE_W } from '../../../engine/Stage'
import type { SceneProps } from '../../../engine/types'
import { getRecommendation } from '../nav-bar/content.js'
import { SmartNavBar } from '../nav-bar/SmartNavBar.jsx'
import { ASK, AskBubble, RejectLine } from './AskBubble'
import { BarGuides } from './BarGuides'
import { Caption, type CaptionId } from './Caption'
import { SEQUENCE_LENGTH, SEQUENCE_SCALE } from './layout'

// One bar shared by every scene in the 'nav-bar' group. Each scene is a state of the bar;
// moving between scenes animates the bar from one state to the next.
type BarState = {
  categories: string[]
  visibleItems: number
  /** Padding on each side of a label; the gap between words is twice this. */
  itemPadding: number
  storesLabel: boolean
  /** Hold the More dropdown open. Categories added while it's open slide in on new lines. */
  moreOpen?: boolean
  /** Utility buttons shown (defaults to all four). Removed ones blur out and shrink. */
  utilities?: typeof ALL_UTILITIES
  /** Where the camera looks (defaults to the whole slide). Can depend on where things sit in the bar. */
  camera?: Camera | ((bar: BarGeometry) => Camera)
  /** Show the divider between More and Support (it grows in, see DIVIDER). */
  divider?: boolean
  /** How things slide when this state arrives or is left (defaults to the springy layout motion). */
  layoutTransition?: typeof LAYOUT_PAN
  /** Show the Ask bubble beside the bar (the bar shrinks to make room); 'gemini' fills it with Gemini blue. */
  ask?: 'plain' | 'gemini'
  /** Gray the Ask bubble out and strike it through in red (the bar stays as it is). */
  rejected?: boolean
  /** Text set above the bar (see Caption). */
  caption?: CaptionId
  /** Fade the caption back so it stays readable without competing with the bar. */
  captionDimmed?: boolean
  /** What to surface for this user: the most relevant categories come out of More (see SmartNavBar). */
  recommendation?: Recommendation
  /** Support rolls through the recommendation's shortcuts: 0, 1, then 2 for "Need help with anything?". */
  supportStep?: 0 | 1 | 2
  /** Coming back to the original bar from another user's: show the reset (see SmartNavBar's revealDefault). */
  resetReveal?: boolean
  /** Draw construction lines over the bar (see BarGuides). */
  guides?: boolean
  /** Fade the bar to a gray wireframe: gray text and icons, outlined logo, plain avatar circle. */
  wireframe?: boolean
  /** Show the Google Store page behind the bar, with the bar in its header (see SITE). Leaving, it slides down. */
  website?: boolean
}

/** Zoom, plus the slide point (in stage px) the camera centres on. */
type Camera = { zoom: number; focusX: number; focusY: number }

/** Positions measured from the rendered bar, in the bar's own px from its left edge. */
type BarGeometry = { moreRight: number }

const WIDE: Camera = { zoom: 1, focusX: STAGE_W / 2, focusY: STAGE_H / 2 }
// Close on the bar's right end: 3.2x, with the rounded end sitting 84% of the way across.
const END_ZOOM = 3.2
const END_AT = 0.84
const BAR_END = STAGE_W / 2 + (STAGE_W * 0.8) / 2
const RIGHT_END: Camera = { zoom: END_ZOOM, focusX: BAR_END - (STAGE_W * END_AT - STAGE_W / 2) / END_ZOOM, focusY: STAGE_H / 2 }
const CAMERA_MOVE = { duration: 1.2, ease: [0.5, 0, 0, 1] as const }
// Pans at a fixed zoom follow layout changes, so they use the same timing as those (--pad-duration and
// --pad-ease in nav-bar.css) and keep whatever they follow centred the whole way.
const LAYOUT_PAN = { duration: 1.2, ease: [0.45, 0, 0.2, 1] as const }
// Motion blur follows how fast the zoom is changing: about 3px at the fastest moment
// (~0.33s in), fading to nothing as the camera settles.
const MOTION_BLUR = 0.6 // stage px of blur per unit of relative zoom speed (1/s)
const MAX_MOTION_BLUR = 3

const STORE_CATEGORIES = ['phones', 'wireless', 'watches', 'earbuds', 'home', 'accessories', 'offers']
const ALL_CATEGORIES = [...STORE_CATEGORIES, 'laptops', 'glasses']
// Categories left in the bar once More arrives; the rest (from Smart Home on) live in More.
const OUTSIDE_MORE = 4
const ALL_UTILITIES = { search: true, stores: true, cart: true, ecosystem: true }
const FINAL_UTILITIES = { ...ALL_UTILITIES, stores: false, cart: false }
const FINAL_PADDING = 14

// The divider between More and Support. The prototype leaves ~25px either side of it against 32px
// item gaps; scaled to our 28px gaps that is ~22px, so it sits centred with 22px each side.
// More's 14px padding and Support's 14px margin make up the rest of each side.
const DIVIDER = { before: 22 - FINAL_PADDING, after: 22 - FINAL_PADDING, width: 1.5 }

// The real store.google.com/category/phones page, captured in a 1440×810 viewport with its own header hidden.
// It is scaled so the bar's ends line up with the hero card's edges (23px in from each side of the page),
// with the bar's middle 42px down the page, where the real header's links sit.
const SITE_SCALE = (STAGE_W * 0.8) / (1440 - 2 * 23)
const SITE_WIDTH = 1440 * SITE_SCALE
const SITE_HEIGHT = 810 * SITE_SCALE
const SITE_TOP = STAGE_H / 2 - 42 * SITE_SCALE
// The camera on the whole page, centred in the slide (which lifts the bar up into its header).
const SITE_VIEW: Camera = { zoom: 1, focusX: STAGE_W / 2, focusY: SITE_TOP + SITE_HEIGHT / 2 }
// Leaving, the page slides down a full slide height: clear of the frame even in a letterboxed full screen.
const SITE_AWAY = STAGE_H

// Bar px (from the bar's left edge) to stage px, for pointing the camera at things in the bar.
const barToStageX = (x: number) => STAGE_W / 2 + (x - SEQUENCE_LENGTH / 2) * SEQUENCE_SCALE
const closeOn = (barX: number): Camera => ({ zoom: END_ZOOM, focusX: barToStageX(barX), focusY: STAGE_H / 2 })
// The middle of the gap between More and Support, before the divider arrives.
const MORE_SUPPORT_GAP = (bar: BarGeometry) => closeOn(bar.moreRight + FINAL_PADDING)
// The divider's centre once it is in.
const ON_DIVIDER = (bar: BarGeometry) => closeOn(bar.moreRight + FINAL_PADDING + DIVIDER.before + DIVIDER.width / 2)

// The users from the quotes, in the prototype's recommendation shape (content.js).
// College: the prototype's own rule, surfacing Phones, Tablets, Earbuds and Offers, and the shortcuts
// "Looking for student discounts?" and "Explore spatial audio".
type Recommendation = { id: string; order: string[]; shortcutIds: string[] }
const COLLEGE: Recommendation = getRecommendation('The user just got into college.')
// A recent Pixel 10 Pro buyer: the prototype's recent-order categories (Accessories, Watches & Trackers and
// Earbuds, then Tablets), with shortcuts for the order's arrival and the trade-in.
const RECENT_ORDER: Recommendation = {
  ...getRecommendation('The user ordered a Pixel 10 Pro two weeks ago.'),
  shortcutIds: ['arrival', 'tradeinvalue'],
}

// The Google Store bar: every category inline, no More.
const STORE_BAR: BarState = { categories: STORE_CATEGORIES, visibleItems: STORE_CATEGORIES.length, itemPadding: 11, storesLabel: true }

// The finished bar: four categories, More, divider, Support, then Search, apps and profile.
const FINAL_BAR: BarState = { categories: ALL_CATEGORIES, visibleItems: OUTSIDE_MORE, itemPadding: FINAL_PADDING, storesLabel: true, utilities: FINAL_UTILITIES, divider: true }

export const NAV_BAR_STATES: Record<string, BarState> = {
  // The whole store page, centred in the slide, with the bar as its header.
  'store-website': { ...STORE_BAR, website: true, camera: SITE_VIEW },
  // Everything moves down until the bar sits in the middle of the slide, the page continuing below it.
  'website-focus': { ...STORE_BAR, website: true },
  // The page slides down out of the frame, leaving the bar on its own.
  'store-bar': STORE_BAR,
  // More blurs in and takes Smart Home, Accessories and Offers, leaving four categories outside.
  'more-absorbs': { categories: STORE_CATEGORIES, visibleItems: OUTSIDE_MORE, itemPadding: 11, storesLabel: true },
  // More's dropdown opens (0.3s) with Smart Home, Accessories and Offers.
  'more-opens': { categories: STORE_CATEGORIES, visibleItems: OUTSIDE_MORE, itemPadding: 11, storesLabel: true, moreOpen: true },
  // Laptops slides down and blurs in on a new line (0.5s).
  'laptops-added': { categories: [...STORE_CATEGORIES, 'laptops'], visibleItems: OUTSIDE_MORE, itemPadding: 11, storesLabel: true, moreOpen: true },
  // Smart Glasses does the same below it (0.5s).
  'glasses-added': { categories: ALL_CATEGORIES, visibleItems: OUTSIDE_MORE, itemPadding: 11, storesLabel: true, moreOpen: true },
  // The dropdown closes (0.3s).
  'menu-closes': { categories: ALL_CATEGORIES, visibleItems: OUTSIDE_MORE, itemPadding: 11, storesLabel: true },
  // The camera moves in close on the bar's right end.
  'zoom-right-end': { categories: ALL_CATEGORIES, visibleItems: OUTSIDE_MORE, itemPadding: 11, storesLabel: true, camera: RIGHT_END },
  // Stores blurs out and shrinks; Search slides into its place.
  'stores-removed': { categories: ALL_CATEGORIES, visibleItems: OUTSIDE_MORE, itemPadding: 11, storesLabel: true, utilities: { ...ALL_UTILITIES, stores: false }, camera: RIGHT_END },
  // The cart does the same.
  'cart-removed': { categories: ALL_CATEGORIES, visibleItems: OUTSIDE_MORE, itemPadding: 11, storesLabel: true, utilities: { ...ALL_UTILITIES, stores: false, cart: false }, camera: RIGHT_END },
  // The camera pulls back out to the whole bar.
  'zoom-out': { categories: ALL_CATEGORIES, visibleItems: OUTSIDE_MORE, itemPadding: 11, storesLabel: true, utilities: { ...ALL_UTILITIES, stores: false, cart: false } },
  // Construction lines draw in (the bar's box in gray, then its content band and text edges in blue)
  // while the bar fades to a gray wireframe.
  'bar-guides': { categories: ALL_CATEGORIES, visibleItems: OUTSIDE_MORE, itemPadding: 11, storesLabel: true, utilities: { ...ALL_UTILITIES, stores: false, cart: false }, guides: true, wireframe: true },
  // The gaps ease out to their final size, 14px a side (28px between words) over 1.2s (see --pad-duration);
  // the tags roll up to 14.
  'gaps-14': { categories: ALL_CATEGORIES, visibleItems: OUTSIDE_MORE, itemPadding: 14, storesLabel: true, utilities: { ...ALL_UTILITIES, stores: false, cart: false }, guides: true, wireframe: true },
  // Back to normal: the guides fade away and colour returns, keeping the new 14px gaps.
  'recovered': { categories: ALL_CATEGORIES, visibleItems: OUTSIDE_MORE, itemPadding: FINAL_PADDING, storesLabel: true, utilities: FINAL_UTILITIES },
  // The camera moves in close on the gap between More and Support (as close as on the right end).
  'zoom-more-support': { categories: ALL_CATEGORIES, visibleItems: OUTSIDE_MORE, itemPadding: FINAL_PADDING, storesLabel: true, utilities: FINAL_UTILITIES, camera: MORE_SUPPORT_GAP, layoutTransition: LAYOUT_PAN },
  // The divider grows in from its middle as More and Support ease apart; the camera keeps it centred.
  // Things slide on the camera's pan timing so the line never drifts off centre.
  'divider-in': { categories: ALL_CATEGORIES, visibleItems: OUTSIDE_MORE, itemPadding: FINAL_PADDING, storesLabel: true, utilities: FINAL_UTILITIES, divider: true, camera: ON_DIVIDER, layoutTransition: LAYOUT_PAN },
  // The camera pulls back out to the finished bar.
  'final-zoom-out': FINAL_BAR,
  // The Ask bubble grows in from the right while the bar shrinks to make room; its content blurs in.
  'ask-in': { ...FINAL_BAR, ask: 'plain' },
  // The bubble takes Gemini blue; icon and label turn white, the label bold.
  'ask-gemini': { ...FINAL_BAR, ask: 'gemini' },
  // The Ask bubble grays out while a red line strikes it through; the bar is untouched.
  'ask-rejected': { ...FINAL_BAR, ask: 'gemini', rejected: true },
  // The bubble shrinks away and the bar stretches back.
  'ask-out': FINAL_BAR,
  // "Intent-driven shopping experience?" blurs in above the bar, rising into place.
  'headline': { ...FINAL_BAR, caption: 'headline' },
  // The headline blurs out upward; the user's context blurs in line by line, in quotes.
  'user-context': { ...FINAL_BAR, caption: 'college' },
  // The quote fades back to a lighter gray.
  'context-dimmed': { ...FINAL_BAR, caption: 'college', captionDimmed: true },
  // The most relevant categories come out of More; the top three reveal in Gemini blue.
  'college-categories': { ...FINAL_BAR, caption: 'college', captionDimmed: true, recommendation: COLLEGE },
  // Support rolls to the first shortcut,
  'support-student': { ...FINAL_BAR, caption: 'college', captionDimmed: true, recommendation: COLLEGE, supportStep: 0 },
  // then the second,
  'support-audio': { ...FINAL_BAR, caption: 'college', captionDimmed: true, recommendation: COLLEGE, supportStep: 1 },
  // then "Need help with anything?".
  'support-help': { ...FINAL_BAR, caption: 'college', captionDimmed: true, recommendation: COLLEGE, supportStep: 2 },

  // The same story for a recent Pixel 10 Pro buyer. A new quote replaces the last one; the bar stays as the
  // college user left it until the buyer's categories replace those directly.
  'order-context': { ...FINAL_BAR, caption: 'order', recommendation: COLLEGE, supportStep: 2 },
  'order-dimmed': { ...FINAL_BAR, caption: 'order', captionDimmed: true, recommendation: COLLEGE, supportStep: 2 },
  // Support keeps "Need help with anything?" (the same for both users) until it rolls to the buyer's first shortcut.
  'order-categories': { ...FINAL_BAR, caption: 'order', captionDimmed: true, recommendation: RECENT_ORDER, supportStep: 2 },
  // "Your Pixel 10 Pro will arrive in 2 days",
  'order-support-arrival': { ...FINAL_BAR, caption: 'order', captionDimmed: true, recommendation: RECENT_ORDER, supportStep: 0 },
  // "Verify your trade-in value",
  'order-support-tradein': { ...FINAL_BAR, caption: 'order', captionDimmed: true, recommendation: RECENT_ORDER, supportStep: 1 },
  // then "Need help with anything?".
  'order-support-help': { ...FINAL_BAR, caption: 'order', captionDimmed: true, recommendation: RECENT_ORDER, supportStep: 2 },

  // A brand-new user: the quote arrives while the bar stays as the buyer left it; as the quote fades back, the
  // bar returns to the original (nothing known, so Support is still Support).
  'new-user-context': { ...FINAL_BAR, caption: 'new-user', recommendation: RECENT_ORDER, supportStep: 2 },
  'new-user-dimmed': { ...FINAL_BAR, caption: 'new-user', captionDimmed: true, resetReveal: true },
}

export default function NavBarSequence({ sceneId, thumbnail }: SceneProps) {
  const state = NAV_BAR_STATES[sceneId]
  const root = useRef<HTMLDivElement>(null)

  // Measure where things sit in the bar, for cameras that aim at them.
  const [geometry, setGeometry] = useState<BarGeometry | null>(null)
  useLayoutEffect(() => {
    let cancelled = false
    const read = () => {
      const bar = root.current?.querySelector<HTMLElement>('.smart-bar')
      const chevron = bar?.querySelector('.more-button > :last-child')
      if (cancelled || !bar || !chevron) return
      const box = bar.getBoundingClientRect()
      const moreRight = (chevron.getBoundingClientRect().right - box.left) / (box.width / bar.offsetWidth)
      setGeometry(g => (g && Math.abs(g.moreRight - moreRight) < 0.1 ? g : { moreRight }))
    }
    read()
    document.fonts.ready.then(read)
    return () => {
      cancelled = true
    }
  }, [sceneId])

  // Resolve the camera. One that needs measurements holds the last view until they arrive, then jumps
  // straight there (only happens when a scene is opened directly).
  const spec = state.camera ?? WIDE
  const resolved = typeof spec === 'function' ? (geometry ? spec(geometry) : null) : spec
  const previous = useRef<Camera | null>(null)
  const camera = resolved ?? previous.current ?? WIDE
  // Zoom changes are camera moves; pans at the same zoom follow the layout they track.
  const transition =
    previous.current === null ? { duration: 0 } : previous.current.zoom === camera.zoom ? LAYOUT_PAN : CAMERA_MOVE
  useEffect(() => {
    if (resolved) previous.current = resolved
  })

  const zoom = useMotionValue(camera.zoom)
  const zoomSpeed = useVelocity(zoom)
  const motionBlur = useTransform(() => {
    const px = Math.min(MAX_MOTION_BLUR, (MOTION_BLUR * Math.abs(zoomSpeed.get())) / zoom.get())
    // The filter is drawn before the zoom, so divide by it to keep the blur's on-screen size.
    return px < 0.05 ? 'none' : `blur(${(px / zoom.get()).toFixed(2)}px)`
  })
  return (
    <motion.div
      ref={root}
      style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', transformOrigin: '50% 50%', scale: zoom, filter: motionBlur }}
      initial={false}
      // translate(t) scale(z) about the centre: the focus point lands in the middle of the slide.
      animate={{
        scale: camera.zoom,
        x: (STAGE_W / 2 - camera.focusX) * camera.zoom,
        y: (STAGE_H / 2 - camera.focusY) * camera.zoom,
      }}
      transition={transition}
    >
      <motion.img
        src="/images/store-phones.jpg"
        alt=""
        draggable={false}
        style={{
          position: 'absolute',
          left: (STAGE_W - SITE_WIDTH) / 2,
          top: SITE_TOP,
          width: SITE_WIDTH,
          height: SITE_HEIGHT,
          borderRadius: 18,
          boxShadow: '0 12px 48px rgba(32, 33, 36, 0.08)',
          pointerEvents: 'none',
        }}
        initial={false}
        animate={{ y: state.website ? 0 : SITE_AWAY }}
        transition={LAYOUT_PAN}
      />
      {/* Bar and Ask bubble share the bar's full length: the bubble sits at the right end and the bar
          shrinks to leave room for it. */}
      <div style={{ transform: `scale(${SEQUENCE_SCALE})`, width: SEQUENCE_LENGTH, position: 'relative' }}>
        <SmartNavBar
          categories={state.categories}
          visibleItems={state.visibleItems}
          itemPadding={state.itemPadding}
          storesLabel={state.storesLabel}
          moreOpen={state.moreOpen}
          utilities={state.utilities ?? ALL_UTILITIES}
          divider={!!state.divider}
          dividerSpacing={DIVIDER}
          animateDivider
          layoutTransition={state.layoutTransition}
          recommendation={state.recommendation}
          supportStep={state.supportStep}
          revealDefault={state.resetReveal}
          length={state.ask ? SEQUENCE_LENGTH - ASK.width - ASK.gap : SEQUENCE_LENGTH}
          fixedType
          evenGaps
          wireframe={state.wireframe}
          animateLayout={!thumbnail}
        />
        <AnimatePresence initial={false}>
          {state.ask && <AskBubble key="ask" gemini={state.ask === 'gemini'} rejected={state.rejected} still={thumbnail} />}
        </AnimatePresence>
        <Caption id={state.caption} dimmed={state.captionDimmed} still={thumbnail} />
        <AnimatePresence initial={false}>
          {state.rejected && <RejectLine key="reject" left={SEQUENCE_LENGTH - ASK.width} width={ASK.width} still={thumbnail} />}
        </AnimatePresence>
      </div>
      <BarGuides visible={!!state.guides} still={thumbnail} />
    </motion.div>
  )
}
