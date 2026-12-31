import type { Presentation } from '../../engine/types'
import { DesignerStudy } from './DesignerStudy'
import { GoogleStoreSlide } from '../google-smart-nav/GoogleStoreSlide'

const partII: Presentation = {
  slug: 'part-ii',
  title: 'PART II',
  fullBleed: true,
  scenes: [
    { id: 'navigation', title: 'Smart navigation', group: 'designers', component: DesignerStudy },
    { id: 'designer', title: 'Designers', group: 'designers', component: DesignerStudy },
    { id: 'designers-out', title: 'Navigation alone', group: 'designers', component: DesignerStudy },
    { id: 'navigation-gemini', title: 'Navigation and Gemini', group: 'designers', component: DesignerStudy },
    { id: 'order-categories', title: 'Pixel accessories', group: 'designers', component: DesignerStudy },
    { id: 'order-support-arrival', title: 'Your Pixel arrives in 2 days', group: 'designers', component: DesignerStudy },
    { id: 'order-support-tradein', title: 'Verify your trade-in value', group: 'designers', component: DesignerStudy },
    { id: 'order-support-help', title: 'Need help with anything?', group: 'designers', component: DesignerStudy },
    { id: 'order-hold', title: 'Hold personalized navigation', group: 'designers', component: DesignerStudy },
    { id: 'navigation-merged', title: 'English navigation', group: 'designers', component: DesignerStudy },
    { id: 'reviewers', title: 'The review', group: 'designers', component: DesignerStudy },
    { id: 'review-questions', title: 'Watch or phone?', group: 'designers', component: DesignerStudy },
    { id: 'review-more', title: 'Flagship products under More?', group: 'designers', component: DesignerStudy },
    { id: 'review-focus', title: 'The reviewers', group: 'designers', component: DesignerStudy },
    { id: 'review-priorities', title: 'Product Managers', group: 'designers', component: DesignerStudy },
    { id: 'review-uxr', title: 'UX Researchers', group: 'designers', component: DesignerStudy },
    { id: 'review-marketing', title: 'Marketing', group: 'designers', component: DesignerStudy },
    { id: 'skill-builder', title: 'Skill Builder live session', group: 'designers', component: DesignerStudy },
    { id: 'skill-builder-out', title: 'Customer profile and context', group: 'designers', component: DesignerStudy },
    { id: 'review-return', title: 'Back to the reviewers', group: 'designers', component: DesignerStudy },
    { id: 'skill-pair', title: 'Skill Builder and case generator', group: 'designers', component: DesignerStudy },
    { id: 'skill-team', title: 'The whole team', group: 'designers', component: DesignerStudy },
    { id: 'ivy-ross', title: 'Ivy Ross', group: 'designers', component: DesignerStudy },
    { id: 'google-store', title: 'Google Store', component: GoogleStoreSlide },
  ],
}

export default partII
