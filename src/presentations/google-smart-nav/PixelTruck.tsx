import { useLayoutEffect, useRef } from 'react'
import truck from './doodles/pixel-delivery-loop.svg?raw'
import stillTruck from './doodles/pixel-delivery.svg?raw'

// All eight poses reference the same paths, so each stroke can grow while
// its wheel, phone or sparkle is already moving in the frame animation.
const reveals: Record<string, [number, number]> = {
  body: [0, 470], rear: [110, 340], front: [210, 340], phone: [360, 430],
  star: [640, 180], glint: [720, 180], lines: [440, 200],
}
const drawing = new DOMParser().parseFromString(truck, 'image/svg+xml')
drawing.querySelector('style')!.textContent += `
  @keyframes ink {
    from { stroke-dashoffset: 1.05; opacity: 0 }
    8% { opacity: 1 }
    to { stroke-dashoffset: 0; opacity: 1 }
  }`
for (const [id, [start, duration]] of Object.entries(reveals)) {
  const lines = id === 'lines'
  const paths = drawing.querySelectorAll(lines ? '#strip > g > path' : `#${id} path`)
  paths.forEach((path, i) => {
    const delay = lines ? start : start + i * 58
    path.setAttribute('pathLength', '1')
    path.setAttribute('stroke-dasharray', '1.05 1.05')
    path.setAttribute('style', `animation:ink ${i && !lines ? duration * .55 : duration}ms ease-in-out ${delay}ms both`)
  })
}
export function PixelTruck({ still }: { still: boolean }) {
  const root = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const host = root.current!
    const shadow = host.shadowRoot ?? host.attachShadow({ mode: 'open' })
    const source = still ? new DOMParser().parseFromString(stillTruck, 'image/svg+xml') : drawing
    const svg = document.importNode(source.documentElement, true)
    svg.setAttribute('width', '100%')
    svg.setAttribute('stroke', 'currentColor')
    shadow.replaceChildren(svg)
  }, [still])
  return <div className="pixel-truck" ref={root} />
}
