import { useId, type CSSProperties } from 'react'
import { Portrait } from './Portrait'
import './reviewers.css'

const reviewers = [
  { role: 'Product Managers', line: 'Lead with the categories that convert best.', view: 6, mirror: true, hand: 'translate(43 116)' },
  { role: 'UX Researchers', line: 'Show each shopper’s favorite categories first.', view: 5, mirror: false, hand: 'translate(38 111) rotate(-9)' },
  { role: 'Marketing', line: 'Always lead with the latest launch.', view: 2, mirror: true, hand: 'translate(156 112) scale(-1 1)' },
]

const pages = [
  {
    tilt: -4,
    border: '72 10 145 9 220 11 93',
    outline: 'M16 9 Q63 6 119 9 Q130 9 129 20 Q127 84 130 150 Q130 163 119 162 Q64 160 18 163 Q8 163 9 151 Q11 89 8 20 Q8 9 16 9Z',
    lines: 'M26 63 Q67 61 110 63 M26 80 Q54 81 91 79 M26 103 Q72 100 111 102 M27 119 Q64 118 105 120 M26 137 Q46 136 69 137',
  },
  {
    tilt: 2,
    border: '153 11 162 10 193 9 22',
    outline: 'M19 8 Q73 10 121 7 Q132 7 131 18 Q129 79 131 151 Q132 161 120 161 Q64 164 18 161 Q8 161 9 149 Q7 75 10 18 Q10 8 19 8Z',
    lines: 'M27 62 Q69 64 111 61 M28 79 Q68 77 106 79 M27 95 Q47 96 74 95 M27 119 Q70 117 112 119 M28 136 Q58 137 94 135',
  },
  {
    tilt: 5,
    border: '34 9 231 11 121 10 144',
    outline: 'M18 8 Q63 6 120 10 Q130 10 130 21 Q132 79 129 153 Q129 163 118 163 Q66 161 17 162 Q7 162 8 150 Q10 84 8 19 Q8 8 18 8Z',
    lines: 'M26 63 Q64 61 103 64 M26 80 Q55 78 78 80 M27 104 Q68 105 112 103 M26 121 Q65 119 101 122 M26 138 Q54 139 85 137',
  },
]

export function Reviewers({ active, focused, speaker, question, still, showFiles }: { showFiles?: boolean, speaker: number, focused: boolean, active: boolean, question: 0 | 1 | 2, still?: boolean }) {
  const fileId = useId()
  return <div className="reviewers" aria-hidden={!active} data-still={still} data-focused={focused} data-asking={question > 0 && !focused}>
    <div className="review-questions" data-question={question} aria-hidden={!question || focused}>
      <p>“Wait, why are we recommending a watch instead of a phone?”</p>
      <p aria-hidden={question < 2}>“How can we ever put our flagship products under More?”</p>
    </div>
    {reviewers.map(({ role, line, view, mirror, hand }, index) =>
      <figure key={role} data-muted={speaker >= 0 && speaker !== index}>
        {showFiles && <svg className="review-file" style={{ '--file-start': `${index * 760}ms` } as CSSProperties} viewBox="0 0 140 170" role="img" aria-label={role + ' Markdown file'}>
          <g transform={`rotate(${pages[index].tilt} 70 85)`}>
            <mask id={`${fileId}-outline-${index}`} maskUnits="userSpaceOnUse" x="0" y="0" width="140" height="170">
              <path className="file-trace" d={pages[index].outline} pathLength="1" stroke="white" strokeWidth="9" fill="none"/>
            </mask>
            <text x="23" y="48" fill="currentColor" style={{ font: '400 40px Caveat, cursive' }}>md</text>
            <g fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round">
              <path mask={`url(#${fileId}-outline-${index})`} d={pages[index].outline} pathLength="560" strokeDasharray={pages[index].border}/>
              {pages[index].lines.split(/ (?=M)/).map((line, row) =>
                <path key={line} className="file-line" d={line} pathLength="1"
                  style={{ animationDelay: `calc(var(--file-start) + ${440 + row * 55}ms)` }}/>
              )}
            </g>
          </g>
        </svg>}
        <div className="review-bubble" aria-hidden={speaker < index}>
          <svg aria-hidden="true" viewBox="0 0 420 176" preserveAspectRatio="none">
            <path fill="none" stroke="currentColor" strokeWidth="4" strokeLinejoin="round"
              d="M68 6 Q185 1 350 5 C394 6 415 26 415 69 L414 82 Q413 143 354 144 L235 146 Q224 162 198 172 Q206 158 205 145 L69 146 Q5 145 5 84 L6 68 Q7 8 68 6Z"/>
          </svg>
          {line}
        </div>
        <svg className="designer-doodle" viewBox="0 0 200 176" aria-hidden="true"
          fill="none" stroke="currentColor" strokeWidth="4.3" strokeLinecap="round" strokeLinejoin="round">
          <g transform={mirror ? 'translate(200 0) scale(-1 1)' : undefined}>
            <g className="review-head"><Portrait view={view} reviewer/></g>
            <path fill="var(--page)" transform={hand}
              d="M5 12 16 -5C21 -12 29 -7 25 1L18 16Q37 16 33 25Q39 34 29 39C14 46 0 37 0 24Q-1 16 5 12ZM22 26 33 25"/>
          </g>
        </svg>
        <figcaption>{role}</figcaption>
      </figure>
    )}
  </div>
}
