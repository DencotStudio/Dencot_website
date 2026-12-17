import { useEffect, useRef } from 'react'
import gsap from 'gsap'
import { brand } from '../data/content'

export default function Hero({ onEnquire }) {
  const rootRef = useRef(null)

  useEffect(() => {
    const root = rootRef.current
    if (!root) return undefined

    let ctx
    let cancelled = false

    const play = () => {
      if (cancelled) return
      root.classList.add('is-ready')

      const chip = root.querySelector('.hero-chip')
      const lines = root.querySelectorAll('.hero-title .line-in')
      const sub = root.querySelector('.hero-sub')
      const ctas = root.querySelector('.hero-ctas')
      const proof = root.querySelector('.hero-proof')

      ctx = gsap.context(() => {
        gsap.set(chip, { opacity: 0, y: 18, force3D: true })
        gsap.set(lines, { y: '110%', force3D: true })
        gsap.set([sub, ctas, proof], { opacity: 0, y: 28, force3D: true })

        const tl = gsap.timeline({
          defaults: { ease: 'power2.out', force3D: true },
          delay: 0.08,
        })

        tl.to(chip, {
          opacity: 1,
          y: 0,
          duration: 0.8,
        })
          .to(
            lines[0],
            {
              y: '0%',
              duration: 1,
            },
            '-=0.28',
          )
          .to(
            lines[1],
            {
              y: '0%',
              duration: 1,
            },
            '-=0.7',
          )
          .to(
            sub,
            {
              opacity: 1,
              y: 0,
              duration: 0.85,
            },
            '-=0.5',
          )
          .to(
            ctas,
            {
              opacity: 1,
              y: 0,
              duration: 0.8,
            },
            '-=0.6',
          )
          .to(
            proof,
            {
              opacity: 1,
              y: 0,
              duration: 0.75,
            },
            '-=0.55',
          )
      }, root)
    }

    const photo = new Image()
    photo.src = '/images/hero.jpg'
    const decoded = photo.decode ? photo.decode().catch(() => {}) : Promise.resolve()
    const fonts = document.fonts?.ready ?? Promise.resolve()

    Promise.all([decoded, fonts]).then(play)

    return () => {
      cancelled = true
      ctx?.revert()
      root.classList.remove('is-ready')
    }
  }, [])

  return (
    <section className="hero" id="top" ref={rootRef}>
      <div className="hero-media" aria-hidden="true" />
      <div className="hero-shade" aria-hidden="true" />
      <div className="hero-inner">
        <span className="chip glass liquid-glass-soft hero-chip">
          <i className="dot" />
          {brand.tagline}
        </span>
        <h1 className="hero-title reveal-lines" data-manual-reveal>
          <span className="line">
            <span className="line-in">
              <span className="chrome">Ordinary isn&apos;t our style.</span>
            </span>
          </span>
          <span className="line">
            <span className="line-in">
              <span className="chrome">Neither is your brand.</span>
            </span>
          </span>
        </h1>
        <p className="hero-sub">
          Strategy. Creativity. Content. Marketing. We help businesses transform
          their identity, strengthen their presence and grow.
        </p>
        <div className="hero-ctas">
          <a className="btn btn-solid" href="#work">
            <span>Explore Our Work</span>
          </a>
          <button type="button" className="btn btn-glass glass liquid-glass-soft" onClick={onEnquire}>
            <span>Let’s Talk</span>
          </button>
        </div>
        <ul className="hero-proof">
          <li>Branding</li>
          <li>Content</li>
          <li>Marketing</li>
        </ul>
      </div>
    </section>
  )
}
