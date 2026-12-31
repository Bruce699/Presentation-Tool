import { useId, type CSSProperties } from 'react'
import './gemini-field.css'

// The small sparkle sits in an open corner of each 24-unit icon.
const symbols = [
  ['M4 13v6h12l5-7-5-7h-3', 6, 6],
  ['M12 3a9 9 0 1 0 9 10M12 3C6 9 8 17 12 21Q16 18 16 13M4 9h8M4 15h16', 18, 6],
  ['M20 6v6a7 7 0 1 1-7-6ZM6 20l8-8', 5, 5],
  ['M14 5a6 6 0 0 0-7 10h7a6 6 0 0 0 2-6M8 18h5M10 21h1', 19, 5],
  ['M11 3 3 9v12h16v-7', 18, 7],
  ['M12 4H5v16M3 20h9v-7M18 13v7h2M9 11v1', 18, 6],
  ['M12 4H3v16h18v-8M7 9v3h2V9ZM7 16h10M13 12h2', 18, 6],
  ['M4 20v-4L16 4q1-1 2 0l2 2q1 1 0 2L8 20ZM15 6l3 3', 6, 6],
  ['M11 5H3v15h18v-8M7 14l3-3 4 4 3-4', 18, 6],
  ['M13 8a3.5 3.5 0 1 1-7 0 3.5 3.5 0 0 1 7 0ZM12 15Q6 14 3 18v2h8', 18, 16],
  ['M12 4H6v14h14v-6M3 9l-1 1 2 12 12-1M13 10a2 2 0 1 1-4 0 2 2 0 1 1 4 0ZM8 17q3-5 9 0', 18, 6],
  ['M12 4H3v16h17v-8M7 16l2-3 2 2 3-4 3 5Z', 18, 6],
  ['M9 10h4l6-4v13l-6-4H7v-5ZM11 16v5M22 11v3', 5, 5],
  ['M11 4a6 6 0 1 0 4 9M14 14l7 7', 18, 6],
  ['M3 5l18 8-18 8ZM3 13h9', 18, 4],
  ['M14 11a5.5 5.5 0 1 1-11 0 5.5 5.5 0 1 1 11 0ZM18 12h2v9H10v-1', 19, 5],
  ['M12 2l8 3v6q0 7-8 11-8-4-8-11V5Z', 12, 11],
  ['M10 3A9 9 0 1 0 21 14Q11 14 10 3Z', 18, 6],
  ['M11 13V6a2.5 2.5 0 0 0-5 0v7a4.5 4.5 0 1 0 5 0ZM7 17h3', 18, 6],
  ['M8 3h5M11 21a8 8 0 1 1 8-9M11 9v4M17 7l2-2', 17, 17],
  ['M10 4C8 7 3 11 3 15a7 7 0 1 0 14 0c0-4-5-8-7-11Z', 19, 6],
  ['M12 4H9L7 7H3v13h18v-9M15 13a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0Z', 18, 6],
  ['M3 3l18 18M14 5h5v5M5 14v5h5', 11, 12],
  ['M11 5H3v13h5v4l5-4h7v-6M7 11h5', 18, 6],
] as const

// Each symbol occurs twice, with its counterpart on the opposite side.
const cells = Array.from({ length: 50 }, (_, i) => {
  const x = i % 10 - 4.5
  const y = Math.floor(i / 10) - 2
  const distance = Math.hypot(Math.abs(x) - .5, y)
  const ring = Math.round(distance)
  // The pulse travels quickly near the portraits, then slows at the perimeter.
  const radius = (distance - 1) / (Math.hypot(4, 2) - 1)
  const pulseDelay = 820 * radius * (.56 + .44 * radius)
  return { x, y, ring, pulseDelay, symbol: (i < 24 ? i : i - 26 + 11) % symbols.length }
}).filter(cell => cell.ring > 0)

export function GeminiField() {
  const id = useId()
  return (
    <div className="gemini-field" aria-hidden="true">
      <svg width="0" height="0" style={{ position: 'absolute' }}>
        <defs>
          <linearGradient id={id} x1="0" y1="1" x2="1" y2="0">
            <stop stopColor="#168afe" />
            <stop offset=".48" stopColor="#547df8" />
            <stop offset="1" stopColor="#ba8be8" />
          </linearGradient>
          {symbols.map(([d, x, y], i) => (
            <g key={i} id={id + '-glyph-' + i}>
              <path d={d} strokeWidth="2.1" strokeLinejoin="round" strokeLinecap="square" fill="none" />
              <path transform={`translate(${x} ${y})`} stroke="none"
                d="M0-5Q.8-.8 5 0Q.8.8 0 5Q-.8.8-5 0Q-.8-.8 0-5" />
            </g>
          ))}
        </defs>
      </svg>
      {cells.map(({ x, y, ring, pulseDelay, symbol }) => {
        const href = '#' + id + '-glyph-' + symbol
        // Anchor the inner columns to the portraits and distribute the rest to the margins.
        const fraction = (Math.abs(x) - .5) / 4
        // Visible ink from center, including stroke caps and the right-hand sparkles.
        const inkExtent = x < 0 ? 20.1 : (Math.abs(y) === 1 ? 24 : 22)
        const style = {
          [x < 0 ? 'right' : 'left']: `calc(${50 + 45 * fraction}% + (var(--portrait-edge) - ${inkExtent}px) * ${1 - fraction})`,
          top: (50 + y * 20) + '%',
          '--dx': x * 46 + 'px', '--dy': y * 50 + 'px',
          '--arrival': (ring - 1) * 115 + 'ms',
          '--glint': pulseDelay + 'ms',
        } as CSSProperties
        return (
          <svg key={x + ',' + y} style={style} viewBox="0 0 24 24">
            <use href={href} fill="#92969e" stroke="#92969e" />
            <use href={href} fill={`url(#${id})`} stroke={`url(#${id})`} className="gemini-glint" />
          </svg>
        )
      })}
    </div>
  )
}
