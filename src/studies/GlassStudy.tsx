import { useLayoutEffect, useRef, useState, type CSSProperties } from 'react'
import { glassPalette, Iridescence } from '../engine/effects/Iridescence'
import { SmartNavBar } from '../presentations/smart-navigation/nav-bar/SmartNavBar.jsx'
import './glass-study.css'

const palettes = {
  Original: [...glassPalette],
  Gemini: ['#3267ff', '#e87cba', '#5389ed', '#9987e6'],
  Google: ['#4285f4', '#ea4335', '#fbbc05', '#34a853'],
  Glacier: ['#2158ed', '#3dc9fa', '#6764ff', '#27cfbe'],
  Orchid: ['#6928d3', '#fb4781', '#c88aff', '#fb7a44'],
  Citrus: ['#007a63', '#9adc17', '#00c1a4', '#f9ce29'],
  Sunset: ['#dc3d16', '#ffb115', '#fa6c87', '#ff8018'],
}
// Four sRGB samples down each column of the supplied Gemini sheet.
const geminiSheet = {
  Sky: ['#97d0fc', '#7cc3fb', '#5fb6fc', '#41a9fc'],
  Lavender: ['#cbb4f6', '#7aaafa', '#398bff', '#41a9fc'],
  Electric: ['#453a65', '#435899', '#2c76d0', '#2099fc'],
  Indigo: ['#372d4e', '#3e406f', '#3d5291', '#3265b0'],
  Midnight: ['#00101d', '#021c30', '#022b4b', '#023c68'],
}
// Keep the sheet in its original order for the swatches. Use opposite
// ends for the accent and bloom, and the two intermediate tones for light.
const geminiFields = Object.fromEntries(Object.entries(geminiSheet).map(
  ([name, [top, upper, lower, bottom]]) => [name, [bottom, top, lower, upper]],
))
const shapes = ['Pill', 'Search', 'Navigation', 'Icon', 'Smart Nav'] as const
const roles = ['Accent', 'Bloom', 'Cool light', 'Warm light']

function ColorField({ label, value, change }: { label: string, value: string, change: (v: string) => void }) {
  const [draft, setDraft] = useState<string>()
  const finish = () => {
    if (draft && /^#?[a-f0-9]{6}$/i.test(draft)) change('#' + draft.replace('#', '').toLowerCase())
    setDraft(undefined)
  }
  return (
    <div className="gs-color">
      <label>
        <span className="gs-swatch" style={{ background: value }}>
          <input type="color" aria-label={label + ' color'} value={value} onChange={e => change(e.currentTarget.value)} />
        </span>
        {label}
      </label>
      <input aria-label={label + ' hex'} value={draft ?? value.toUpperCase()} spellCheck={false}
        onFocus={e => e.target.select()} maxLength={7} onChange={e => setDraft(e.target.value)}
        onBlur={finish} onKeyDown={e => {
          if (e.key === 'Enter') e.currentTarget.blur()
          if (e.key === 'Escape') setDraft(undefined)
        }} />
    </div>
  )
}

function PlayIcon({ paused }: { paused: boolean }) {
  return <svg viewBox="0 0 20 20" width="17" height="17" fill="currentColor" aria-hidden="true">
    {paused ? <path d="M5 3.9Q5 2.2 6.5 3L17 9Q18.5 10 17 11L6.5 17Q5 17.8 5 16Z"/> :
      <path d="M4 4Q4 3 5 3H7Q8 3 8 4V16Q8 17 7 17H5Q4 17 4 16ZM12 4Q12 3 13 3H15Q16 3 16 4V16Q16 17 15 17H13Q12 17 12 16Z"/>}
  </svg>
}

function Spark() {
  return <svg aria-hidden="true" width="48" height="48" viewBox="0 0 48 48">
    <path fill="currentColor" d="M24 1C26.5 16 32 21.5 47 24C32 26.5 26.5 32 24 47C21.5 32 16 26.5 1 24C16 21.5 21.5 16 24 1Z"/>
  </svg>
}

function Companion() {
  return (
    <svg className="gs-orb" aria-hidden="true" viewBox="0 0 48 36">
      <defs>
        <radialGradient id="gs-face" cx=".5" cy=".4" r=".59">
          <stop offset="0" stopColor="currentColor"/>
          <stop offset=".68" stopColor="color-mix(in srgb, currentColor, #3320ff 26%)"/>
          <stop offset="1" stopColor="color-mix(in srgb, currentColor, white 39%)"/>
        </radialGradient>
      </defs>
      <path fill="url(#gs-face)" d="M1.6 19C2.6 10 9 4 15 5C19 5.5 21 9 26 7.7C31 6.5 35 3 40.5 6C46 9 49 21 44 27C39 33 31 28 28 23C25 19 21 18 17 22C11 29 0 31 1.6 19Z"/>
      <g fill="#fff" opacity=".72">
        <ellipse cx="13.2" cy="15.5" rx="3.7" ry="5.3" transform="rotate(24 13.2 15.5)"/>
        <ellipse cx="34.5" cy="16" rx="4.6" ry="5" transform="rotate(-22 34.5 16)"/>
      </g>
      <path d="M21 29Q23 28 25 29" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" opacity=".65"/>
    </svg>
  )
}

const defaults = { speed: 1, intensity: 1, glow: 1 }
const labels = { speed: 'Speed', intensity: 'Intensity', glow: 'Outer glow' }

function SmartNavPreview({ effect }: { effect: React.ReactElement }) {
  const host = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(1280)
  useLayoutEffect(() => {
    const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width))
    observer.observe(host.current!)
    return () => observer.disconnect()
  }, [])
  const items = width < 480 ? 1 : width < 620 ? 2 : width < 790 ? 3 : 5
  const length = { 1: 474, 2: 660, 3: 810, 5: 1280 }[items]
  return (
    <div className="gs-smart-nav" ref={host}>
      <SmartNavBar surface={effect} length={length} fixedType visibleItems={items}
        utilities={{ cart: items >= 3, ecosystem: items >= 2 }}
        style={{ transform: 'scale(' + width / length + ')' }} />
    </div>
  )
}

