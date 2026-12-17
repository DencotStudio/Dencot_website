import { useRef } from 'react'
import { clientStats, reviews } from '../data/content'
import { usePauseOffscreen } from '../hooks/usePauseOffscreen'

function ReviewCard({ review }) {
  return (
    <figure className="voice-card">
      <blockquote>{review.quote}</blockquote>
      <figcaption>
        <span className="voice-name">{review.name}</span>
        <span className="voice-role">{review.role}</span>
      </figcaption>
    </figure>
  )
}

function ReviewTrack() {
  const items = [...reviews, ...reviews]
  return (
    <div className="voices-track" aria-hidden="true">
      {items.map((review, i) => (
        <ReviewCard key={`${review.name}-${i}`} review={review} />
      ))}
    </div>
  )
}

export default function Testimonials() {
  const rootRef = useRef(null)
  usePauseOffscreen(rootRef)

  return (
    <section
      className="voices"
      id="voices"
      aria-labelledby="voices-heading"
      ref={rootRef}
    >
      <div className="voices-head wrap">
        <p className="voices-eyebrow fade-up">
          <i className="dot" />
          Client voices
        </p>
        <h2 className="display voices-title reveal-lines" id="voices-heading">
          <span className="line">
            <span className="line-in">
              Work that holds up with{' '}
              <span className="chrome">real brands.</span>
            </span>
          </span>
        </h2>
        <p className="lede fade-up voices-lede">
          Studios, shops and local businesses across Mumbai and beyond —
          creative work that shows up where customers actually look.
        </p>

        <div className="voices-stats fade-up" role="list">
          {clientStats.map((stat) => (
            <div className="voices-stat" role="listitem" key={stat.label}>
              <span className="voices-stat-value">{stat.value}</span>
              <span className="voices-stat-label">{stat.label}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="voices-marquee" data-marquee>
        <p className="voices-marquee-label wrap fade-up">
          What clients say
        </p>
        <div className="voices-viewport">
          <ReviewTrack />
        </div>
        <ul className="sr-only">
          {reviews.map((review) => (
            <li key={review.name}>
              {review.name}, {review.role}: {review.quote}
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
