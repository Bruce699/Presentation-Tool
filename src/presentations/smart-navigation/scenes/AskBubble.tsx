import { motion } from 'motion/react'
import { AiSearchIcon } from '../nav-bar/AiSearchIcon.jsx'

// The "Ask" bubble that sits to the right of the bar, plus the red line that strikes it out.
// Sizes are in the bar's own px (the same scaled box as the bar), measured from the reference:
// the bubble is as tall as the bar, ~1.6 bar heights wide and ~9px away from it.

// Content starts `inset` from the left, a little inside the left end's curve rather than centred,
// which balances the sparkle reaching out to the icon's right.
export const ASK = { width: 96, gap: 9, inset: 15 }
const BAR_HEIGHT = 60
const BAR_SHADOW = '0 2px 23px 0 rgba(32, 33, 36, 0.04)' // the bar's own shadow
const TEXT = '#191c1d'
const GEMINI_BLUE = '#4285f4'
const GEMINI_FILL = 'linear-gradient(120deg, #4285f4 0%, #75a4f8 100%)' // the prototype's Gemini blues
const REJECT_RED = '#ea4335'

const EASE = [0.22, 1, 0.36, 1] as const
// The bubble grows over the same time and curve as the bar shrinks (--ask-duration / --ask-ease in nav-bar.css).
export const ASK_MOVE = { duration: 0.8, ease: EASE }
const CONTENT_IN = { duration: 0.5, delay: 0.25, ease: EASE }
const RESTYLE = { duration: 0.6, ease: EASE }
const RESTYLE_CSS = '0.6s cubic-bezier(.22, 1, .36, 1)'
// The gray-out takes as long as the strike-through.
const REJECT_FADE = `filter ${RESTYLE_CSS}, opacity ${RESTYLE_CSS}`

/**
 * Grows in from its right edge; its icon and label blur in just after. `gemini` fills it with Gemini blue
 * and turns the content white and the label bold; `rejected` grays it out (pair it with RejectLine).
 * Place inside an AnimatePresence so it can shrink away.
 */
export function AskBubble({ gemini, rejected = false, still = false }: { gemini: boolean; rejected?: boolean; still?: boolean }) {
  return (
    <motion.div
      style={{
        position: 'absolute',
        right: 0,
        top: 0,
        width: ASK.width,
        height: BAR_HEIGHT,
        borderRadius: BAR_HEIGHT,
        background: '#fff',
        boxShadow: BAR_SHADOW,
        overflow: 'hidden',
        transformOrigin: '100% 50%',
        filter: rejected ? 'grayscale(1)' : 'none',
        opacity: rejected ? 0.45 : 1,
        transition: REJECT_FADE,
      }}
      initial={still ? false : { scale: 0 }}
      animate={{ scale: 1 }}
      exit={{ scale: 0 }}
      transition={ASK_MOVE}
    >
      <motion.div
        style={{ position: 'absolute', inset: 0, background: GEMINI_FILL }}
        initial={false}
        animate={{ opacity: gemini ? 1 : 0 }}
        transition={RESTYLE}
      />
      <motion.div
        style={{
          position: 'relative',
          height: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'flex-start',
          paddingLeft: ASK.inset,
          gap: 8,
          color: gemini ? '#fff' : TEXT,
          transition: `color ${RESTYLE_CSS}`,
        }}
        initial={still ? false : { opacity: 0, filter: 'blur(6px)' }}
        animate={{ opacity: 1, filter: 'blur(0px)', transitionEnd: { filter: 'none' } }}
        exit={{ opacity: 0, filter: 'blur(6px)', transition: { duration: 0.25 } }}
        transition={CONTENT_IN}
      >
        <span style={{ color: gemini ? '#fff' : GEMINI_BLUE, transition: `color ${RESTYLE_CSS}`, display: 'flex' }}>
          <AiSearchIcon />
        </span>
        <span
          style={{
            fontFamily: "'Google Sans Tunable', 'Google Sans', Arial, sans-serif",
            fontSize: 15,
            lineHeight: '24px',
            letterSpacing: 0.2,
            fontOpticalSizing: 'none',
            fontVariationSettings: "'GRAD' 0, 'opsz' 17",
            fontWeight: gemini ? 600 : 450,
            transition: `font-weight ${RESTYLE_CSS}`,
            whiteSpace: 'nowrap',
          }}
        >
          Ask
        </span>
      </motion.div>
    </motion.div>
  )
}

/** A red strike-through drawn left to right from `left` across `width` (bar px), at the bar's middle. */
export function RejectLine({ left, width, still = false }: { left: number; width: number; still?: boolean }) {
  const overhang = 8
  const thickness = 2.5
  return (
    <motion.div
      style={{
        position: 'absolute',
        left: left - overhang,
        top: BAR_HEIGHT / 2 - thickness / 2,
        width: width + overhang * 2,
        height: thickness,
        borderRadius: thickness,
        background: REJECT_RED,
        transformOrigin: '0 50%',
        pointerEvents: 'none',
      }}
      initial={still ? false : { scaleX: 0 }}
      animate={{ scaleX: 1 }}
      exit={{ opacity: 0, transition: { duration: 0.3 } }}
      transition={RESTYLE}
    />
  )
}

