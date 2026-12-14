import { useEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { processSteps } from '../data/content'

gsap.registerPlugin(ScrollTrigger)

export default function Process() {
  const [active, setActive] = useState(0)
  const sectionRef = useRef(null)
  const reelRef = useRef(null)

  useEffect(() => {
    const ctx = gsap.context(() => {
      const steps = gsap.utils.toArray('.step')
      steps.forEach((step, i) => {
        ScrollTrigger.create({
          trigger: step,
          start: 'top 55%',
          end: 'bottom 45%',
          onEnter: () => setActive(i),
          onEnterBack: () => setActive(i),
        })
      })
    }, sectionRef)

    return () => ctx.revert()
  }, [])

  useEffect(() => {
    if (reelRef.current) {
      reelRef.current.style.transform = `translateY(${-active * 100}%)`
    }
  }, [active])

  return (
    <section className="process wrap" id="process" ref={sectionRef}>
      <div className="process-sticky">
        <h2 className="display reveal-lines">
          <span className="line">
            <span className="line-in">From brief to live site,</span>
          </span>
          <span className="line">
            <span className="line-in">
              in five clear <span className="chrome">steps.</span>
            </span>
          </span>
        </h2>
        <div className="step-counter" aria-hidden="true">
          <div className="step-reel" ref={reelRef}>
            {processSteps.map((step) => (
              <span key={step.no}>{step.no}</span>
            ))}
          </div>
        </div>
      </div>

      <ol className="steps">
        {processSteps.map((step, i) => (
          <li
            className={`step ${active === i ? 'active' : ''}`}
            key={step.no}
          >
            <div className="step-label">
              {step.no} {step.title}
            </div>
            <h3>{step.heading}</h3>
            <p>{step.body}</p>
          </li>
        ))}
      </ol>
    </section>
  )
}
