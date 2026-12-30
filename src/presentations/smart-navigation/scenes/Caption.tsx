import { AnimatePresence, motion } from 'motion/react'

// Text set above the bar, in the bar's own px (the same scaled box as the bar), centred on it.
// A headline asks the question; quotes then give each user's context, line by line.

export type CaptionId = 'headline' | QuoteId
type QuoteId = keyof typeof QUOTES

const GAP_ABOVE_BAR = 60 // bar px between the text and the top of the bar
const INK = '#3c4043'
// Dimmed: still readable against the page, but no longer competing with the bar.
const INK_DIMMED = '#c8cbcf'
const DIM = 'color 0.6s cubic-bezier(.22, 1, .36, 1)'
const GEMINI_TEXT = 'linear-gradient(90deg, #4285f4 0%, #75a4f8 100%)' // the same Gemini blues as the Ask bubble

const TYPE = {
  fontFamily: "'Google Sans Tunable', 'Google Sans', Arial, sans-serif",
  fontSize: 28,
  lineHeight: '38px',
  fontWeight: 500,
  letterSpacing: -0.2,
  color: INK,
  fontOpticalSizing: 'none',
  fontVariationSettings: "'GRAD' 0, 'opsz' 17",
} as const

const EASE = [0.22, 1, 0.36, 1] as const
// Text blurs in while rising into place, and blurs out while carrying on upward.
const RISE = 12
const IN = { duration: 0.4, ease: EASE }
const LINE_STAGGER = 0.12 // between quote lines
const QUOTE_DELAY = 0.2 // lets the headline start leaving first

const hidden = { opacity: 0, y: RISE, filter: 'blur(8px)' }
const shown = { opacity: 1, y: 0, filter: 'blur(0px)', transitionEnd: { filter: 'none' } }
const gone = { opacity: 0, y: -RISE, filter: 'blur(8px)', transition: IN }

// One quote per user, broken into the lines that blur in one after another.
const QUOTES = {
  college: [
    '“The user just got into college. Their purchase',
    'history shows a Pixel bought three years ago —',
    'and it’s still the same phone.”',
  ],
  order: [
    '“The user ordered a Pixel 10 Pro two weeks ago —',
    'and now they’re back on the Google Store.”',
  ],
  'new-user': [
    '“A brand-new user —',
    'we don’t know anything about them yet.”',
  ],
}

// Each caption sits on the same baseline area: anchored to the bottom, so a taller one grows upward
// and a leaving one stays exactly where it was.
const LAYER = { position: 'absolute', left: 0, right: 0, bottom: 0 } as const

function Headline({ still }: { still: boolean }) {
  return (
    <motion.div style={{ ...LAYER, ...TYPE }} initial={still ? false : hidden} animate={shown} exit={gone} transition={IN}>
      <span style={{ background: GEMINI_TEXT, WebkitBackgroundClip: 'text', backgroundClip: 'text', color: 'transparent' }}>
        Intent-driven
      </span>{' '}
      shopping experience?
    </motion.div>
  )
}

// A quote leaves the way the headline does: blurring out as it carries on upward.
function Quote({ lines, still, dimmed }: { lines: string[]; still: boolean; dimmed: boolean }) {
  return (
    <motion.div style={LAYER} exit={gone}>
      {lines.map((line, i) => (
        <motion.div
          key={i}
          style={{ ...TYPE, color: dimmed ? INK_DIMMED : INK, transition: DIM }}
          initial={still ? false : hidden}
          animate={shown}
          transition={{ ...IN, delay: QUOTE_DELAY + i * LINE_STAGGER }}
        >
          {line}
        </motion.div>
      ))}
    </motion.div>
  )
}

/** Place inside the bar's scaled box (positioned, as wide as the bar). `dimmed` fades the quote back. */
export function Caption({ id, dimmed = false, still = false }: { id?: CaptionId; dimmed?: boolean; still?: boolean }) {
  return (
    <div
      style={{
        position: 'absolute',
        left: 0,
        right: 0,
        bottom: `calc(100% + ${GAP_ABOVE_BAR}px)`,
        textAlign: 'center',
        pointerEvents: 'none',
      }}
    >
      <AnimatePresence initial={false}>
        {id === 'headline' && <Headline key="headline" still={still} />}
        {id && id !== 'headline' && <Quote key={id} lines={QUOTES[id]} still={still} dimmed={dimmed} />}
      </AnimatePresence>
    </div>
  )
}
