import type { Presentation } from '../../engine/types'
import Blank from './scenes/Blank'
import NavBarSequence from './scenes/NavBarSequence'
import SmartBar from './scenes/SmartBar'

const smartNavigation: Presentation = {
  slug: 'smart-navigation',
  title: 'Smart Navigation',
  scenes: [
    { id: 'store-website', title: 'Google Store website', group: 'nav-bar', component: NavBarSequence },
    { id: 'website-focus', title: 'Bar centred on the page', group: 'nav-bar', component: NavBarSequence },
    { id: 'store-bar', title: 'Google Store bar', group: 'nav-bar', component: NavBarSequence },
    { id: 'more-absorbs', title: 'More absorbs categories', group: 'nav-bar', component: NavBarSequence },
    { id: 'more-opens', title: 'More dropdown opens', group: 'nav-bar', component: NavBarSequence },
    { id: 'laptops-added', title: 'Laptops added', group: 'nav-bar', component: NavBarSequence },
    { id: 'glasses-added', title: 'Smart Glasses added', group: 'nav-bar', component: NavBarSequence },
    { id: 'menu-closes', title: 'More dropdown closes', group: 'nav-bar', component: NavBarSequence },
    { id: 'zoom-right-end', title: 'Camera zooms to the right end', group: 'nav-bar', component: NavBarSequence },
    { id: 'stores-removed', title: 'Stores removed', group: 'nav-bar', component: NavBarSequence },
    { id: 'cart-removed', title: 'Cart removed', group: 'nav-bar', component: NavBarSequence },
    { id: 'zoom-out', title: 'Camera zooms out', group: 'nav-bar', component: NavBarSequence },
    { id: 'bar-guides', title: 'Guide lines', group: 'nav-bar', component: NavBarSequence },
    { id: 'gaps-14', title: 'Gaps widen to 14', group: 'nav-bar', component: NavBarSequence },
    { id: 'recovered', title: 'Back to normal', group: 'nav-bar', component: NavBarSequence },
    { id: 'zoom-more-support', title: 'Zoom to More and Support', group: 'nav-bar', component: NavBarSequence },
    { id: 'divider-in', title: 'Divider draws in', group: 'nav-bar', component: NavBarSequence },
    { id: 'final-zoom-out', title: 'Zoom out to the final bar', group: 'nav-bar', component: NavBarSequence },
    { id: 'ask-in', title: 'Ask bubble grows in', group: 'nav-bar', component: NavBarSequence },
    { id: 'ask-gemini', title: 'Ask goes Gemini blue', group: 'nav-bar', component: NavBarSequence },
    { id: 'ask-rejected', title: 'Ask struck out', group: 'nav-bar', component: NavBarSequence },
    { id: 'ask-out', title: 'Ask bubble shrinks away', group: 'nav-bar', component: NavBarSequence },
    { id: 'headline', title: 'Intent-driven shopping?', group: 'nav-bar', component: NavBarSequence },
    { id: 'user-context', title: 'The user’s context', group: 'nav-bar', component: NavBarSequence },
    { id: 'context-dimmed', title: 'Context fades back', group: 'nav-bar', component: NavBarSequence },
    { id: 'college-categories', title: 'Relevant categories', group: 'nav-bar', component: NavBarSequence },
    { id: 'support-student', title: 'Support: student discounts', group: 'nav-bar', component: NavBarSequence },
    { id: 'support-audio', title: 'Support: spatial audio', group: 'nav-bar', component: NavBarSequence },
    { id: 'support-help', title: 'Support: need help?', group: 'nav-bar', component: NavBarSequence },
    { id: 'order-context', title: 'Recent Pixel buyer', group: 'nav-bar', component: NavBarSequence },
    { id: 'order-dimmed', title: 'Buyer context fades back', group: 'nav-bar', component: NavBarSequence },
    { id: 'order-categories', title: 'Buyer categories', group: 'nav-bar', component: NavBarSequence },
    { id: 'order-support-arrival', title: 'Support: order arriving', group: 'nav-bar', component: NavBarSequence },
    { id: 'order-support-tradein', title: 'Support: trade-in value', group: 'nav-bar', component: NavBarSequence },
    { id: 'order-support-help', title: 'Support: need help? (buyer)', group: 'nav-bar', component: NavBarSequence },
    { id: 'new-user-context', title: 'New user', group: 'nav-bar', component: NavBarSequence },
    { id: 'new-user-dimmed', title: 'New user context fades back', group: 'nav-bar', component: NavBarSequence },
    { id: 'smart-bar', title: 'Smart navigation bar', component: SmartBar },
    { id: 'blank', title: 'Blank', component: Blank },
  ],
}

export default smartNavigation
