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

    const progressScale = (p) =>
      Math.min(1, Math.max(0.15, (p * maxIndex + 1) / whyTiles.length))
    const indexFor = (p) => Math.min(maxIndex, Math.max(0, Math.round(p * maxIndex)))

    const mm = gsap.matchMedia()

    // Desktop: heading sits beside the cards and the reel scrubs with scroll.
    mm.add('(min-width: 1101px)', () => {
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
            start: 'top 55%',
            end: 'bottom 55%',
            scrub: 0.65,
            invalidateOnRefresh: true,
            onUpdate: (self) => {
              setActive(indexFor(self.progress))
              progress.style.transform = `scaleX(${progressScale(self.progress)})`
            },
          },
        },
      )
    })

    // Narrow screens: heading is pinned on top and the counter rolls to each
    // number as its card reaches the line under it. Native touch scroll
    // delivers uneven updates, so the roll is a timed tween per step rather
    // than a scrub (a scrub stalls between digits and stutters on phones).
    mm.add('(max-width: 1100px)', () => {
      let shown = -1
      const rollTo = (index, immediate = false) => {
        if (index === shown && !immediate) return
        shown = index
        gsap.to(reel, {
          y: -itemHeight() * index,
          duration: immediate ? 0 : 0.7,
          ease: 'power3.out',
          force3D: true,
          overwrite: true,
        })
      }
      const barTo = gsap.quickTo(progress, 'scaleX', { duration: 0.45, ease: 'power2.out' })
      gsap.set(progress, { scaleX: progressScale(0), transformOrigin: 'left center' })

      ScrollTrigger.create({
        trigger: stepsEl,
        start: () => `top ${Math.round(headerBottom() + 28)}px`,
        end: () => {
          const last = steps[maxIndex]
          const line = Math.round(headerBottom() + 28)
          const offset = last ? last.offsetTop - stepsEl.offsetTop : 0
          return `top+=${offset} ${line}px`
        },
        onUpdate: (self) => {
          const index = indexFor(self.progress)
          setActive(index)
          rollTo(index)
          barTo(progressScale(self.progress))
        },
        onRefresh: (self) => {
          const index = indexFor(self.progress)
          setActive(index)
          rollTo(index, true)
          gsap.set(progress, { scaleX: progressScale(self.progress) })
        },
      })

      return () => gsap.set(reel, { clearProps: 'transform' })
    })

    requestScrollRefresh(180)

    return () => {
      mm.revert()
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
