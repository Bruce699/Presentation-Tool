import { animate } from 'motion/react'

// Original scroll beats in 1280px capture coordinates and 60fps frames.
const bottom = 820 + 3130 + 4400 + 2762 - 800
const stops = [0, 1800, 4100, 5860, 7580, bottom, 7620, 5900, 4080, 1800, 0]
const travel = [0, 99, 115, 94, 93, 124, 116, 87, 98, 108, 101]
const pauses = [85, 50, 52, 44, 45, 76, 37, 37, 45, 43, 26]
const turn = stops.indexOf(bottom)

export function playStoreScroll(view: HTMLElement) {
  const frame = view.parentElement!
  const limit = () => view.scrollHeight - view.clientHeight
  let timer: number
  let motion: { stop(): void } | undefined
  let descending = true
  let manual = false
  let touching = false

  function move(index: number, resuming = false) {
    descending = index <= turn
    const from = view.scrollTop / Math.max(1, limit())
    const to = stops[index] / bottom
    const fraction = Math.abs((to - from) * bottom / (stops[index] - stops[index - 1]))
    motion = animate(from, to, {
      duration: travel[index] / 60 * (resuming ? Math.sqrt(fraction) : 1),
      ease: [.5, 0, 0, 1],
      onUpdate: value => { view.scrollTop = value * limit() },
      onComplete: () => {
        const end = index === stops.length - 1
        const hold = pauses[index] + (end ? pauses[0] : 0)
        timer = window.setTimeout(() => move(end ? 1 : index + 1), hold * 1000 / 60)
      },
    })
  }

  function resume() {
    manual = false
    const position = view.scrollTop / Math.max(1, limit()) * bottom
    // Keep the loop's direction, skipping a stop if we're already beside it.
    if (position < 24) descending = true
    if (position > bottom - 24) descending = false
    const next = stops.findIndex((y, i) => descending
      ? i <= turn && y > position + 24
      : i > turn && y < position - 24)
    move(next, true)
  }

  function interrupt() {
    manual = true
    motion?.stop()
    motion = undefined
    clearTimeout(timer)
    if (!touching) timer = window.setTimeout(resume, 2000)
  }

  function onScroll() {
    frame.classList.toggle('is-scrolled', view.scrollTop > 1)
    if (manual) interrupt() // Include momentum after a trackpad or finger release.
  }
  function onWheel(event: WheelEvent) {
    if (event.deltaY && !event.ctrlKey) interrupt()
  }
  function onTouch(event: TouchEvent) {
    touching = event.touches.length > 0
    interrupt()
  }

  view.scrollTop = 0
  onScroll()
  timer = window.setTimeout(() => move(1), pauses[0] * 1000 / 60)
  const controller = new AbortController()
  const options = { passive: true, signal: controller.signal }
  view.addEventListener('scroll', onScroll, options)
  // Stop the animation before the browser applies the first wheel delta.
  view.addEventListener('wheel', onWheel, { ...options, passive: false })
  view.addEventListener('touchstart', onTouch, options)
  view.addEventListener('touchend', onTouch, options)
  view.addEventListener('touchcancel', onTouch, options)
  return () => {
    controller.abort()
    clearTimeout(timer)
    motion?.stop()
  }
}
