import { GoogleMark } from '../smart-navigation/nav-bar/GoogleMark.jsx'
import { StoreIcon } from '../smart-navigation/nav-bar/StoreIcon.jsx'

// The expanded US Store header at the 1440px desktop breakpoint.
const links = [
  [101, 'Phones'], [166, 'Fi Wireless'], [257, 'Watches & Trackers'],
  [409, 'Laptops'], [486, 'Glasses'], [558, 'Earbuds'], [638, 'Smart Home'],
  [745, 'Accessories'], [851, 'Offers'], [911, 'Support'],
] as const

export function StoreHeader() {
  return (
    <div className="store-header" aria-hidden="true">
      <svg viewBox="24 0 1392 60" width="100%" height="100%" fill="#191c1d">
        <GoogleMark x={44} y={14} width={32} height={32} />
        {links.map(([x, label]) => <text key={label} x={x} y="35">{label}</text>)}
        <StoreIcon name="search" x={1079} y={18} width={24} height={24} />
        <StoreIcon name="location_on" x={1119} y={18} width={24} height={24} />
        <text x="1154" y="35">Stores</text>
        <StoreIcon name="shopping_cart" x={1219} y={18} width={24} height={24} />
        <StoreIcon name="apps" x={1265} y={18} width={24} height={24} />
        <rect x="1311" y="10" width="85" height="40" rx="20" fill="#2855c5" />
        <text x="1353.5" y="34" textAnchor="middle" fontSize="14" fill="white">Sign in</text>
      </svg>
    </div>
  )
}
