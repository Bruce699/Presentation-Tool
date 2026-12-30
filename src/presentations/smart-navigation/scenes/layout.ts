import { STAGE_W } from '../../../engine/Stage'

const BAR_LENGTH = 1280 // the nav bar's designed length

/** Scales the nav bar to fill 80% of the slide width. */
export const BAR_SCALE = (STAGE_W * 0.8) / BAR_LENGTH

/** The nav-bar sequence draws the bar 8% larger while keeping it 80% of the slide wide. */
export const SEQUENCE_SCALE = BAR_SCALE * 1.08
/** Bar length (in the bar's own px) that comes out at 80% of the slide at SEQUENCE_SCALE. */
export const SEQUENCE_LENGTH = (STAGE_W * 0.8) / SEQUENCE_SCALE
