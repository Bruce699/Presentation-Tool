import { Signature } from '../google-smart-nav/Signature'
import { profileStyle } from '../google-smart-nav/profileStyle'
import ivyPortrait from './ivy-ross.png'
import { Portrait } from './Portrait'
import { CustomerProfile } from './CustomerProfile'
import { Reviewers } from './Reviewers'
import { AgentBeam } from './AgentBeam'
import { Iridescence } from '../../engine/effects/Iridescence'
import { Spark } from '../../engine/effects/GeminiSpark'
import { useLayoutEffect, useState, useRef, type CSSProperties } from 'react'
import type { SceneProps } from '../../engine/types'
import { useBuyerBar } from '../google-smart-nav/BuyerSequence'
import { STAGE_W } from '../../engine/Stage'
import { SmartNavBar } from '../smart-navigation/nav-bar/SmartNavBar.jsx'
import { SEQUENCE_LENGTH, SEQUENCE_SCALE } from '../smart-navigation/scenes/layout'
import googleGradient from '../google-smart-nav/google-gradient.svg'
import sessionPoster from './skill-builder.jpg'
import sessionVideo from './skill-builder.mp4'
import './designer.css'

const glassColors = ['#41a9fc', '#cbb4f6', '#398bff', '#8290f7'] as const
const barShimmer = {
  en: { speed: 1, shimmerOffset: 0, shimmerShift: 0 },
  ja: { speed: .73, shimmerOffset: 1.47, shimmerShift: .56 },
  de: { speed: 1.21, shimmerOffset: 3.68, shimmerShift: -.83 },
} as const


const views = [
  'Front, bob and hair clips', 'Front right, baseball cap and moustache',
  'Right profile, bun and hoop earring', 'Back right, headphones',
  'Back, ribbon and ponytail', 'Back left, knit hat',
  'Left profile, pencil behind the ear', 'Front left, headband and freckles',
]

const teamSeats: { view: number, role?: string }[] = [
  { view: 0 }, { view: 1 }, { view: 2 },
  { view: 6, role: 'Product Manager' }, { view: 3 }, { view: 4 },
  { view: 5, role: 'UX Researcher' }, { view: 5 },
  { view: 2, role: 'Marketing' }, { view: 6 }, { view: 7 },
]

export function Designer({ view, still, role, seat = view }: { view: number, still?: boolean, role?: string, seat?: number }) {
  const angle = view * Math.PI / 4
  const style = {
    '--turn': Math.sin(angle), '--pitch': Math.cos(angle), '--delay': -(seat * .31) + 's',
  } as CSSProperties
  return <svg className="designer-doodle" data-still={still} style={style} viewBox="0 0 200 180"
    role="img" aria-label={role ? 'Nodding ' + role : 'Nodding designer, ' + views[view]} fill="none" stroke="#08090c"
    strokeWidth="4.3" strokeLinecap="round" strokeLinejoin="round">
    <g transform={role && view !== 5 ? 'translate(200 0) scale(-1 1)' : undefined}>
      <g className="designer-nod"><Portrait view={view} reviewer={!!role}/></g>
    </g>
  </svg>
}

function ReviewCircle({ more = false }) {
  return <svg className="review-circle" aria-hidden="true" fill="none" stroke="#3267ff"
    strokeWidth="3.8" strokeLinecap="round" viewBox={more ? '0 0 94 100' : '0 0 180 100'}
    preserveAspectRatio="none">
    <path pathLength="1" d={more
      ? 'M74 19C55 11 26 23 10 39C-18 68 3 96 35 92C69 90 103 63 98 34C95 15 73 8 51 14'
      : 'M106 20C69 12 19 26 1 48C-20 75 29 96 91 89C140 84 193 67 187 40C183 16 128 5 76 16'}/>
  </svg>
}

function Recording({ thumbnail, hidden = false }: { thumbnail?: boolean, hidden?: boolean }) {
  return <div className="skill-session" data-out={hidden} inert={hidden}>
      {thumbnail
        ? <img src={sessionPoster} alt="Skill Builder live session" />
        : <video aria-label="Skill Builder live session" src={sessionVideo + "#t=87"}
            poster={sessionPoster} autoPlay muted playsInline
            onClick={event => {
              const video = event.currentTarget
              if (video.paused) void video.play()
              else video.pause()
            }} />}
  </div>
}

