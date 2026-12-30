import { lazy, StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './engine/App'
import './styles.css'

const Screen = new URLSearchParams(location.search).get('effect') === 'glass'
  ? lazy(() => import('./studies/GlassStudy'))
  : App

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Screen />
  </StrictMode>,
)
