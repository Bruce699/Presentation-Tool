import type { SceneProps } from '../../../engine/types'
import { SmartNavBar } from '../nav-bar/SmartNavBar.jsx'
import { BAR_SCALE } from './layout'

export default function SmartBar(_: SceneProps) {
  return (
    <div
      style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center' }}
    >
      <div style={{ transform: `scale(${BAR_SCALE})` }}>
        <SmartNavBar />
      </div>
    </div>
  )
}
