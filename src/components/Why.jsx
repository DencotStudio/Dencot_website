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
    const indexFor = (progressValue) =>
      Math.min(maxIndex, Math.max(0, Math.round(progressValue * maxIndex)))
    const barScale = (progressValue) =>
      Math.min(1, Math.max(0.15, (progressValue * maxIndex + 1) / whyTiles.length))

    const mm = gsap.matchMedia(section)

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
              progress.style.transform = `scaleX(${barScale(self.progress)})`
            },
          },
        },
      )
    })

    // Narrow screens: heading is pinned on top. Touch scrolling arrives in
    // uneven bursts, so a scrubbed reel stutters between digits; instead roll
    // to each whole number with an eased tween as each card reaches the line
    // just under the heading (first card = 01, last card = 04).
    mm.add('(max-width: 1100px)', () => {
      const rollTo = gsap.quickTo(reel, 'y', { duration: 0.7, ease: 'power3.out' })
      const barTo = gsap.quickTo(progress, 'scaleX', { duration: 0.6, ease: 'power2.out' })
      let shown = -1

      const sync = (self) => {
        const index = indexFor(self.progress)
        setActive(index)
        if (index !== shown) {
          shown = index
          rollTo(-itemHeight() * index)
        }
        barTo(barScale(self.progress))
      }

      ScrollTrigger.create({
        trigger: stepsEl,
        start: () => `top ${Math.round(headerBottom() + 28)}px`,
        end: () => {
          const last = steps[maxIndex]
          const line = Math.round(headerBottom() + 28)
          const offset = last ? last.offsetTop - stepsEl.offsetTop : 0
          return `top+=${offset} ${line}px`
        },
        invalidateOnRefresh: true,
        onUpdate: sync,
        onRefresh: (self) => {
          shown = -1
          sync(self)
        },
      })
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
