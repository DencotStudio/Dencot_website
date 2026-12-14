import { faqs } from '../data/content'

export default function FAQ() {
  return (
    <section className="faq wrap" id="faq">
      <h2 className="reveal-lines">
        <span className="line">
          <span className="line-in">Everything you</span>
        </span>
        <span className="line">
          <span className="line-in">
            need to <span className="chrome">know</span>
          </span>
        </span>
      </h2>
      <div className="faq-list">
        {faqs.map((item) => (
          <details className="qa glass" key={item.q}>
            <summary>
              {item.q}
              <i aria-hidden="true" />
            </summary>
            <div className="qa-body">{item.a}</div>
          </details>
        ))}
      </div>
    </section>
  )
}
