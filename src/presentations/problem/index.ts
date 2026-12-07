import type { Presentation, SceneTransition } from '../../engine/types'
import { CircledKitTitleSlide, CircledNumberSlide, ComparisonSlide, CursorTrackingSlide, ImageSlide, KitTitlesTogetherSlide, NavigationQuoteSlide, PromptComparisonSlide, ScreenshotQuestionSlide, ThankYouSlide } from './Slides'
import { WorkstationSlide } from './WorkstationSlide'
import { CarouselSlide } from './CarouselSlide'
import { MagicWandFullTrailSlide, MagicWandTrailSlide } from './MagicWandTrailSlide'
import { DictationWaveformSlide, FigmaIconSlide } from './DictationWaveformSlide'

const numberSlideTransition: SceneTransition = {
  initial: { opacity: 1 },
  animate: { opacity: 1 },
  exit: { opacity: 0 },
  transition: { duration: 0 },
}

const problem: Presentation = {
  slug: 'problem',
  title: 'Shopify Demo Night - Dictation',
  scenes: [
    { id: 'blank', title: 'Speech and typing', group: 'comparison', component: ComparisonSlide },
    { id: 'comparison-flip', title: 'Typing and speech', group: 'comparison', component: ComparisonSlide },
    {
      id: 'comparison-return',
      title: 'Speech and typing again',
      group: 'comparison',
      component: ComparisonSlide,
      transition: {
        exit: {
          opacity: 0,
          filter: 'blur(14px)',
          transition: {
            duration: 0.22,
            ease: 'easeOut',
            opacity: { duration: 0.2, ease: 'easeOut' },
          },
        },
      },
    },
    {
      id: 'dictation-mask',
      title: 'Dictation mask',
      component: ImageSlide,
      transition: {
        initial: { opacity: 0, filter: 'blur(14px)', scale: 0.9 },
        animate: {
          opacity: 1,
          filter: 'blur(0px)',
          scale: 1,
          transition: { duration: 0.3, ease: [0.2, 0.8, 0, 1] },
          transitionEnd: { filter: 'none' },
        },
        exit: {
          opacity: 0,
          filter: 'blur(14px)',
          scale: 0.9,
          transition: { duration: 0.3, ease: [0.2, 0.8, 0, 1] },
        },
      },
    },
    {
      id: 'icons-only',
      title: 'Microphone and keyboard',
      group: 'prompt-demo',
      component: PromptComparisonSlide,
      transition: {
        initial: { opacity: 0, filter: 'blur(14px)' },
        animate: {
          opacity: 1,
          filter: 'blur(0px)',
          transition: { duration: 0.22, ease: 'easeOut' },
          transitionEnd: { filter: 'none' },
        },
      },
    },
    {
      id: 'prompt-demo',
      title: 'Speaking and typing the same feedback',
      group: 'prompt-demo',
      component: PromptComparisonSlide,
    },
    {
      id: 'speech-expansion',
      title: 'More spoken feedback',
      group: 'prompt-demo',
      component: PromptComparisonSlide,
    },
    {
      id: 'frustration',
      title: 'Frustration',
      group: 'prompt-demo',
      component: PromptComparisonSlide,
      transition: { exit: { opacity: 0, transition: { duration: 0 } } },
    },
    {
      id: 'circled-one',
      title: 'Circled one',
      component: CircledNumberSlide,
      transition: numberSlideTransition,
    },
    {
      id: 'workstation',
      title: 'Monitor and laptop',
      group: 'workstation',
      component: WorkstationSlide,
    },
    {
      id: 'workstation-capture',
      title: 'Screenshot selection',
      group: 'workstation',
      component: WorkstationSlide,
    },
    {
      id: 'workstation-reach',
      title: 'Reaching for the screenshot',
      group: 'workstation',
      component: WorkstationSlide,
    },
    {
      id: 'workstation-dismiss',
      title: 'Screenshot dismissed',
      group: 'workstation',
      component: WorkstationSlide,
    },
    {
      id: 'workstation-reaction',
      title: 'Cursor frustration',
      group: 'workstation',
      component: WorkstationSlide,
      transition: {
        exit: { opacity: 0, filter: 'blur(22px)', transition: { duration: 0.24, ease: [0.5, 0, 0, 1] } },
      },
    },
    {
      id: 'workstation-restored',
      title: 'Cursor poised at the screenshot',
      group: 'workstation-reset',
      component: WorkstationSlide,
      transition: {
        initial: { opacity: 0, filter: 'blur(22px)', scale: 1 },
        animate: {
          opacity: 1,
          filter: 'blur(0px)',
          scale: 1,
          transition: { delay: 0.24, duration: 0.34, ease: [0.5, 0, 0, 1] },
          transitionEnd: { filter: 'none' },
        },
      },
    },
    {
      id: 'workstation-grab',
      title: 'Carry the screenshot to chat',
      group: 'workstation-reset',
      component: WorkstationSlide,
    },
    {
      id: 'workstation-missed',
      title: 'Missed the drop',
      group: 'workstation-reset',
      component: WorkstationSlide,
    },
    {
      id: 'workstation-drop-reaction',
      title: 'Frustration beside the chat',
      group: 'workstation-reset',
      component: WorkstationSlide,
      transition: { exit: { opacity: 0, transition: { duration: 0 } } },
    },
    {
      id: 'circled-two',
      title: 'Circled two',
      component: CircledNumberSlide,
      transition: {
        ...numberSlideTransition,
        exit: { opacity: 0, filter: 'blur(18px)', transition: { duration: 0.26, ease: [0.5, 0, 0, 1] } },
      },
    },
    {
      id: 'carousel-examples',
      title: 'Three carousel mockups',
      group: 'carousel',
      component: CarouselSlide,
      transition: {
        initial: { opacity: 0, filter: 'blur(18px)' },
        animate: {
          opacity: 1,
          filter: 'blur(0px)',
          transitionEnd: { filter: 'none' },
        },
        transition: { duration: 0.38, ease: [0.5, 0, 0, 1] },
      },
    },
    {
      id: 'carousel-prompts',
      title: 'Three carousel prompts',
      group: 'carousel',
      component: CarouselSlide,
    },
    {
      id: 'carousel-rerouted',
      title: 'Rerouted carousel prompts',
      group: 'carousel',
      component: CarouselSlide,
    },
    {
      id: 'carousel-reaction',
      title: 'Carousel frustration',
      group: 'carousel',
      component: CarouselSlide,
    },
    {
      id: 'carousel-prompt-focus',
      title: 'Focus on the prompts',
      group: 'carousel',
      component: CarouselSlide,
    },
    {
      id: 'carousel-specific-one',
      title: 'Clarify carousel one',
      group: 'carousel',
      component: CarouselSlide,
    },
    {
      id: 'carousel-specific-two',
      title: 'Clarify carousel two',
      group: 'carousel',
      component: CarouselSlide,
    },
    {
      id: 'carousel-specific-three',
      title: 'Clarify carousel three',
      group: 'carousel',
      component: CarouselSlide,
      transition: { exit: { opacity: 0, transition: { duration: 0 } } },
    },
    {
      id: 'circled-three',
      title: 'Circled three',
      component: CircledNumberSlide,
      transition: numberSlideTransition,
    },
    {
      id: 'dictation-waveform',
      title: 'Dictation waveform',
      group: 'dictation-waveform',
      component: DictationWaveformSlide,
    },
    {
      id: 'dictation-waveform-figma',
      title: 'We have a Figma component for this',
      group: 'dictation-waveform',
      component: DictationWaveformSlide,
    },
    {
      id: 'dictation-waveform-stop',
      title: 'Stop dictation',
      group: 'dictation-waveform',
      component: DictationWaveformSlide,
    },
    {
      id: 'dictation-transcript',
      title: 'Dictation becomes a draft',
      group: 'dictation-waveform',
      component: DictationWaveformSlide,
      transition: {
        exit: { opacity: 0, filter: 'blur(22px)', transition: { duration: 0.27, ease: [0.5, 0, 0, 1] } },
      },
    },
    {
      id: 'dictation-figma-icon',
      title: 'Figma',
      component: FigmaIconSlide,
      transition: {
        ...numberSlideTransition,
        exit: { opacity: 0, filter: 'blur(21px)', scale: 0.92, transition: { duration: 0.27, ease: [0.5, 0, 0, 1] } },
      },
    },
    {
      id: 'dictation-transcript-restored',
      title: 'Back to the transcript',
      group: 'dictation-draft',
      component: DictationWaveformSlide,
      transition: {
        initial: { opacity: 0, filter: 'blur(22px)' },
        animate: { opacity: 1, filter: 'blur(0px)', transitionEnd: { filter: 'none' } },
        transition: { duration: 0.27, ease: [0.5, 0, 0, 1] },
      },
    },
    {
      id: 'dictation-transcript-scroll',
      title: 'Scroll to the bottom',
      group: 'dictation-draft',
      component: DictationWaveformSlide,
    },
    {
      id: 'dictation-transcript-paste',
      title: 'Paste the Figma link',
      group: 'dictation-draft',
      component: DictationWaveformSlide,
    },
    {
      id: 'dictation-transcript-send',
      title: 'Send the transcript',
      group: 'dictation-draft',
      component: DictationWaveformSlide,
      transition: {
        exit: { opacity: 0, filter: 'blur(22px)', transition: { duration: 0.28, ease: [0.5, 0, 0, 1] } },
      },
    },
    {
      id: 'dictation-waveform-return',
      title: 'Back to the waveform',
      group: 'waveform-capture',
      component: DictationWaveformSlide,
      transition: {
        initial: { opacity: 0, filter: 'blur(14px)' },
        animate: {
          opacity: 1,
          filter: 'blur(0px)',
          transition: { delay: 0.14, duration: 0.4, ease: [0.5, 0, 0, 1] },
          transitionEnd: { filter: 'none' },
        },
      },
    },
    {
      id: 'dictation-waveform-captures',
      title: 'Screenshots, doodles, and links on the waveform',
      group: 'waveform-capture',
      component: DictationWaveformSlide,
    },
    {
      id: 'dictation-waveform-settle',
      title: 'Let the waveform come to rest',
      group: 'waveform-capture',
      component: DictationWaveformSlide,
    },
    {
      id: 'dictation-waveform-overview',
      title: 'Prompts and attachments',
      group: 'waveform-capture',
      steps: 2,
      component: DictationWaveformSlide,
      transition: { exit: { opacity: 0, transition: { duration: 0 } } },
    },
    {
      id: 'circled-dictation-title',
      title: 'Smart Dictation Kit',
      component: CircledKitTitleSlide,
      transition: numberSlideTransition,
    },
    {
      id: 'navigation-pill-quote',
      title: 'Navigation pill prompt',
      group: 'navigation-pill-prompt',
      component: NavigationQuoteSlide,
    },
    {
      id: 'navigation-pill-this',
      title: 'Refer to the pill as this',
      group: 'navigation-pill-prompt',
      component: NavigationQuoteSlide,
    },
    {
      id: 'navigation-pill-here-to-there',
      title: 'From here to there',
      group: 'navigation-pill-prompt',
      component: NavigationQuoteSlide,
    },
    {
      id: 'navigation-pill-doodle',
      title: 'Draw the navigation movement',
      group: 'navigation-pill-prompt',
      component: NavigationQuoteSlide,
      transition: { exit: { opacity: 0, filter: 'blur(16px)', transition: { duration: 0.24, ease: [0.5, 0, 0, 1] } } },
    },
    {
      id: 'screenshot-question',
      title: 'Do we have to take screenshots?',
      component: ScreenshotQuestionSlide,
      transition: {
        initial: { opacity: 0, filter: 'blur(14px)' },
        animate: { opacity: 1, filter: 'blur(0px)', transitionEnd: { filter: 'none' } },
        exit: { opacity: 0, filter: 'blur(20px)', transition: { duration: 0.3, ease: [0.5, 0, 0, 1] } },
        transition: { delay: 0.09, duration: 0.32, ease: [0.5, 0, 0, 1] },
      },
    },
    {
      id: 'after-screenshot-question',
      title: 'Blank',
      component: () => null,
      transition: numberSlideTransition,
    },
    {
      id: 'magic-wand-trail',
      title: 'Magic Wand cursor trail',
      component: MagicWandTrailSlide,
      transition: numberSlideTransition,
    },
    {
      id: 'magic-wand-full-trail',
      title: 'Full recorded trail',
      group: 'magic-wand-recorded-trail',
      component: MagicWandFullTrailSlide,
      transition: {
        ...numberSlideTransition,
        initial: { opacity: 0 },
        transition: { duration: 0.32, ease: [0.5, 0, 0, 1] },
      },
    },
    {
      id: 'magic-wand-time-profile',
      title: 'Recorded trail over time',
      group: 'magic-wand-recorded-trail',
      component: MagicWandFullTrailSlide,
      transition: numberSlideTransition,
    },
    {
      id: 'magic-wand-time-coordinates',
      title: 'Trail coordinates and timestamps',
      group: 'magic-wand-recorded-trail',
      component: MagicWandFullTrailSlide,
      transition: numberSlideTransition,
    },
    {
      id: 'magic-wand-coordinate-focus',
      title: 'Close-up of a trail coordinate',
      group: 'magic-wand-recorded-trail',
      component: MagicWandFullTrailSlide,
      transition: numberSlideTransition,
    },
    {
      id: 'magic-wand-coordinate-audio',
      title: 'Match the coordinate to audio',
      group: 'magic-wand-recorded-trail',
      component: MagicWandFullTrailSlide,
      transition: numberSlideTransition,
    },
    {
      id: 'magic-wand-coordinate-component',
      title: 'Connect the waveform to a component',
      group: 'magic-wand-recorded-trail',
      component: MagicWandFullTrailSlide,
      transition: {
        ...numberSlideTransition,
        exit: { opacity: 0, filter: 'blur(20px)', transition: { duration: 0.32, ease: [0.5, 0, 0, 1] } },
      },
    },
    {
      id: 'location-tracking-question',
      title: 'Cursor tracking + laser doodle?',
      component: CursorTrackingSlide,
      transition: {
        ...numberSlideTransition,
        initial: { opacity: 0, filter: 'blur(12px)' },
        animate: { opacity: 1, filter: 'blur(0px)', transitionEnd: { filter: 'none' } },
        exit: { opacity: 0, transition: { duration: 0, delay: 0 } },
        transition: { delay: 0.12, duration: 0.32, ease: [0.5, 0, 0, 1] },
      },
    },
    {
      id: 'circled-wand-title',
      title: 'Magic Wand Kit',
      component: CircledKitTitleSlide,
      transition: {
        ...numberSlideTransition,
        exit: { opacity: 0, transition: { duration: 0.26, ease: [0.5, 0, 0, 1] } },
      },
    },
    {
      id: 'both-kits',
      title: 'Smart Dictation Kit and Magic Wand Kit',
      component: KitTitlesTogetherSlide,
      transition: {
        ...numberSlideTransition,
        initial: { opacity: 0 },
        animate: { opacity: 1, transition: { delay: 0.12, duration: 0.36, ease: [0.5, 0, 0, 1] } },
      },
    },
    {
      id: 'thank-you',
      title: 'Thank you',
      component: ThankYouSlide,
      transition: numberSlideTransition,
    },
  ],
}

export default problem
