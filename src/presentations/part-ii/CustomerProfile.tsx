import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react'
import './customer-profile.css'

const placeholders = ['[Age]', '[Occupation]', '[Location]', '[Device]', '[Purchase history]', '[Personal Interest]', '[Specific need]']

const profiles = [
  {
    age: 20, career: 'college student', location: 'Tokyo', device: 'a Pixel 9 Pro',
    history: '20 phones', interest: 'street photography',
    need: 'flash-free action shots', context: 'a phone that can capture action after dark without a flash',
  },
  {
    age: 34, location: 'Berlin', device: 'an iPad',
    need: 'offline route tracking', context: 'a watch that tracks routes without a phone signal',
  },
  { location: 'Toronto' },
]

function profileAt(step: number, hovered: number | null) {
  if (step < 0) return { keywords: placeholders, paragraph: null }
  const { age, career, location, device, history, interest, need, context } = profiles[step % profiles.length]
  const attribute = (index: number, text: string) => <strong data-highlight={hovered === index}>{text}</strong>
  const fields = [age ? age + ' years old' : undefined, career, location, device?.replace(/^an? /, ''), history, interest, need]
  return {
    keywords: placeholders.map((label, index) => fields[index] ?? label),
    paragraph: age ? <>
      A {attribute(0, age + '-year-old')} {career ? attribute(1, career) : 'shopper'} from {attribute(2, location)} is browsing on {attribute(3, device)}.
      {history && <> They already own {attribute(4, history)}.</>}
      {' '}They’re {interest && <>into {attribute(5, interest)} and </>}looking for {attribute(6, context)}.
    </> : <>Someone is browsing from {attribute(2, location)}.</>,
  }
}

function Keyword({ value, previous, index, onHover }: { value: string, previous: string, index: number, onHover: (index: number | null) => void }) {
  const field = useRef<HTMLSpanElement>(null)
  const label = useRef<HTMLSpanElement>(null)
  useLayoutEffect(() => {
    const host = field.current!
    const text = label.current!
    // Measure in slide coordinates, independent of the presentation zoom.
    const fit = () => { host.style.width = text.offsetWidth + 'px' }
    fit()
    const observer = new ResizeObserver(fit)
    observer.observe(text)
    return () => observer.disconnect()
  }, [value])

  return <span ref={field} className="profile-field" data-placeholder={value === placeholders[index]}
    onMouseEnter={() => onHover(index)} onMouseLeave={() => onHover(null)}
    style={{ '--roll-index': index } as CSSProperties}>
    <span key={value} className="profile-roll" data-changing={value !== previous}>
      <span className="profile-old" data-placeholder={previous === placeholders[index]}>{previous}</span>
      <span ref={label} data-placeholder={value === placeholders[index]}>{value}</span>
    </span>
  </span>
}

export function CustomerProfile({ auto = false, still = false, onCase }: { auto?: boolean, still?: boolean, onCase?: (index: number) => void } = {}) {
  const [step, setStep] = useState(auto ? 0 : -1)
  useEffect(() => {
    if (!auto || still) return
    const timer = window.setInterval(() => setStep(n => n + 1), 3600)
    return () => window.clearInterval(timer)
  }, [auto, still])
  useEffect(() => {
    if (!still && step >= 0) onCase?.(step % profiles.length)
  }, [onCase, step, still])
  const [hovered, setHovered] = useState<number | null>(null)
  const current = profileAt(step, hovered)
  const previous = profileAt(step - 1, null)
  return <button type="button" className="customer-profile" aria-label="Show another customer profile"
    onClick={() => setStep(n => n + 1)}>
    <span className="profile-stack" aria-hidden="true">
      {current.keywords.map((value, i) =>
        <Keyword key={i} onHover={setHovered} value={value} previous={previous.keywords[i]} index={i}/>)}
    </span>
    <span className="profile-copy" aria-live={auto ? 'off' : 'polite'} aria-atomic="true">
      {previous.paragraph && <span key={step - 1} aria-hidden="true">{previous.paragraph}</span>}
      {current.paragraph && <span key={step} style={{ '--roll-index': current.keywords.length - 1 } as CSSProperties}>
        {current.paragraph}
      </span>}
    </span>
  </button>
}
