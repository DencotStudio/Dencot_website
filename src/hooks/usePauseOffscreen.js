import { useEffect } from 'react'

/** Pauses CSS animations on `selector` descendants while the root is offscreen. */
export function usePauseOffscreen(rootRef, selector = '[data-marquee]') {
  useEffect(() => {
    const root = rootRef.current
    if (!root) return undefined

    const targets = root.querySelectorAll(selector)
    if (!targets.length) return undefined

    const io = new IntersectionObserver(
      ([entry]) => {
        const paused = !entry.isIntersecting
        targets.forEach((el) => {
          el.classList.toggle('is-offscreen', paused)
        })
      },
      { rootMargin: '10% 0px', threshold: 0 },
    )

    io.observe(root)
    return () => io.disconnect()
  }, [rootRef, selector])
}
