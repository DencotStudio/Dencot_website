import { brand } from '../data/content'

export default function CTA({ onBook }) {
  return (
    <section className="cta" id="cta">
      <div className="cta-inner">
        <h2 className="cta-title reveal-lines">
          <span className="line">
            <span className="line-in">Ready to stop losing</span>
          </span>
          <span className="line">
            <span className="line-in">
              clients to better <span className="chrome">websites?</span>
            </span>
          </span>
        </h2>
        <p className="lede fade-up">
          Book a free 20-minute call. No pressure, no jargon. Just an honest
          conversation about what your business actually needs to grow online.
        </p>
        <div className="cta-actions fade-up">
          <button type="button" className="btn btn-solid" onClick={onBook}>
            <span>Book a FREE Call</span>
          </button>
          <a className="btn btn-glass glass" href={brand.whatsapp} target="_blank" rel="noreferrer">
            <span>Message on WhatsApp</span>
          </a>
        </div>
        <p className="cta-alt fade-up">
          Prefer email?
          <a href={`mailto:${brand.email}`}>{brand.email}</a>
        </p>
      </div>
    </section>
  )
}
