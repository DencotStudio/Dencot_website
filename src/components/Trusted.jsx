import { useRef } from 'react'
import { audiences } from '../data/content'
import { usePauseOffscreen } from '../hooks/usePauseOffscreen'

function MarqueeRow({ names, reverse = false }) {
  const items = [...names, ...names]
  return (
    <div className={`marquee-row ${reverse ? 'reverse' : ''}`}>
      <div className="marquee-track">
        {items.map((name, i) => (
          <span key={`${name}-${i}`} style={{ display: 'contents' }}>
            <span className="name">{name}</span>
            <i className="sep" aria-hidden="true" />
          </span>
        ))}
      </div>
    </div>
  )
}

export default function Trusted() {
  const rootRef = useRef(null)
  usePauseOffscreen(rootRef)

  return (
    <section className="trusted" id="focus" ref={rootRef}>
      <p className="trusted-label fade-up">
        Built for brands that want to be <span className="chrome">seen</span>
      </p>
      <div className="marquee" data-marquee>
        <MarqueeRow names={audiences} />
        <MarqueeRow names={[...audiences].reverse()} reverse />
      </div>
    </section>
  )
}