export function DesignerStudy({ sceneId, thumbnail }: SceneProps) {
  const delivery = sceneId.startsWith('order-')
  const gemini = sceneId === 'navigation-gemini' || delivery
  const hasShownDelivery = useRef(false)
  useLayoutEffect(() => {
    if (delivery || !gemini) hasShownDelivery.current = delivery
  }, [delivery, gemini])
  const sessionOut = sceneId === 'skill-builder-out'
  const session = sceneId === 'skill-builder' || sessionOut
  const speaker = session ? 2 : ['review-priorities', 'review-uxr', 'review-marketing'].indexOf(sceneId)
  const team = sceneId === 'skill-team'
  const ivy = sceneId === 'ivy-ross'
  const paired = sceneId === 'skill-pair' || team || ivy
  const returning = sceneId === 'review-return'
  const focused = speaker >= 0 || sceneId === 'review-focus' || returning
  const question = focused || sceneId === 'review-more' ? 2 : sceneId === 'review-questions' ? 1 : 0
  const reviewing = sceneId === 'reviewers' || question > 0
  const [caseIndex, setCaseIndex] = useState(0)
  const [demoBar, setDemoBar] = useState('order-support-help')
  useLayoutEffect(() => {
    if (!paired) {
      setCaseIndex(0)
      setDemoBar('order-support-help')
      return
    }
    if (thumbnail || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    // Let the keywords roll in before the bar responds to each profile.
    const categories = ['college-campus-grey-categories', 'order-support-help', 'order-reset']
    const change = window.setTimeout(() => setDemoBar(categories[caseIndex]), 820)
    const discount = caseIndex === 0
      ? window.setTimeout(() => setDemoBar('college-campus-grey-student'), 1850)
      : undefined
    return () => {
      window.clearTimeout(change)
      window.clearTimeout(discount)
    }
  }, [paired, caseIndex, thumbnail])
  const holdHelp = sceneId === 'order-hold' || sceneId === 'navigation-merged' || reviewing
  const barScene = paired ? demoBar : holdHelp ? 'order-support-help' : delivery ? sceneId : 'floating-bar'
  // One shared transition clock for all three locales.
  const { bar, introducing, still, motionRate } = useBuyerBar(barScene, thumbnail, 2)
  const [shimmer, setShimmer] = useState(false)
  useLayoutEffect(() => {
    if (!gemini || thumbnail) return
    // Keep the first glass frame still while the compositor moves the layers.
    const timer = window.setTimeout(() => setShimmer(true), 800)
    return () => { window.clearTimeout(timer); setShimmer(false) }
  }, [gemini, thumbnail])
  // Retain the lighting through its exit so the stack can close without a flash.
  const [keepLight, setKeepLight] = useState(gemini && !still)
  useLayoutEffect(() => {
    if (gemini || still) {
      setKeepLight(gemini && !still)
      return
    }
    const timer = window.setTimeout(() => setKeepLight(false), 360)
    return () => window.clearTimeout(timer)
  }, [gemini, still])
  const prepareGlass = !thumbnail && (gemini || keepLight || sceneId === 'designers-out' || sceneId === 'navigation-merged')
  const compact = sceneId === 'designer'
  const stage = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const host = stage.current!
    const resize = () => {
      host.style.setProperty('--store-scale', String(host.clientWidth / STAGE_W))
      host.style.setProperty('--camera-distance', host.clientWidth * 4 + 'px')
    }
    const observer = new ResizeObserver(resize)
    observer.observe(host)
    resize()
    return () => observer.disconnect()
  }, [])
  return <div ref={stage} className="designer-study" data-scene="floating-bar" data-compact={compact} data-session={session} data-paired={paired} data-team={team || ivy} data-ivy={ivy}>
    <div className="navigation-camera" data-gemini={gemini} inert={focused}
      style={{ '--nav-scale': SEQUENCE_SCALE, '--buyer-rate': motionRate } as CSSProperties}>
      <div className="gemini-layer iridescent" aria-hidden="true">
        {prepareGlass && <Iridescence paused={!shimmer} mode="glass" colors={['#41a9fc', '#cbb4f6', '#398bff', '#7aaafa']} />}
        <Spark />
      </div>
      {(gemini || keepLight) && <AgentBeam still={still}/>}
      {(['en', 'ja', 'de'] as const).map(locale =>
        <div key={locale} lang={locale} data-intro={introducing} aria-hidden={locale !== 'en' && !gemini} inert={locale !== 'en' && !gemini} className="buyer-sequence" style={{ width: SEQUENCE_LENGTH }}>
          <span className="beam-target" aria-hidden="true"/>
          <span className="beam-end" aria-hidden="true"/>
          <SmartNavBar locale={locale} storeLabels={locale === 'en'}
            annotations={locale !== 'en' ? undefined : question === 1 ? { watches: <ReviewCircle/> }
              : question === 2 ? { more: <ReviewCircle more/> } : undefined}
            surface={prepareGlass && <Iridescence paused={!shimmer} mode="glass" colors={glassColors} {...barShimmer[locale]} foreground />}
            logo={<img className="google-mark" src={googleGradient} alt="" />}
            categories={locale === 'en' ? bar.categories : bar.categories?.filter(id => id !== 'glasses')} visibleItems={bar.visibleItems}
            itemPadding={bar.itemPadding} length={SEQUENCE_LENGTH}
            utilities={{ stores: false, cart: false }}
            animateLayout={!still} motionRate={motionRate}
            layoutTransition={{ duration: .46 / motionRate, ease: [.5, 0, 0, 1] }}
            recommendation={bar.recommendation} supportStep={bar.supportStep}
            revealDefault={hasShownDelivery.current && gemini && !bar.recommendation && !introducing}
            fixedType evenGaps divider animateDivider dividerSpacing={{ before: 8, after: 8 }}/>
        </div>
      )}
    </div>
    {(sceneId === 'navigation-merged' || reviewing) && (
      <Reviewers showFiles={returning} key={returning ? 'return' : 'review'} speaker={speaker} focused={focused} active={reviewing} question={question} still={thumbnail}/>
    )}
    {sessionOut && <CustomerProfile/>}
    {session && <Recording thumbnail={thumbnail} hidden={sessionOut}/>}
    {paired && <div className="skill-pair" data-still={thumbnail}>
      <Recording thumbnail={thumbnail}/>
      <svg className="skill-plus" viewBox="0 0 80 80" aria-label="plus" role="img"
        fill="none" stroke="#08090c" strokeWidth="6" strokeLinecap="round">
        <path pathLength="1" d="M39 10 Q37 37 41 70"/>
        <path pathLength="1" d="M10 42 Q39 38 70 39"/>
      </svg>
      <div className="profile-frame"><CustomerProfile auto still={thumbnail} onCase={setCaseIndex}/></div>
    </div>}
    {(team || ivy) && <figure className="ivy-profile" aria-hidden={!ivy} data-still={thumbnail}>
      <img src={ivyPortrait} style={profileStyle} alt=""/>
      <figcaption><span aria-label="Ivy Ross" role="img"><Signature name="ivy"/></span><small>Chief Design Officer for Consumer Devices</small></figcaption>
    </figure>}
    <div className="designer-oval" data-still={thumbnail}>
      {paired && teamSeats.map(({ view, role }, seat) => {
        const angle = 2 * Math.PI * seat / teamSeats.length
        const x = Math.sin(angle), y = Math.cos(angle)
        return <div className="designer-seat team-seat" aria-hidden={!team} key={role ?? views[view]}
          style={{
            left: `${50 - 40 * x}%`, top: `${50 - 39 * y}%`,
            transform: `translate(-50%, -50%) rotate(${Math.sin(2 * angle) * 9}deg)`,
            '--entry-x': `${-35 * x}cqw`, '--entry-y': `${-39 * y}cqh`,
            '--seat-delay': `${team ? seat * 24 : 0}ms`,
          } as CSSProperties}>
          <Designer view={view} role={role} seat={seat} still={thumbnail}/>
        </div>
      })}
      {!paired && views.map((label, view) => {
        // Front view sits above the bar, back view below, profiles at the ends.
        const angle = view * Math.PI / 4
        const x = 50 - 41 * Math.sin(angle)
        const y = -355 * Math.cos(angle)
        // Diagonal heads clear the side edges along the oval's radii.
        const diagonal = view % 2 === 1
        return <div className="designer-seat" aria-hidden={!compact} key={label}
          style={{
            left: x + '%',
            '--seat-delay': `${compact ? view * 24 : 0}ms`,
            transform: `translate(-50%, ${y}px) rotate(${Math.sin(2 * angle) * 9}deg)`,
            '--entry-x': `${-(diagonal ? 43 : 27) * Math.sin(angle)}cqw`,
            '--entry-y': diagonal ? `${y * 43 / 41}px` : `${-65 * Math.cos(angle)}cqh`,
          } as CSSProperties}>
          <Designer view={view} still={thumbnail}/>
        </div>
      })}
    </div>
  </div>
}
