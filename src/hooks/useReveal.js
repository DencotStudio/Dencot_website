import { useEffect } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { requestScrollRefresh } from '../lib/refreshScroll'

gsap.registerPlugin(ScrollTrigger)

export function useReveal() {
  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.utils.toArray('.fade-up').forEach((el) => {
        ScrollTrigger.create({
          trigger: el,
          start: 'top 92%',
          once: true,
          onEnter: () => el.classList.add('in'),
        })
      })

      gsap.utils.toArray('.reveal-lines:not([data-manual-reveal])').forEach((el) => {
        ScrollTrigger.create({
          trigger: el,
          start: 'top 90%',
          once: true,
          onEnter: () => el.classList.add('in'),
        })
      })

      gsap.utils.toArray('.g-underline').forEach((el) => {
        ScrollTrigger.create({
          trigger: el,
          start: 'top 84%',
          once: true,
          onEnter: () => el.classList.add('on'),
        })
      })

      // One scrubbed progress pass per block (smoother than N triggers)
      gsap.utils.toArray('[data-scrub-words]').forEach((block) => {
        const words = [...block.querySelectorAll('.w')]
        if (!words.length) return
        let prevLit = -1

        ScrollTrigger.create({
          trigger: block,
          start: 'top 78%',
          end: 'top 42%',
          scrub: 0.55,
          onUpdate: (self) => {
            const count = words.length
            const lit = Math.floor(self.progress * count + 0.001)
            if (lit === prevLit) return
            if (lit > prevLit) {
              for (let i = prevLit + 1; i <= lit && i < count; i++) {
                words[i].classList.add('on')
              }
            } else {
              for (let i = lit + 1; i <= prevLit && i < count; i++) {
                words[i].classList.remove('on')
              }
            }
            prevLit = lit
          },
        })
      })
    })

    requestAnimationFrame(() => requestScrollRefresh(0))

    return () => ctx.revert()
  }, [])
}
