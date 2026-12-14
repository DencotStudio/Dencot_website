import { useState } from 'react'
import { brand } from '../data/content'
import BrandLogo from './BrandLogo'
import { sendEnquiry } from '../lib/sendEnquiry'

const initial = {
  name: '',
  business: '',
  phone: '',
  email: '',
  details: '',
}

export default function Contact({ onEnquire }) {
  const [form, setForm] = useState(initial)
  const [sent, setSent] = useState(false)
  const [sending, setSending] = useState(false)
  const [error, setError] = useState('')

  const update = (key) => (e) => setForm({ ...form, [key]: e.target.value })

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    setSending(true)
    try {
      await sendEnquiry(form)
      setSent(true)
    } catch (err) {
      setError(err.message || 'Something went wrong. Please try again.')
    } finally {
      setSending(false)
    }
  }

  return (
    <section className="cta" id="contact">
      <div className="cta-stage glass liquid-glass-soft">
        <div className="cta-inner">
          <h2 className="cta-title reveal-lines">
            <span className="line">
              <span className="line-in">Ready to strengthen</span>
            </span>
            <span className="line">
              <span className="line-in">
                your brand <span className="chrome">presence?</span>
              </span>
            </span>
          </h2>
          <p className="lede fade-up">
            Tell us what you need. Reach DENCOT on WhatsApp, email, or through the
            short enquiry form below.
          </p>
          <div className="cta-actions fade-up">
            <button type="button" className="btn btn-solid" onClick={onEnquire}>
              <span>Let’s Talk</span>
            </button>
            <a
              className="btn btn-glass glass liquid-glass-soft"
              href={brand.whatsapp}
              target="_blank"
              rel="noreferrer"
            >
              <span>Message on WhatsApp</span>
            </a>
          </div>
        </div>
      </div>

      <div className="cta-inner" style={{ marginTop: '6vh' }}>
        <div className="contact-grid fade-up" style={{ textAlign: 'left' }}>
          <div className="contact-card glass liquid-glass-soft">
            <BrandLogo short imgSize={40} />
            <div>
              <div className="label">WhatsApp</div>
              <a href={brand.whatsapp} target="_blank" rel="noreferrer">
                {brand.phone}
              </a>
            </div>
            <div>
              <div className="label">Email</div>
              <a href={`mailto:${brand.email}`}>{brand.email}</a>
            </div>
            <div>
              <div className="label">Instagram</div>
              <a href={brand.instagram} target="_blank" rel="noreferrer">
                {brand.instagramHandle}
              </a>
            </div>
            <div>
              <div className="label">Studio</div>
              <span style={{ color: 'var(--ink-2)', fontSize: 15 }}>
                {brand.location}
              </span>
            </div>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 8 }}>
              <a className="btn btn-solid btn-sm" href={brand.whatsapp} target="_blank" rel="noreferrer">
                <span>WhatsApp DENCOT</span>
              </a>
            </div>
          </div>

          {sent ? (
            <div className="enquiry-success glass liquid-glass-soft">
              <h3>Enquiry sent</h3>
              <p className="lede" style={{ margin: '0 auto' }}>
                Thanks — your message went to {brand.email}. We’ll reply soon.
                Prefer a quicker reply?{' '}
                <a href={brand.whatsapp} target="_blank" rel="noreferrer">
                  WhatsApp us
                </a>
                .
              </p>
            </div>
          ) : (
            <form className="enquiry-form glass liquid-glass-soft contact-card" onSubmit={submit}>
              <div className="row-2">
                <label>
                  Name
                  <input
                    required
                    value={form.name}
                    onChange={update('name')}
                    placeholder="Your name"
                    disabled={sending}
                  />
                </label>
                <label>
                  Business name
                  <input
                    required
                    value={form.business}
                    onChange={update('business')}
                    placeholder="Your business"
                    disabled={sending}
                  />
                </label>
              </div>
              <div className="row-2">
                <label>
                  Phone
                  <input
                    required
                    value={form.phone}
                    onChange={update('phone')}
                    placeholder="Phone number"
                    disabled={sending}
                  />
                </label>
                <label>
                  Email
                  <input
                    required
                    type="email"
                    value={form.email}
                    onChange={update('email')}
                    placeholder="you@business.com"
                    disabled={sending}
                  />
                </label>
              </div>
              <label>
                Project details
                <textarea
                  required
                  value={form.details}
                  onChange={update('details')}
                  placeholder="Tell us about your brand and what you need help with"
                  disabled={sending}
                />
              </label>
              {error ? (
                <p className="form-error" role="alert">
                  {error}
                </p>
              ) : null}
              <button type="submit" className="btn btn-solid" disabled={sending}>
                <span>{sending ? 'Sending…' : 'Send enquiry'}</span>
              </button>
            </form>
          )}
        </div>
      </div>
    </section>
  )
}
