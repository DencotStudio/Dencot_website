import { useEffect } from 'react'
import Lenis from 'lenis'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { requestScrollRefresh } from '../lib/refreshScroll'

gsap.registerPlugin(ScrollTrigger)

function navScrollOffset() {
  const navH = parseFloat(
    getComputedStyle(document.documentElement).getPropertyValue('--nav-h'),
  )
  return -(Number.isFinite(navH) ? navH + 24 : 102)
}

function anchorDuration(distance) {
  const abs = Math.abs(distance)
  return Math.min(1.85, Math.max(0.85, abs / 1450))
}

function easeOutCubic(t) {
  return 1 - (1 - t) ** 3
}

export function useLenis() {
  useEffect(() => {
    ScrollTrigger.config({
      ignoreMobileResize: true,
      autoRefreshEvents: 'visibilitychange',
    })

    const lenis = new Lenis({
      lerp: 0.085,
      smoothWheel: true,
      wheelMultiplier: 0.88,
      touchMultiplier: 1.05,
      syncTouch: false,
      syncTouchLerp: 0.075,
      autoResize: true,
      overscroll: false,
    })

    const coarse = window.matchMedia('(pointer: coarse)')

    // syncTouch is off, so touch scrolling is native — but Lenis still binds
    // non-passive touch listeners, which make the browser wait on the main
    // thread every frame (janky hero swipes while the page is busy loading).
    // Those same listeners keep scroll in lockstep with JS, which the Built
    // window scrub relies on, so they're only bound while that stage is on screen.
    const vs = lenis.virtualScroll
    const touchOpts = { passive: false }
    let touchBound = true
    const setLenisTouch = (on) => {
      if (!vs?.element || on === touchBound) return
      touchBound = on
      const method = on ? 'addEventListener' : 'removeEventListener'
      vs.element[method]('touchstart', vs.onTouchStart, touchOpts)
      vs.element[method]('touchmove', vs.onTouchMove, touchOpts)
      vs.element[method]('touchend', vs.onTouchEnd, touchOpts)
    }

    let touchIo
    if (coarse.matches) {
      setLenisTouch(false)
      const builtStage = document.querySelector('.built-stage')
      if (builtStage && 'IntersectionObserver' in window) {
        touchIo = new IntersectionObserver(
          ([entry]) => setLenisTouch(entry.isIntersecting),
          { rootMargin: '0px 0px -10% 0px' },
        )
        touchIo.observe(builtStage)
      }
    }

    lenis.on('scroll', ScrollTrigger.update)

    const ticker = (time) => {
      lenis.raf(time * 1000)
    }
    gsap.ticker.add(ticker)
    gsap.ticker.lagSmoothing(0)

    const onAnchorClick = (event) => {
      if (event.defaultPrevented || event.button !== 0) return
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return

      const anchor = event.target.closest?.('a[href^="#"]')
      if (!anchor) return

      const href = anchor.getAttribute('href')
      if (!href || href === '#') return

      const id = decodeURIComponent(href.slice(1))
      const target = document.getElementById(id)
      if (!target) return

      event.preventDefault()
      history.pushState(null, '', href)

      const offset = navScrollOffset()
      const top = target.getBoundingClientRect().top + lenis.scroll + offset
      const distance = top - lenis.scroll

      lenis.scrollTo(target, {
        offset,
        duration: anchorDuration(distance),
        easing: easeOutCubic,
      })
    }

    document.addEventListener('click', onAnchorClick)

    let lastWidth = window.innerWidth
    const refresh = () => requestScrollRefresh()
    const onResize = () => {
      // Mobile address-bar show/hide only changes height; re-measuring then
      // makes pinned/scrubbed sections jump mid-scroll.
      const width = window.innerWidth
      if (coarse.matches && width === lastWidth) return
      lastWidth = width
      requestScrollRefresh(180)
    }

    refresh()
    window.addEventListener('resize', onResize, { passive: true })
    window.addEventListener('load', refresh)
    document.fonts?.ready?.then?.(refresh)

    window.__lenis = lenis

    return () => {
      touchIo?.disconnect()
      window.removeEventListener('resize', onResize)
      window.removeEventListener('load', refresh)
      document.removeEventListener('click', onAnchorClick)
      gsap.ticker.remove(ticker)
      lenis.destroy()
      delete window.__lenis
    }
  }, [])
}
