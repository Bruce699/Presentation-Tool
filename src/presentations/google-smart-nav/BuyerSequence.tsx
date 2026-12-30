import { useEffect, useState } from 'react'
import { useReducedMotion } from 'motion/react'
import { SmartNavBar } from '../smart-navigation/nav-bar/SmartNavBar.jsx'
import { NAV_BAR_STATES } from '../smart-navigation/scenes/NavBarSequence'
import { SEQUENCE_LENGTH, SEQUENCE_SCALE } from '../smart-navigation/scenes/layout'
import googleGradient from './google-gradient.svg'

// The docked bar already matches Smart Navigation 22 and 23.
export const buyerScenes = [
  { id: 'order-categories', title: 'Buyer categories' },
  { id: 'order-help', title: 'Support prompt' },
  { id: 'delivery-categories', title: 'Phones, Tablets and Earbuds' },
  { id: 'order-support-arrival', title: 'Order arrival' },
  { id: 'order-reset', title: 'Default navigation' },
]

const motionRate = 1.4
const delivery = NAV_BAR_STATES['order-support-arrival']
const featured = ['phones', 'tablets', 'earbuds']
const deliveryBar = {
  ...delivery,
  visibleItems: featured.length,
  recommendation: {
    ...delivery.recommendation!,
    id: 'delivery',
    order: [...featured, ...delivery.categories.filter(id => !featured.includes(id))],
  },
}
const bars: typeof NAV_BAR_STATES = {
  'intent-store': NAV_BAR_STATES['ask-out'],
  'order-categories': { ...NAV_BAR_STATES['order-categories'], supportStep: undefined },
  'order-help': NAV_BAR_STATES['order-categories'],
  'delivery-categories': { ...deliveryBar, supportStep: 2 },
  'order-support-arrival': deliveryBar,
  'order-reset': NAV_BAR_STATES['ask-out'],
}

export function BuyerSequence({ scene, thumbnail }: { scene: string, thumbnail?: boolean }) {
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
  }, [scene, introducing])

  const current = introducing ? displayed : scene
  const bar = bars[current]
  return (
    <div className="buyer-sequence" data-intro={introducing}
      style={{ '--buyer-rate': motionRate, width: SEQUENCE_LENGTH, transform: `scale(${SEQUENCE_SCALE})` } as React.CSSProperties}>
      <SmartNavBar logo={<img className="google-mark" src={googleGradient} alt="" />}
        categories={bar.categories} visibleItems={bar.visibleItems} itemPadding={bar.itemPadding}
        utilities={bar.utilities} divider animateDivider dividerSpacing={{ before: 8, after: 8 }}
        length={SEQUENCE_LENGTH} fixedType evenGaps animateLayout={!still}
        layoutTransition={{ duration: .46 / motionRate, ease: [.5, 0, 0, 1] }}
        motionRate={motionRate} revealDefault={current === 'order-reset'}
        recommendation={bar.recommendation} supportStep={bar.supportStep} />
    </div>
  )
}
