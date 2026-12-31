import { useId } from 'react'

// Pen paths follow the Caveat outlines at a 100-unit font size.
const signatures = {
  ivy: {
    label: 'Ivy Ross', width: 304, positions: '0 40.3 73.4 107.5 131.7 185.6 221.2 255.6',
    strokes: [
      [0, 95, 'M22 23 Q43 17 58 20'],
      [95, 135, 'M40 20 Q30 54 21 81'],
      [230, 85, 'M7 80 Q22 77 41 78'],
      [320, 130, 'M55 46 L60 72 Q68 66 80 48'],
      [455, 95, 'M90 44 Q89 68 96 74'],
      [550, 180, 'M111 44 Q99 78 85 93 Q79 100 69 95'],
      [760, 150, 'M168 20 Q151 57 143 84'],
      [910, 240, 'M164 20 C202 8 206 43 155 53 Q171 74 186 85'],
      [1150, 165, 'M216 47 C205 47 188 82 207 75 C221 69 230 42 214 47'],
      [1315, 170, 'M256 52 Q270 29 242 49 Q232 59 244 67 Q261 80 234 77'],
      [1485, 170, 'M290 52 Q304 29 276 49 Q266 59 278 67 Q295 80 268 77'],
    ],
  },
  bruce: {
    label: 'Bruce', width: 208, positions: '0 52.1 88.1 125.1 160.9',
    strokes: [
      [0, 110, 'M34 17 Q21 47 11 76'],
      [115, 245, 'M30 18 C49 11 62 20 50 33 Q37 51 21 51 C39 45 58 51 50 69 Q34 94 16 80'],
      [360, 125, 'M75 43 Q67 61 65 75 Q68 58 85 51 Q90 48 96 49'],
      [480, 160, 'M110 46 Q94 81 111 72 Q123 65 126 47 Q117 70 125 78'],
      [635, 120, 'M158 55 C166 35 145 42 139 65 Q134 88 162 66'],
      [750, 150, 'M176 56 Q190 64 197 50 C197 41 183 40 176 59 Q169 86 193 70'],
    ],
  },
  chris: {
    label: 'Chris', width: 204, positions: '0 47.4 94.1 130.1 149.1',
    strokes: [
      [0, 245, 'M46 37 C69 0 37 12 20 45 Q-1 106 48 70'],
      [250, 200, 'M78 17 Q66 48 60 73 Q94 37 89 62 Q86 75 97 70'],
      [450, 130, 'M117 43 Q109 61 107 75 Q110 58 127 51 Q132 48 138 49'],
      [575, 85, 'M149 52 L142 78'],
      [670, 60, 'M156 28 L152 36'],
      [730, 195, 'M183 53 Q196 30 169 49 Q158 60 170 66 Q191 81 160 76'],
    ],
  },
} as const

export function Signature({ name }: { name: keyof typeof signatures }) {
  const mask = useId()
  const { label, width, positions, strokes } = signatures[name]
  return (
    <svg className="profile-signature" viewBox={`0 0 ${width} 100`} width={width * .46} aria-hidden="true">
      <defs>
        <mask id={mask} maskUnits="userSpaceOnUse" x="0" y="0" width={width} height="100">
          <g fill="none" stroke="white" strokeWidth="12" strokeLinecap="round" strokeLinejoin="round">
            {strokes.map(([start, duration, path], i) => (
              <path key={i} pathLength="1" d={path}
                style={{
                  animationDuration: `calc(${duration}ms / var(--pen-speed))`,
                  animationDelay: `calc(var(--pen-delay) + ${start}ms / var(--pen-speed))`,
                }} />
            ))}
          </g>
        </mask>
      </defs>
      <text mask={`url(#${mask})`} x={positions} y="80">{label}</text>
    </svg>
  )
}
