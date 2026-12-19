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

    const count = whyTiles.length
    const steps = [...stepsEl.querySelectorAll('.why-step')]
    let active = -1

    // The reel and bar glide to the new value through CSS transitions, so the
    // roll stays smooth however unevenly scroll events arrive (touch scroll).
    const setActive = (index) => {
      if (index === active) return
      steps.forEach((step, i) => step.classList.toggle('active', i === index))
      reel.style.transform = `translate3d(0, ${(-100 * index) / count}%, 0)`
      progress.style.transform = `scaleX(${(index + 1) / count})`
      active = index
    }

    setActive(0)

    const stickyEl = section.querySelector('.process-sticky')
    const headerBottom = () => {
      if (!stickyEl) return 0
      const top = parseFloat(getComputedStyle(stickyEl).top) || 0
      return top + stickyEl.offsetHeight
    }

    const isStacked = () => window.matchMedia('(max-width: 1100px)').matches

    // Desktop: a card is active while it crosses 62% of the viewport. Narrow
    // screens: the heading is pinned on top, so the line sits just under it.
    const line = () => (isStacked() ? `${Math.round(headerBottom() + 28)}px` : '62%')

    const ctx = gsap.context(() => {
      steps.forEach((step, i) => {
        ScrollTrigger.create({
          trigger: step,
          start: () => `top ${line()}`,
          end: () => `bottom ${line()}`,
          invalidateOnRefresh: true,
          onToggle: (self) => {
            if (self.isActive) setActive(i)
          },
        })
      })
    }, section)

    requestScrollRefresh(180)

    return () => {
      ctx.revert()
      steps.forEach((step) => step.classList.remove('active'))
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
