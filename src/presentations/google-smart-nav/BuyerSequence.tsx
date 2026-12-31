import { useEffect, useState } from 'react'
import { useReducedMotion } from 'motion/react'
import { SmartNavBar } from '../smart-navigation/nav-bar/SmartNavBar.jsx'
import { NAV_BAR_STATES } from '../smart-navigation/scenes/NavBarSequence'
import { SEQUENCE_LENGTH, SEQUENCE_SCALE } from '../smart-navigation/scenes/layout'
import { PixelTruck } from './PixelTruck'
import campus from './doodles/college-campus-loop.svg'
import stillCampus from './doodles/college-campus.svg'
import googleGradient from './google-gradient.svg'

// The docked bar already matches Smart Navigation 22 and 23.
export const buyerScenes = [
  { id: 'order-categories', title: 'Buyer categories' },
  { id: 'order-support-arrival', title: 'Pixel arrival' },
  { id: 'support-student', title: 'Student discounts' },
  { id: 'order-reset', title: 'Default navigation' },
  { id: 'floating-bar', title: 'Floating navigation' },
  { id: 'pixel-truck', title: 'Pixel delivery' },
  { id: 'pixel-truck-grey', title: 'Pixel delivery in grey' },
  { id: 'pixel-truck-grey-categories', title: 'Pixel accessories' },
  { id: 'pixel-truck-grey-arrival', title: 'Your Pixel arrives in 2 days' },
  { id: 'pixel-truck-grey-tradein', title: 'Verify your trade-in value' },
  { id: 'pixel-truck-grey-help', title: 'Need help with anything?' },
  { id: 'college-campus', title: 'First day on campus' },
  { id: 'college-campus-grey', title: 'Campus in grey' },
  { id: 'college-campus-grey-categories', title: 'College categories' },
  { id: 'college-campus-grey-student', title: 'Check student discount' },
  { id: 'college-campus-grey-audio', title: 'Compare spatial audio' },
  { id: 'college-campus-grey-help', title: 'Need help with anything?' },
  { id: 'college-campus-grey-reset', title: 'Default navigation' },
]

const defaultMotionRate = 1.4
const buyerCategories = { ...NAV_BAR_STATES['order-categories'], supportStep: undefined }
const collegeBar = {
  ...NAV_BAR_STATES['support-help'],
  recommendation: {
    ...NAV_BAR_STATES['support-help'].recommendation!,
    shortcutIds: ['checkStudent', 'compareAudio'],
  },
}
const bars: typeof NAV_BAR_STATES = {
  'intent-store': NAV_BAR_STATES['ask-out'],
  'order-categories': buyerCategories,
  'order-support-arrival': NAV_BAR_STATES['order-support-arrival'],
  'order-support-tradein': NAV_BAR_STATES['order-support-tradein'],
  'order-support-help': NAV_BAR_STATES['order-support-help'],
  'support-student': NAV_BAR_STATES['support-student'],
  'order-reset': NAV_BAR_STATES['ask-out'],
  'floating-bar': NAV_BAR_STATES['ask-out'],
  'pixel-truck': NAV_BAR_STATES['ask-out'],
  'pixel-truck-grey': NAV_BAR_STATES['ask-out'],
  'pixel-truck-grey-categories': buyerCategories,
  'pixel-truck-grey-arrival': NAV_BAR_STATES['order-support-arrival'],
  'pixel-truck-grey-tradein': NAV_BAR_STATES['order-support-tradein'],
  'pixel-truck-grey-help': NAV_BAR_STATES['order-support-help'],
  'college-campus': NAV_BAR_STATES['order-support-help'],
  'college-campus-grey': NAV_BAR_STATES['order-support-help'],
  'college-campus-grey-categories': collegeBar,
  'college-campus-grey-student': { ...collegeBar, supportStep: 0 },
  'college-campus-grey-audio': { ...collegeBar, supportStep: 1 },
  'college-campus-grey-help': collegeBar,
  'college-campus-grey-reset': NAV_BAR_STATES['ask-out'],
}

export function useBuyerBar(scene: string, thumbnail?: boolean, motionRate = defaultMotionRate) {
  const reduced = useReducedMotion()
  const still = thumbnail || !!reduced
  const [displayed, setDisplayed] = useState(scene)
  const introducing = !still && scene !== 'intent-store' &&
    bars[scene].recommendation?.id !== bars[displayed].recommendation?.id
  useEffect(() => {
    if (!introducing) {
      setDisplayed(scene)
      return
    }
    const timer = window.setTimeout(() => setDisplayed(scene), 220 / motionRate)
    return () => window.clearTimeout(timer)
  }, [scene, introducing, motionRate])

  const current = introducing ? displayed : scene
  return { bar: bars[current], still, current, introducing, motionRate }
}

export function BuyerSequence({ scene, thumbnail }: { scene: string, thumbnail?: boolean }) {
  const { bar, still, current, introducing, motionRate } = useBuyerBar(scene, thumbnail)
  return (
    <div className="buyer-sequence" data-intro={introducing}
      style={{ '--buyer-rate': motionRate, width: SEQUENCE_LENGTH, transform: `scale(calc(${SEQUENCE_SCALE} * var(--store-scale, 1)))` } as React.CSSProperties}>
      {scene.startsWith('pixel-truck') && <PixelTruck still={still} />}
      {scene.startsWith('college-campus') && <img className="college-campus" src={still ? stillCampus : campus} alt="First day on campus" aria-hidden={scene === 'college-campus-grey-reset'} />}
      <SmartNavBar logo={<img className="google-mark" src={googleGradient} alt="" />}
        categories={bar.categories} visibleItems={bar.visibleItems} itemPadding={bar.itemPadding}
        utilities={bar.utilities} divider animateDivider dividerSpacing={{ before: 8, after: 8 }}
        length={SEQUENCE_LENGTH} fixedType evenGaps animateLayout={!still}
        layoutTransition={{ duration: .46 / motionRate, ease: [.5, 0, 0, 1] }}
        storeLabels motionRate={motionRate} revealDefault={current !== 'intent-store' && !bar.recommendation}
        recommendation={bar.recommendation} supportStep={bar.supportStep} />
    </div>
  )
}
