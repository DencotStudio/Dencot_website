import { useEffect, useRef } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { requestScrollRefresh } from '../lib/refreshScroll'

gsap.registerPlugin(ScrollTrigger)

export default function Built() {
  const sectionRef = useRef(null)
  const stageRef = useRef(null)
  const deviceRef = useRef(null)
  const shotRef = useRef(null)

  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.fromTo(
        deviceRef.current,
        {
          y: 160,
          rotateX: 28,
          scale: 0.82,
          opacity: 0.35,
          transformPerspective: 1800,
          transformOrigin: '50% 0%',
          force3D: true,
        },
        {
          y: 0,
          rotateX: 0,
          scale: 1,
          opacity: 1,
          ease: 'none',
          force3D: true,
          scrollTrigger: {
            trigger: stageRef.current,
            start: 'top 90%',
            end: 'top 34%',
            scrub: 0.65,
            invalidateOnRefresh: true,
          },
        },
      )

      gsap.fromTo(
        shotRef.current,
        { yPercent: 0, force3D: true },
        {
          yPercent: -34,
          ease: 'none',
          force3D: true,
          scrollTrigger: {
            trigger: sectionRef.current,
            start: 'top 58%',
            end: 'bottom top',
            scrub: 0.65,
            invalidateOnRefresh: true,
          },
        },
      )
    }, sectionRef)

    const refresh = () => requestScrollRefresh(0)
    const img = shotRef.current
    if (img && !img.complete) {
      img.addEventListener('load', refresh, { once: true })
    }
    requestScrollRefresh(200)

    return () => {
      img?.removeEventListener('load', refresh)
      ctx.revert()
    }
  }, [])

  return (
    <section className="built" id="built" ref={sectionRef}>
      <div className="built-head">
        <span className="chip glass liquid-glass-soft">
          <i className="dot" />
          Featured look · Jewellery content
        </span>
        <h2 className="display reveal-lines">
          <span className="line">
            <span className="line-in">
              Built <span className="chrome">like this.</span>
            </span>
          </span>
        </h2>
      </div>

      <div className="built-stage" ref={stageRef}>
        <a className="device glass liquid-glass-soft built-device" href="#work" ref={deviceRef}>
          <div className="device-bar">
            <span className="lights">
              <i />
              <i />
              <i />
            </span>
            <span className="url glass">
              <em>https://</em>dencot.studio
            </span>
            <span className="bar-end" />
          </div>
          <div className="device-screen built-screen">
            <img
              ref={shotRef}
              className="built-shot"
              src="/images/built.jpg"
              alt="Placeholder preview of DENCOT-style brand content inside a browser window"
              width="1440"
              height="2400"
            />
          </div>
        </a>
      </div>

      <p className="built-sub fade-up">
        Premium brand presence for jewellery, retail and growing businesses:
        strategy, content and campaigns in one clear direction.
      </p>
    </section>
  )
}
