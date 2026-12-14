import { aboutPoints, brand, serviceCells } from '../data/content'

const statement = [
  ['Creative', 'partner.',],
  ['Clear', 'strategy.',],
  ['Content', 'that', 'supports', 'growth.'],
]

export default function Intro() {
  return (
    <section className="intro wrap" id="about">
      <div className="intro-grid">
        <h2 className="statement" data-scrub-words>
          {statement.map((group, gi) => (
            <span key={gi} className="g-block">
              {group.map((word, wi) => (
                <span key={wi}>
                  <span className="w">{word}</span>
                  {wi < group.length - 1 ? ' ' : ''}
                </span>
              ))}
              {gi < statement.length - 1 ? ' ' : ''}
            </span>
          ))}
        </h2>
        <div className="intro-side fade-up">
          <p className="lede">
            DENCOT Designing Studio helps businesses strengthen their brand and
            grow their presence through creative strategy, branding, content
            production and marketing, led by {brand.founder} from {brand.location}.
          </p>
          <div className="text-links">
            <a href="#services">Our services →</a>
            <a className="quiet" href="#contact">
              Get in touch →
            </a>
          </div>
        </div>
      </div>

      <div className="about-points" style={{ marginTop: '7vh', display: 'grid', gap: 18 }}>
        {aboutPoints.map((point) => (
          <article className="tile glass fade-up" key={point.title} style={{ minHeight: 'auto' }}>
            <div className="tile-no">{point.title}</div>
            <p style={{ marginTop: 12 }}>{point.body}</p>
          </article>
        ))}
      </div>

      <div className="cells glass">
        {serviceCells.map((cell) => (
          <a className="cell" href="#services" key={cell.label}>
            <span className="tag">{cell.tag}</span>
            <span className="cell-label">{cell.label}</span>
            <span className="cell-blurb">{cell.blurb}</span>
            <i className="arrow" aria-hidden="true" />
          </a>
        ))}
      </div>
    </section>
  )
}
