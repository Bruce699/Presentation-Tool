import { useState } from 'react'
import './apps-launcher.css'

// Icon centers in the supplied 2x launcher reference, in CSS pixels.
const apps = [
  ['Account', 'myaccount.google.com', 105, 176.5],
  ['Drive', 'drive.google.com', 213, 176.5],
  ['Gmail', 'mail.google.com', 321, 176.5],
  ['YouTube', 'www.youtube.com', 105, 276.5],
  ['Gemini', 'gemini.google.com', 213, 276.5],
  ['Maps', 'maps.google.com', 321, 276.5],
  ['Search', 'www.google.com', 105, 376.5],
  ['Calendar', 'calendar.google.com', 213, 376.5],
  ['Chrome', 'www.google.com/chrome', 321, 376.5],
  ['News', 'news.google.com', 105, 500.5],
  ['Photos', 'photos.google.com', 213, 500.5],
  ['Meet', 'meet.google.com', 321, 500.5],
  ['Translate', 'translate.google.com', 105, 600],
  ['Vids', 'vids.google.com', 213, 600],
  ['Sheets', 'sheets.google.com', 321, 600],
]
const key = 'presentation.google-app-favorites'
function loadFavorites() {
  try {
    const saved = JSON.parse(localStorage.getItem(key))
    if (Array.isArray(saved)) return saved
  } catch { /* Storage may be unavailable in private previews. */ }
  return apps.slice(0, 9).map(([name]) => name)
}

export function AppsLauncher() {
  const [editing, setEditing] = useState(false)
  const [favorites, setFavorites] = useState(loadFavorites)
  function toggle(name) {
    const next = favorites.includes(name) ? favorites.filter(item => item !== name) : [...favorites, name]
    setFavorites(next)
    try { localStorage.setItem(key, JSON.stringify(next)) } catch { /* Keep in memory. */ }
  }
  function tile([name, host, x, y]) {
    const content = <><span aria-hidden="true" style={{backgroundPosition: `${20-x}px ${20-y}px`}}/>{name}</>
    return editing
      ? <button key={name} aria-pressed={favorites.includes(name)} onClick={() => toggle(name)}>{content}</button>
      : <a key={name} href={`https://${host}/`} target="_blank" rel="noreferrer">{content}</a>
  }
  return <div className="apps-launcher">
    <div className="apps-favorites">
      <div className="apps-heading">Your favorites
        <button aria-label={editing ? 'Done' : 'Edit favorites'} onClick={() => setEditing(!editing)}>
          <span className="material-symbols-outlined">{editing ? 'check' : 'edit'}</span>
        </button>
      </div>
      <div className="apps-grid">{apps.filter(([name]) => favorites.includes(name)).map(tile)}</div>
    </div>
    <div className="apps-grid">{apps.filter(([name]) => !favorites.includes(name)).map(tile)}</div>
  </div>
}