export default function GlassStudy() {
  const [shape, setShape] = useState<typeof shapes[number]>('Smart Nav')
  const [colors, setColors] = useState<string[]>(geminiFields.Lavender)
  const [gradient, setGradient] = useState(false)
  function selectPalette(list: string[]) {
    setGradient(list === palettes.Google)
    setColors(list)
  }
  const [tuning, setTuning] = useState(defaults)
  const [paused, setPaused] = useState(false)
  const [dark, setDark] = useState(false)
  const [copied, setCopied] = useState(false)
  const [showCode, setShowCode] = useState(false)
  const timer = useRef<number>(undefined)
  const [mode, setMode] = useState<'glass' | 'overlay'>('glass')
  const preset = Object.entries({ ...palettes, ...geminiFields }).find(([, list]) => list.every((color,i) => colors[i] === color))?.[0]
  const effect = <Iridescence mode={mode} gradient={gradient} colors={colors} {...tuning} paused={paused}/>
  const playLabel = paused ? 'Play' : 'Pause'
  const toggle = () => setPaused(v => !v)
  const code = [
    '{/* Place inside a host with className="iridescent" */}',
    '<Iridescence',
    '  mode="' + mode + '"',
    ...(gradient ? ['  gradient'] : []),
    '  colors={' + JSON.stringify(colors) + '}',
    '  intensity={' + tuning.intensity + '} glow={' + tuning.glow + '} speed={' + tuning.speed + '}',
    '/>',
  ].join('\n')
  async function copy() {
    try {
      await navigator.clipboard.writeText(code)
      setCopied(true)
      window.clearTimeout(timer.current)
      timer.current = window.setTimeout(() => setCopied(false), 1600)
    } catch {
      setShowCode(true)
    }
  }
  return (
    <main className="glass-study">
      <header>
        <div className="gs-title"><span aria-hidden="true"/><h1>Iridescent glass</h1></div>
        <button className="gs-copy" onClick={copy} aria-live="polite">
          <svg width="16" height="16" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
            {copied ? <path d="M3 11L8 16L17 4"/> : <><rect x="7" y="7" width="11" height="11" rx="2.5"/><path d="M13 5V4a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h1"/></>}
          </svg>
          {copied ? 'Copied' : 'Copy effect'}
        </button>
      </header>
      <section className="gs-stage" data-dark={dark} aria-label="Shader preview">
        <div className="gs-toggle" role="group" aria-label="Preview element">
          {shapes.map(name => <button key={name} aria-pressed={shape === name} onClick={() => {
            setShape(name)
            setMode(name === 'Navigation' ? 'overlay' : 'glass')
          }}>{name}</button>)}
        </div>
        <div className="gs-demo">
          {shape === 'Smart Nav' ? (
            <SmartNavPreview effect={effect} />
          ) : (
            <div className="gs-object iridescent" data-example={shape} data-mode={mode} data-paused={paused}
              style={{ color: colors[0], '--tempo': tuning.speed } as CSSProperties}>
              {effect}
              {(shape === 'Pill' || shape === 'Search') && <>
                <Companion/>
                {shape === 'Pill'
                  ? <span className="gs-thinking">Thinking<span>...</span></span>
                  : <input className="gs-ask" aria-label="Search field preview" placeholder="Ask anything" />}
                <button aria-label={playLabel + ' animation'} className="gs-stop" onClick={toggle}>
                  {paused ? <PlayIcon paused/> : <span/>}
                </button>
              </>}
              {shape === 'Navigation' && <span className="gs-bar">Navigation</span>}
              {shape === 'Icon' && <Spark/>}
            </div>
          )}
        </div>
        <div className="gs-stage-footer">
          <button className="gs-play" onClick={toggle}><PlayIcon paused={paused}/>{playLabel}</button>
          <button aria-label="Dark background" aria-pressed={dark} onClick={() => setDark(!dark)} className="gs-backdrop">
            <span/>
          </button>
        </div>
      </section>
      <aside>
        <section>
          <div className="gs-row"><h2>Palette</h2><span>{preset ?? 'Custom'}</span></div>
          <div className="gs-presets" role="group" aria-label="Color presets">
            {Object.entries(palettes).map(([name, list]) =>
              <button key={name} aria-label={name} title={name} aria-pressed={name === preset}
                onClick={() => selectPalette(list)}>
                <span style={{ background: 'linear-gradient(130deg, ' + list.join(', ') + ')' }}/>
              </button>)}
          </div>
          <div className="gs-sheet-label">Gemini gradients</div>
          <div className="gs-presets gs-sheet" role="group" aria-label="Gemini gradients">
            {Object.entries(geminiSheet).map(([name, list]) =>
              <button key={name} aria-label={name} title={name} aria-pressed={name === preset}
                onClick={() => selectPalette(geminiFields[name])}>
                <span style={{ background: 'linear-gradient(' + list.join(', ') + ')' }}/>
              </button>)}
          </div>
          {(gradient ? ['Left', 'Middle left', 'Middle right', 'Right'] : roles).map((role,i) => <ColorField key={role} label={role} value={colors[i]} change={hex =>
            setColors(previous => previous.map((current,j) => i === j ? hex : current))} />)}
        </section>
        <section>
          <div className="gs-row"><h2>Motion &amp; light</h2>
            <button onClick={() => {
              setTuning(defaults)
              selectPalette(palettes.Original)
              setMode(shape === 'Navigation' ? 'overlay' : 'glass')
            }}>Reset</button>
          </div>
          <div className="gs-finish" role="group" aria-label="Surface">
            {(['glass','overlay'] as const).map(option =>
              <button key={option} aria-pressed={mode === option} onClick={() => setMode(option)}>{option}</button>)}
          </div>
          {(Object.keys(tuning) as (keyof typeof tuning)[]).map(key =>
            <label className="gs-slider" key={key}>
              <span className="gs-row"><span>{labels[key]}</span><output>{key === 'speed' ? Number(tuning[key].toFixed(2)) + '×' : Math.round(100 * tuning[key]) + '%'}</output></span>
              <input aria-label={labels[key]} type="range" min={key === 'speed' ? .1 : 0} max={2} step={.05} value={tuning[key]}
                onChange={e => setTuning({ ...tuning, [key]: e.currentTarget.valueAsNumber })}/>
            </label>
          )}
        </section>
        {showCode && <label className="gs-code">Effect settings
          <textarea readOnly value={code} onFocus={e => e.target.select()}/>
        </label>}
      </aside>
    </main>
  )
}
