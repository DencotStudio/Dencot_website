import { ScrollTrigger } from 'gsap/ScrollTrigger'

// ScrollTrigger.refresh() jumps the page to 0 and back to measure. Doing that
// mid-swipe kills native touch momentum (the page stops / snaps back), so
// requests are coalesced and only run once the user is idle.
let timer = 0
let touching = false
let lastScroll = 0
let bound = false

const bind = () => {
  if (bound) return
  bound = true
  const opts = { passive: true, capture: true }
  const end = () => {
    touching = false
    lastScroll = performance.now()
  }
  window.addEventListener('touchstart', () => { touching = true }, opts)
  window.addEventListener('touchend', end, opts)
  window.addEventListener('touchcancel', end, opts)
  window.addEventListener('scroll', () => { lastScroll = performance.now() }, { passive: true })
}

export function requestScrollRefresh(delay = 150) {
  bind()
  window.clearTimeout(timer)
  const attempt = () => {
    if (touching || performance.now() - lastScroll < 220) {
      timer = window.setTimeout(attempt, 220)
      return
    }
    timer = 0
    ScrollTrigger.refresh()
  }
  timer = window.setTimeout(attempt, delay)
}
