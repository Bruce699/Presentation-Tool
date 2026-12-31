import { useEffect, useState, type RefObject } from 'react'

const defaults = {
  x: 26, y: 12, z: 0, dx: 0, dy: 208, dz: -1041,
  dEnJaX: 0, dEnJa: 138, dEnJaZ: 0,
  dJaDeX: 0, dJaDe: 138, dJaDeZ: 0,
}
const axes = [
  ['x', 'X', -90, 90],
  ['y', 'Y', -90, 90],
  ['z', 'Z', -90, 90],
  ['dx', 'Distance X', -480, 480],
  ['dy', 'Distance Y', -480, 480],
  ['dz', 'Distance Z', -1200, 1200],
  ['dEnJaX', 'EN – JA X', -180, 180],
  ['dEnJa', 'EN – JA Y', 80, 300],
  ['dEnJaZ', 'EN – JA Z', -800, 800],
  ['dJaDeX', 'JA – DE X', -180, 180],
  ['dJaDe', 'JA – DE Y', 80, 300],
  ['dJaDeZ', 'JA – DE Z', -800, 800],
] as const

export function AngleControls({ stage }: { stage: RefObject<HTMLDivElement | null> }) {
  const [overrides, setValues] = useState<Partial<typeof defaults>>({})
  const values = { ...defaults, ...overrides }
  useEffect(() => {
    const style = stage.current?.style
    if (!style) return
    const current = { ...defaults }
    for (const [key] of axes) {
      const value = parseFloat(style.getPropertyValue('--view-' + key))
      if (Number.isFinite(value)) current[key] = value
    }
    setValues(current)
  }, [stage])
  const [open, setOpen] = useState(false)
  function apply(next: typeof defaults) {
    const host = stage.current!
    host.dataset.adjusting = 'true'
    for (const [key] of axes) {
      host.style.setProperty('--view-' + key, next[key] + (key.startsWith('d') ? 'px' : 'deg'))
    }
    host.dispatchEvent(new Event('posechange'))
    setValues(next)
  }
  return <aside className="angle-controls" aria-label="Navigation view" onKeyDown={e => e.stopPropagation()}>
    <header>
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)}>
        3D view <span>{open ? '−' : '+'}</span>
      </button>
      {open && <button type="button" onClick={() => apply(defaults)}>Reset</button>}
    </header>
    {open && axes.map(([key, name, min, max]) =>
      <label key={key}>
        {name}
        <input type="range" min={min} max={max} aria-label={name} value={values[key]}
          onChange={e => apply({ ...values, [key]: e.currentTarget.valueAsNumber })}/>
        <output>{values[key]}{key.startsWith('d') ? 'px' : '°'}</output>
      </label>
    )}
  </aside>
}
