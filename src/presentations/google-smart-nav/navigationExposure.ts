// A centred 120° shutter at a 60 fps reference rate, independent of display Hz.
const shutterMs = (1000 / 60) * (120 / 360)
const samples = 16

/** Keep every exposure inside the moving bar, so only the camera controls its position. */
export function navigationExposure(camera: HTMLElement, bar: HTMLElement) {
  const face = bar.querySelector<HTMLElement>('.project-bar')
  if (!face || !CSS.supports('mix-blend-mode', 'plus-lighter')) return

  const copies = Array.from({ length: samples }, (_, i) => {
    const sample = face.cloneNode(true) as HTMLElement
    sample.setAttribute('aria-hidden', 'true')
    sample.setAttribute('data-sample', '')
    const offset = (i + .5) / samples - .5
    // Symmetric weights preserve the centre and avoid banding in the gradient.
    sample.style.opacity = String((1.5 - 2 * Math.abs(offset)) / samples)
    return { sample, offset }
  })

  const hide = () => {
    if (!bar.hasAttribute('data-exposing')) return
    for (const { sample } of copies) sample.remove()
    bar.removeAttribute('data-exposing')
  }

  let frame = 0
  const stop = () => {
    cancelAnimationFrame(frame)
    hide()
  }

  const scale = () => {
    const transform = getComputedStyle(camera).transform
    return transform === 'none' ? 1 : new DOMMatrixReadOnly(transform).a
  }

  const onTransition = (event: TransitionEvent) => {
    if (event.target !== camera || event.propertyName !== 'transform') return
    stop()
    if (event.type !== 'transitionstart') return

    let previousScale = scale()
    let previousTime = Number(document.timeline.currentTime)
    const draw = (time: number) => {
      const elapsed = time - previousTime
      if (elapsed > 0) {
        const current = scale()
        // Velocity changes the spread only. Each pair straddles the live
        // transform exactly, including during a dropped frame or reversal.
        const spread = Math.abs(current - previousScale) * shutterMs / elapsed / current
        previousTime = time
        previousScale = current
        // Keep the original face when the edge travel is subpixel.
        if (spread <= .0006) {
          hide()
        } else {
          if (!bar.hasAttribute('data-exposing')) {
            bar.append(...copies.map(({ sample }) => sample))
            bar.setAttribute('data-exposing', '')
          }
          for (const { sample, offset } of copies) {
            sample.style.transform = `scale(${1 + spread * offset})`
          }
        }
      }
      frame = requestAnimationFrame(draw)
    }
    frame = requestAnimationFrame(draw)
  }

  const events = ['transitionstart', 'transitionend', 'transitioncancel'] as const
  for (const event of events) camera.addEventListener(event, onTransition)
  return () => {
    for (const event of events) camera.removeEventListener(event, onTransition)
    stop()
  }
}
