import { useEffect, useRef } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { requestScrollRefresh } from '../lib/refreshScroll'
import { whyTiles } from '../data/content'

gsap.registerPlugin(ScrollTrigger)

export default function Why() {
  const sectionRef = useRef(null)
  const stickyRef = useRef(null)
  const stepsRef = useRef(null)
  const reelRef = useRef(null)
  const progressRef = useRef(null)

  useEffect(() => {
    const section = sectionRef.current
    const stickyEl = stickyRef.current
    const stepsEl = stepsRef.current
    const reel = reelRef.current
    const progress = progressRef.current
    if (!section || !stickyEl || !stepsEl || !reel || !progress) return undefined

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

    const itemHeight = () =>
      reel.children[0]?.getBoundingClientRect().height ||
      reel.children[0]?.offsetHeight ||
      0

    const snapDevicePx = gsap.utils.unitize((v) => {
      const dpr = window.devicePixelRatio || 1
      return Math.round(v * dpr) / dpr
    })

    const ctx = gsap.context(() => {
      gsap.fromTo(
        reel,
        { y: 0 },
        {
          y: () => -itemHeight() * maxIndex,
          ease: 'none',
          immediateRender: false,
          force3D: true,
          modifiers: { y: snapDevicePx },
          scrollTrigger: {
            trigger: stepsEl,
            start: 'top 55%',
            end: 'bottom 55%',
            scrub: 0.65,
            invalidateOnRefresh: true,
            onUpdate: (self) => {
              const index = Math.min(
                maxIndex,
                Math.max(0, Math.round(self.progress * maxIndex)),
              )
              setActive(index)
              const width = ((self.progress * maxIndex + 1) / whyTiles.length) * 100
              progress.style.transform = `scaleX(${Math.min(1, Math.max(0.15, width / 100))})`
            },
          },
        },
      )
    }, section)

    // Pin with position: fixed on stacked layouts instead of CSS sticky so the
    // header stays outside the scrolling layer and never subpixel-blurs mid-scroll.
    const mm = gsap.matchMedia()
    mm.add('(max-width: 1100px)', () => {
      const pinTop = () => {
        const navH =
          parseFloat(
            getComputedStyle(document.documentElement).getPropertyValue('--nav-h'),
          ) || 56
        return Math.round((navH + 16) / 8) * 8
      }

      ScrollTrigger.create({
        trigger: stickyEl,
        start: () => `top ${pinTop()}px`,
        endTrigger: stepsEl,
        end: () => `bottom ${pinTop() + stickyEl.offsetHeight}px`,
        pin: stickyEl,
        pinType: 'fixed',
        pinSpacing: false,
        anticipatePin: 1,
        invalidateOnRefresh: true,
      })
    })

    requestScrollRefresh()

    return () => {
      mm.revert()
      ctx.revert()
    }
  }, [])

  return (
    <section className="process why-process wrap" id="why" ref={sectionRef}>
      <div className="process-sticky" ref={stickyRef}>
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
