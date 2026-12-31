import { getSvgPath } from 'figma-squircle'

const size = 128
const outline = getSvgPath({ width: size, height: size, cornerRadius: 24, cornerSmoothing: .6 })
export const profileStyle = { width: size, height: size, clipPath: `path('${outline}')` }
