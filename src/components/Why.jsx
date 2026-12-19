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
    const headerBottom = () => {
      if (!stickyEl) return 0
      const top = parseFloat(getComputedStyle(stickyEl).top) || 0
      return top + stickyEl.offsetHeight
    }

    const isStacked = () => window.matchMedia('(max-width: 1100px)').matches
    const isTouch = window.matchMedia('(hover: none) and (pointer: coarse)').matches

    // Desktop: heading sits beside the cards. Narrow screens: heading is
    // pinned on top; the counter advances as each card reaches the line
    // just under it (first card = 01, last card = 04).
    const start = () => (isStacked() ? `top ${Math.round(headerBottom() + 28)}px` : 'top 55%')
    const end = () => {
      if (!isStacked()) return 'bottom 55%'
      const last = steps[maxIndex]
      const line = Math.round(headerBottom() + 28)
      const offset = last ? last.offsetTop - stepsEl.offsetTop : 0
      return `top+=${offset} ${line}px`
    }

    const onUpdate = (self) => {
      const index = Math.min(
        maxIndex,
        Math.max(0, Math.round(self.progress * maxIndex)),
      )
      setActive(index)
      const width = ((self.progress * maxIndex + 1) / whyTiles.length) * 100
      progress.style.transform = `scaleX(${Math.min(1, Math.max(0.15, width / 100))})`
    }

    let stopFollow = () => {}

    const ctx = gsap.context(() => {
      if (!isTouch) {
        gsap.fromTo(
          reel,
          { y: 0 },
          {
            y: () => -itemHeight() * maxIndex,
            ease: 'none',
            immediateRender: false,
            force3D: true,
            scrollTrigger: {
              trigger: stepsEl,
              start,
              end,
              scrub: 0.65,
              invalidateOnRefresh: true,
              onUpdate,
            },
          },
        )
        return
      }

      // Touch: native scroll reports positions unevenly, and a scrub restarts
      // its ease-out on every report, so the reel pulses. Same range and
      // ~0.65s catch-up, but followed by a critically damped spring: uneven
      // reports change its acceleration, never its speed, so motion stays even.
      const OMEGA = 7.5
      let target = 0
      let current = 0
      let velocity = 0
      let distance = 0
      let running = false
      const setY = gsap.quickSetter(reel, 'y', 'px')
      gsap.set(reel, { y: 0, force3D: true })

      const tick = (_time, deltaMs) => {
        let remaining = Math.min(0.1, deltaMs / 1000)
        while (remaining > 0) {
          const dt = Math.min(remaining, 1 / 120)
          velocity += (OMEGA * OMEGA * (target - current) - 2 * OMEGA * velocity) * dt
          current += velocity * dt
          remaining -= dt
        }
        if (Math.abs(target - current) < 0.0004 && Math.abs(velocity) < 0.002) {
          current = target
          velocity = 0
          gsap.ticker.remove(tick)
          running = false
        }
        if (!distance) distance = itemHeight() * maxIndex
        setY(-distance * current)
      }
      const follow = () => {
        if (running) return
        running = true
        gsap.ticker.add(tick)
      }
      stopFollow = () => {
        gsap.ticker.remove(tick)
        running = false
      }

      ScrollTrigger.create({
        trigger: stepsEl,
        start,
        end,
        invalidateOnRefresh: true,
        onUpdate: (self) => {
          target = self.progress
          follow()
          onUpdate(self)
        },
        onRefresh: (self) => {
          distance = itemHeight() * maxIndex
          target = self.progress
          current = target
          velocity = 0
          setY(-distance * current)
        },
      })
    }, section)

    requestScrollRefresh(180)

    return () => {
      stopFollow()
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
