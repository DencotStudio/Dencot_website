import { proofStats } from '../data/content'

export default function Proof() {
  return (
    <section className="proof" id="proof">
      <div className="proof-ghost" aria-hidden="true">
        450+
      </div>
      <div className="proof-copy">
        <p className="proof-lead fade-up">
          450+ websites built. <span className="chrome">UK-wide.</span>
        </p>
        <p className="proof-body fade-up">
          Coaches, clinics, trades, services, e-commerce. Fully bespoke when the
          project demands it. AI-accelerated when speed matters.
        </p>
        <p className="proof-body fade-up" style={{ marginTop: 12 }}>
          Two lanes. Both bespoke.
        </p>
      </div>
      <div className="proof-grid">
        {proofStats.map((stat) => (
          <article className="proof-card fade-up" key={stat.label}>
            <div className="value">{stat.value}</div>
            <div className="label">{stat.label}</div>
            <p className="body">{stat.body}</p>
          </article>
        ))}
      </div>
    </section>
  )
}
