import { useEffect, useState } from 'react'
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

export default function EnquiryModal({ open, onClose }) {
  const [form, setForm] = useState(initial)
  const [sent, setSent] = useState(false)
  const [sending, setSending] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!open) return undefined
    const onKey = (e) => {
      if (e.key === 'Escape') onClose()
    }
    document.body.style.overflow = 'hidden'
    window.__lenis?.stop()
    window.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = ''
      window.__lenis?.start()
      window.removeEventListener('keydown', onKey)
    }
  }, [open, onClose])

  useEffect(() => {
    if (open) {
      setForm(initial)
      setSent(false)
      setSending(false)
      setError('')
    }
  }, [open])

  if (!open) return null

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
    <div className="modal-root" role="dialog" aria-modal="true" aria-label="Enquire with DENCOT" data-lenis-prevent>
      <div className="modal-backdrop" onClick={onClose} />
      <div className="modal glass">
        <div className="modal-head">
          <div>
            <h3>Let’s talk about your brand</h3>
            <p>Short enquiry. No pressure. Clear next step.</p>
          </div>
          <button type="button" className="round" onClick={onClose} aria-label="Close">
            ✕
          </button>
        </div>
        <div className="modal-progress">
          <i style={{ width: sent ? '100%' : '40%' }} />
        </div>

        <div className="modal-body" data-lenis-prevent>
          {sent ? (
            <>
              <h4>Thank you.</h4>
              <p>
                Your enquiry was sent to {brand.email}. We’ll get back to you
                soon. You can also message us on WhatsApp.
              </p>
              <div style={{ display: 'flex', gap: 10, marginTop: 24, flexWrap: 'wrap' }}>
                <a className="btn btn-solid" href={brand.whatsapp} target="_blank" rel="noreferrer">
                  <span>WhatsApp DENCOT</span>
                </a>
                <button type="button" className="btn btn-glass" onClick={onClose}>
                  <span>Close</span>
                </button>
              </div>
            </>
          ) : (
            <>
              <div className="modal-step">
                <BrandLogo short imgSize={36} />
                <span>Enquiry</span>
              </div>
              <h4>Tell us what you need.</h4>
              <p>We’ll review your note and get back with a clear next step.</p>
              <form className="enquiry-form" style={{ marginTop: 22 }} onSubmit={submit}>
                <div className="row-2">
                  <label>
                    Name
                    <input required value={form.name} onChange={update('name')} disabled={sending} />
                  </label>
                  <label>
                    Business name
                    <input
                      required
                      value={form.business}
                      onChange={update('business')}
                      disabled={sending}
                    />
                  </label>
                </div>
                <div className="row-2">
                  <label>
                    Phone
                    <input required value={form.phone} onChange={update('phone')} disabled={sending} />
                  </label>
                  <label>
                    Email
                    <input
                      required
                      type="email"
                      value={form.email}
                      onChange={update('email')}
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
            </>
          )}
        </div>

        <div className="modal-foot">
          <span>Prefer WhatsApp?</span>
          <a href={brand.whatsapp} target="_blank" rel="noreferrer">
            Message {brand.phone} →
          </a>
        </div>
      </div>
    </div>
  )
}
