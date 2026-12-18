import { useEffect, useRef } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { whyTiles } from '../data/content'
import { requestScrollRefresh } from '../lib/refreshScroll'

gsap.registerPlugin(ScrollTrigger)

export default function Why() {
  const sectionRef = useRef(null)
  const stepsRef = useRef(null)
  const reelRef = useRef(null)
  const progressRef = useRef(null)

  useEffect(() => {
    const section = sectionRef.current
    const stepsEl = stepsRef.current
    const reel = reelRef.current
    const progress = progressRef.current
    if (!section || !stepsEl || !reel || !progress) return undefined

    const maxIndex = whyTiles.length - 1
    const steps = [...stepsEl.querySelectorAll('.why-step')]
    let active = 0

    const setActive = (index) => {
      if (index === active) return
      steps[active]?.classList.remove('active')
      steps[index]?.classList.add('active')
      active = index
    }

    steps[0]?.classList.add('active')

    const itemHeight = () => reel.children[0]?.offsetHeight || 0
    const stickyEl = section.querySelector('.process-sticky')
    const isStacked = () => window.matchMedia('(max-width: 1100px)').matches
    const headerBottom = () => {
      if (!stickyEl) return 0
      const top = parseFloat(getComputedStyle(stickyEl).top) || 0
      return top + stickyEl.offsetHeight
    }

    // The counter steps to whole numbers instead of scrubbing with scroll: a
    // scrubbed reel trails the finger on touch and can rest between digits.
    const showIndex = (index, immediate = false) => {
      const y = -itemHeight() * index
      const scale = (index + 1) / whyTiles.length
      if (immediate) {
        gsap.set(reel, { y, force3D: true })
        gsap.set(progress, { scaleX: scale })
        return
      }
      gsap.to(reel, { y, duration: 0.5, ease: 'power3.out', overwrite: true, force3D: true })
      gsap.to(progress, { scaleX: scale, duration: 0.5, ease: 'power3.out', overwrite: true })
    }

    const ctx = gsap.context(() => {
      ScrollTrigger.create({
        trigger: stepsEl,
        // Desktop: heading sits beside the cards. Narrow screens: heading is
        // pinned on top; the counter advances as each card reaches the line
        // just under it (first card = 01, last card = 04).
        start: () => (isStacked() ? `top ${Math.round(headerBottom() + 28)}px` : 'top 55%'),
        end: () => {
          if (!isStacked()) return 'bottom 55%'
          const last = steps[maxIndex]
          const line = Math.round(headerBottom() + 28)
          const offset = last ? last.offsetTop - stepsEl.offsetTop : 0
          return `top+=${offset} ${line}px`
        },
        invalidateOnRefresh: true,
        onUpdate: (self) => {
          const index = Math.min(maxIndex, Math.max(0, Math.round(self.progress * maxIndex)))
          if (index === active) return
          setActive(index)
          showIndex(index)
        },
        onRefresh: () => showIndex(active, true),
      })
    }, section)

    requestScrollRefresh(180)

    return () => {
      ctx.revert()
    }
  }, [])

  return (
    <section className="process why-process wrap" id="why" ref={sectionRef}>
      <div className="process-sticky">
        <p className="process-eyebrow">
          <i className="dot" />
          Why DENCOT
        </p>
        <h2 className="display why-heading">
          Why businesses
          <br />
          choose <span className="chrome">DENCOT.</span>
        </h2>
        <div className="step-counter" aria-hidden="true">
          <div className="step-reel" ref={reelRef}>
            {whyTiles.map((tile) => (
              <span key={tile.no}>{tile.no}</span>
            ))}
          </div>
        </div>
        <div className="step-progress" aria-hidden="true">
          <i ref={progressRef} style={{ transform: `scaleX(${1 / whyTiles.length})` }} />
        </div>
      </div>

      <ol className="steps" ref={stepsRef}>
        {whyTiles.map((tile) => (
          <li className="step why-step" key={tile.no}>
            <div className="step-label">{tile.label}</div>
            <h3>{tile.title}</h3>
            <p>{tile.body}</p>
          </li>
        ))}
      </ol>
    </section>
  )
}
