// Layout coordinates stay independent of the animated camera and drop.
export function barBounds(node: HTMLElement, layer: HTMLElement) {
  let x = 0, y = 0
  for (let el: HTMLElement | null = node; el && el !== layer; el = el.offsetParent as HTMLElement | null) {
    x += el.offsetLeft
    y += el.offsetTop
  }
  const width = node.offsetWidth, height = node.offsetHeight
  return { x, y, width, height, cx: x + width / 2, cy: y + height / 2 }
}

// Tilt's focus plane is parallel to the sensor. The projection's Z row gives
// distance along the camera axis before perspective division, even mid-orbit.
export function landingFocus(view: DOMMatrix, scale: number, h: number, strength: number, firstX: number) {
  const depthAt = (x: number, y: number, z: number) =>
    view.m13 * x + view.m23 * y + view.m33 * z + view.m43

  const focus = {
    depth: depthAt(firstX, 0, 0),
    range: 165 * scale,
    radius: .025 * .135 * strength,
  }

  // Convert the screen-space Gaussian sigma into the tilted layer's units.
  // The projected area changes with both perspective and the drop's height.
  const perspective = view.m34 / view.m33
  const cosine = view.m33 / scale
  function sigma(depth: number, z: number) {
    const d = Math.abs(depth - focus.depth) / focus.range
    const t = Math.min(1, d / .15)
    const radius = focus.radius * h * Math.min(1, d * t * t * (3 - 2 * t))
    const w = Math.max(0, 1 + perspective * depth)
    const incidence = Math.max(.05, cosine + perspective * z * scale)
    return .5 * radius * w * Math.sqrt(w / incidence) / scale
  }
  return { focus, depthAt, sigma, view }
}

export type LandingFocus = ReturnType<typeof landingFocus>
