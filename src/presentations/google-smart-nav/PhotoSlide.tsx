import { useId, useLayoutEffect, useRef, useState } from 'react'
import type { SceneProps } from '../../engine/types'
import { BuyerSequence, buyerScenes } from './BuyerSequence'
import { NavigationLanding } from './NavigationLanding'
import { colors } from './colors'
import photo from './google-sf.jpg'
import phone from './phone-mock.png'
import poster from './store-poster.jpg?inline'
import { playStoreScroll } from './storeScroll'
import { navigationExposure } from './navigationExposure'
import { GeminiField } from './GeminiField'
import { StoreHeader } from './StoreHeader'
import hero from './store-hero.webp'
import features from './store-features.webp'
import products from './store-products.webp'
import footer from './store-footer.webp'
import { getSvgPath } from 'figma-squircle'
import bruce from './bruce-cao.png'
import chris from './chris-vilchez.jpg'
import './photo.css'

const pillSpeed = 1.15

const size = 128
const outline = getSvgPath({ width: size, height: size, cornerRadius: 24, cornerSmoothing: .6 })
const profileStyle = { width: size, height: size, clipPath: `path('${outline}')` }

// Pen paths follow the Caveat outlines at a 100-unit font size.
const signatures = {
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

function Signature({ name }: { name: keyof typeof signatures }) {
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

const brand = {
  blue: 'linear-gradient(to bottom right, #3385ff 56%, #aaa8ff)',
  red: 'linear-gradient(to bottom right, #fc4141 56%, #ff649f)',
  yellow: 'linear-gradient(to bottom right, #ffca00 54%, #ffb7e7 94%)',
  green: 'linear-gradient(to bottom right, #00ae59 55%, #79caff)',
}
const projects = [
  ['Browsing', 1, 2, brand.blue],
  ['Searching', 3, 4, brand.red],
  ['Navigation', 4, 6, brand.green],
  ['Purchase', 7, 8, brand.yellow],
  ['Post-Purchase', 9, 10, brand.blue],
  ['Motion Design System', 8, 10, brand.red],
  ['Inline Generative UI', 9, 12, brand.green],
] as const

export function PhotoSlide({ sceneId, thumbnail }: SceneProps) {
  const buyer = buyerScenes.some(scene => scene.id === sceneId)
  const pill = buyer || sceneId === 'intent-pill' || sceneId === 'intent-store'
  const zoomed = sceneId === 'intent-zoom' || pill
  const focusNavigation = sceneId === 'intent-navigation' || zoomed
  const timeline = sceneId === 'intent-timeline' || focusNavigation
  const columns = sceneId === 'intent-columns' || timeline
  const reprise = sceneId === 'intent-reprise' || columns
  const question = sceneId === 'show-up' || reprise
  const portrait = sceneId === 'google-sf'
  const tour = sceneId === 'store-tour'
  const teams = sceneId === 'profiles-teams' || reprise
  const network = sceneId === 'profiles-network' || teams
  const profiles = sceneId === 'profiles' || network
  const camera = useRef<HTMLDivElement>(null)
  const calendar = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const grid = calendar.current
    if (!grid) return
    const observer = new ResizeObserver(([{ contentRect: { width, height } }]) => {
      const unit = parseFloat(getComputedStyle(grid).getPropertyValue('--screen-px')) || 1
      const outline = (h: number) => getSvgPath({
        width, height: h, cornerRadius: 24 * unit, cornerSmoothing: .6, preserveSmoothing: true,
      })
      // Both ends need room for the full smoothed corners before the fade starts.
      grid.style.setProperty('--column-start', `path('${outline(Math.min(height, 80 * unit))}')`)
      grid.style.setProperty('--column-clip', `path('${outline(height)}')`)
    })
    observer.observe(grid.firstElementChild!)
    return () => observer.disconnect()
  }, [columns])

  useLayoutEffect(() => {
    if (!timeline || !calendar.current) return
    const observer = new ResizeObserver(entries => {
      for (const { target, borderBoxSize: [box] } of entries) {
        const height = box.blockSize
        const unit = parseFloat(getComputedStyle(target).getPropertyValue("--screen-px")) || 1
        const radius = Math.min(16 * unit, height / 3.2)
        const clip = (width: number) => getSvgPath({
          width, height, cornerRadius: Math.min(radius, width / 3.2), cornerSmoothing: .6, preserveSmoothing: true,
        })
        const bar = target as HTMLElement
        bar.style.setProperty('--bar-width', `${box.inlineSize}px`)
        bar.style.setProperty('--bar-radius', `${radius}px`)
        bar.style.setProperty('--pill-radius', `${height / 2}px`)
        const startWidth = Math.min(31 * unit, box.inlineSize)
        bar.style.setProperty('--bar-travel', `${box.inlineSize - startWidth}px`)
        bar.style.setProperty('--bar-start', `path('${clip(startWidth)}')`)
        bar.style.setProperty('--bar-end', `path('${clip(box.inlineSize)}')`)
      }
    })
    calendar.current.querySelectorAll('li').forEach(bar => observer.observe(bar))
    return () => observer.disconnect()
  }, [timeline])

  useLayoutEffect(() => {
    const frame = camera.current
    const target = frame?.querySelector<HTMLElement>('[data-navigation]')
    if (!timeline || !frame || !target) return
    const measure = () => {
      // Both rectangles share the current camera transform, even during a resize.
      const view = frame.getBoundingClientRect()
      const bar = target.getBoundingClientRect()
      const zoom = 2
      const frameWidth = parseFloat(getComputedStyle(frame).width)
      const factor = zoom * frameWidth / view.width
      // Expand the face only, leaving the camera's measurement target fixed.
      target.style.setProperty('--pill-width', `${.8 * frameWidth / zoom}px`)
      target.style.setProperty('--navigation-zoom', String(zoom))
      target.style.setProperty('--orbit-width', `${frameWidth / zoom}px`)
      target.style.setProperty('--orbit-height', `${parseFloat(getComputedStyle(frame).height) / zoom}px`)
      const x = (view.left + view.width / 2 - bar.left - bar.width / 2) * factor
      const y = (view.top + view.height / 2 - bar.top - bar.height / 2) * factor
      frame.style.setProperty('--navigation-view', `translate(${x}px, ${y}px) scale(${zoom})`)
      // Fixed point of the camera zoom, expressed in the bar's own coordinates.
      const pivot = zoom * (zoom - 1)
      target.style.setProperty('--shutter-origin', `calc(50% - ${x / pivot}px) calc(50% - ${y / pivot}px)`)
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(frame)
    observer.observe(target, { box: 'border-box' })
    const dispose = !thumbnail && focusNavigation ? navigationExposure(frame, target) : undefined
    return () => {
      dispose?.()
      observer.disconnect()
    }
  }, [timeline, thumbnail, focusNavigation])

  const slide = useRef<HTMLDivElement>(null)
  const previousScene = useRef(sceneId)
  const capture = useRef<HTMLDivElement>(null)
  const [loaded, setLoaded] = useState(false)

  useLayoutEffect(() => {
    slide.current!.toggleAttribute('data-fast-intro', previousScene.current === 'google-sf' && question)
    previousScene.current = sceneId
  }, [sceneId, question])

  useLayoutEffect(() => {
    if (thumbnail) return
    let active = true
    const tiles = Array.from(capture.current!.querySelectorAll('img'))
    Promise.all(tiles.map(tile => tile.decode())).then(() => {
      if (active) setLoaded(true)
    }).catch(() => setLoaded(false))
    return () => { active = false }
  }, [thumbnail])

  useLayoutEffect(() => {
    if (!tour || thumbnail || !loaded) return
    return playStoreScroll(capture.current!)
  }, [tour, thumbnail, loaded])

  return (
    <div ref={slide} className="smart-nav-photo" data-scene={sceneId} data-pill={pill} data-buyer={buyer} data-zoomed={zoomed} data-nav-focus={focusNavigation} data-calendar={columns} data-profiles={profiles}>
      <img
        className="sf-portrait"
        src={photo}
        aria-hidden={!portrait}
        alt="Portrait by the Google San Francisco sign and Bay Bridge"
        draggable={false}
      />
      {pill && (
        <div className="landing-page" aria-hidden="true">
          <img src={hero} alt="" draggable={false} />
        </div>
      )}
      {(buyer || sceneId === 'intent-store') && <BuyerSequence scene={sceneId} thumbnail={thumbnail} />}
      <div ref={camera} className="intent-camera">
        {columns && (
          <div ref={calendar} className="intent-columns" style={{ color: colors.grey }}>
            {Array.from({ length: 12 }, (_, i) => (
              <div key={i} style={{ animationDelay: `${i * 40}ms` }}>
                <span>Wk {i + 1}</span>
              </div>
            ))}
            {timeline && (
              <ol className="project-timeline" aria-label="Project timeline" style={{ '--pill-speed': pillSpeed } as React.CSSProperties}>
                {projects.map(([name, start, end, background], i) => (
                  <li key={name} data-navigation={name === 'Navigation' || undefined} data-muted={focusNavigation && name !== 'Navigation'} aria-label={`${name}, weeks ${start} through ${end}`}
                    style={{
                      gridColumn: `${start} / ${end + 1}`,
                      gridRow: i + 1,
                      animationDelay: `${i * 85}ms`,
                    }}>
                    <div className="project-bar" style={name === 'Navigation' ? { '--nav-fill': background } as React.CSSProperties : { background }}><span>{name}</span></div>
                    {name === 'Navigation' && focusNavigation && !buyer && (
                      <div className="iridescent navigation-glass">
                        {thumbnail ? (
                          <span className="iridescence" data-surface="glass" aria-hidden="true" />
                        ) : (
                          <NavigationLanding scene={sceneId} speed={pillSpeed} />
                        )}
                      </div>
                    )}
                  </li>
                ))}
              </ol>
            )}
          </div>
        )}
        <h1 aria-hidden={!question} style={{ color: columns ? '#858589' : colors.black }}>
          Design the future of an<br />
          <span>intent-driven</span> Google Store.
        </h1>
      </div>
      <img className="sf-phone" src={phone} alt="" draggable={false} />
      <div className="store-tour" role="img" aria-hidden={!tour}
        aria-label="Google Store homepage scrolling down and back up"
        style={{ backgroundImage: `url("${poster}")` }}>
        {!thumbnail && (
          <div ref={capture} className="store-scroll" style={{ opacity: loaded ? 1 : 0 }}>
            <div className="store-page">
              {[hero, features, products, footer].map(src => (
                <img key={src} src={src} alt="" draggable={false} />
              ))}
            </div>
          </div>
        )}
        <StoreHeader />
      </div>
      <div className="profile-pair" data-compact={network} data-team-layout={teams} data-cleared={network} data-intro={sceneId === 'profiles' && !thumbnail} aria-hidden={!profiles || reprise}>
        <div className="profile-person">
          <img src={bruce} alt="Bruce Cao" style={profileStyle} />
          {profiles && <Signature name="bruce" />}
        </div>
        {network && <GeminiField />}
        {teams && (
          <div className="project-teams">
            <svg viewBox="0 0 120 64" aria-hidden="true">
              <path pathLength="1" d="M4 35 C34 26 72 23 115 33" />
              <path pathLength="1" d="M93 15 Q104 22 115 33" />
              <path pathLength="1" d="M113 38 Q102 41 93 46" />
            </svg>
            <ul>
              {['Product', 'UX Research', 'Engineering', 'Marketing'].map((team, i) => (
                <li key={team} style={{ animationDelay: `calc(var(--arrow-end) + ${40 + i * 126}ms)` }}>{team}</li>
              ))}
            </ul>
          </div>
        )}
        {profiles && (
          <svg className="profile-plus" viewBox="0 0 40 40" aria-hidden="true">
            <path pathLength="1" d="M22 5 Q19 18 18 35" />
            <path pathLength="1" d="M5 22 Q19 19 35 18" />
          </svg>
        )}
        <div className="profile-person">
          <img src={chris} alt="Chris Vilchez" style={profileStyle} />
          {profiles && <Signature name="chris" />}
        </div>
      </div>
    </div>
  )
}
