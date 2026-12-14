import { useEffect } from 'react'
import Lenis from 'lenis'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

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
      autoRefreshEvents: 'visibilitychange,DOMContentLoaded,load',
    })

    const lenis = new Lenis({
      lerp: 0.068,
      smoothWheel: true,
      wheelMultiplier: 0.82,
      touchMultiplier: 1,
      syncTouch: false,
      syncTouchLerp: 0.075,
      autoResize: true,
      overscroll: false,
    })

    lenis.on('scroll', ScrollTrigger.update)

    const ticker = (time) => {
      lenis.raf(time * 1000)
    }
    gsap.ticker.add(ticker)
    gsap.ticker.lagSmoothing(0)
    gsap.ticker.fps(60)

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

    let resizeTimer = 0
    const refresh = () => ScrollTrigger.refresh()
    const onResize = () => {
      window.clearTimeout(resizeTimer)
      resizeTimer = window.setTimeout(refresh, 180)
    }

    const bootTimers = [80, 400].map((ms) => window.setTimeout(refresh, ms))
    window.addEventListener('resize', onResize, { passive: true })
    document.fonts?.ready?.then?.(refresh)

    window.__lenis = lenis

    return () => {
      bootTimers.forEach((id) => window.clearTimeout(id))
      window.clearTimeout(resizeTimer)
      window.removeEventListener('resize', onResize)
      document.removeEventListener('click', onAnchorClick)
      gsap.ticker.remove(ticker)
      lenis.destroy()
      delete window.__lenis
    }
  }, [])
}
