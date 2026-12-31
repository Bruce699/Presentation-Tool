import type { Presentation } from '../../engine/types'
import { GoogleStoreSlide } from './GoogleStoreSlide'
import { buyerScenes } from './BuyerSequence'
import { HeadingSlide, headingScenes, PhotoSlide } from './PhotoSlide'

const smartNav: Presentation = {
  slug: 'google-smart-nav',
  title: 'Google - Smart Nav',
  fullBleed: true,
  scenes: [
    { id: 'google-store', title: 'Google Store', component: GoogleStoreSlide },
    {
      id: 'google-sf',
      group: 'sf-photo',
      title: 'Google San Francisco',
      component: PhotoSlide,
      transition: {
        // Keep the blur fringes outside the viewport in both directions.
        initial: { opacity: 0, scale: 1.16, filter: 'blur(24px)' },
        exit: { opacity: 0, scale: 1.08, filter: 'blur(12px)' },
        transition: { duration: 0.8, ease: [0.22, 1, 0.36, 1] },
      },
    },
    { id: 'show-up', group: 'sf-photo', title: 'Design the future of an intent-driven Google Store.', component: PhotoSlide },
    { id: 'store-tour', group: 'sf-photo', title: 'Google Store homepage', component: PhotoSlide },
    { id: 'profiles', group: 'sf-photo', title: 'Bruce Cao and Chris Vilchez', component: PhotoSlide },
    { id: 'profiles-network', group: 'sf-photo', title: 'Google AI network', component: PhotoSlide },
    { id: 'profiles-teams', group: 'sf-photo', title: 'Project teams', component: PhotoSlide },
    { id: 'intent-reprise', group: 'sf-photo', title: 'Design the future of an intent-driven Google Store.', component: PhotoSlide },
    { id: 'intent-columns', group: 'sf-photo', title: 'Twelve columns', component: PhotoSlide },
    { id: 'intent-timeline', group: 'sf-photo', title: '12-week project timeline', component: PhotoSlide },
    { id: 'intent-navigation', group: 'sf-photo', title: 'Navigation', component: PhotoSlide },
    { id: 'intent-zoom', group: 'sf-photo', title: 'Navigation close-up', component: PhotoSlide },
    { id: 'intent-pill', group: 'sf-photo', title: 'Smart navigation', component: PhotoSlide },
    { id: 'intent-store', group: 'sf-photo', title: 'Smart navigation on Google Store', component: PhotoSlide },
    ...buyerScenes.map(scene => ({ ...scene, group: 'sf-photo', component: PhotoSlide })),
    ...headingScenes.map(scene => ({ ...scene, group: 'sf-photo', component: HeadingSlide })),
  ],
}

export default smartNav
