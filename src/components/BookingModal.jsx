import { useEffect, useMemo, useState } from 'react'
import { brand } from '../data/content'
import BrandLogo from './BrandLogo'

const TIMES = ['09:00', '09:30', '10:00', '10:30', '11:00', '11:30', '13:00', '14:00', '15:00', '16:00', '16:30', '17:00']

function daysInMonth(year, month) {
  return new Date(year, month + 1, 0).getDate()
}

function startWeekday(year, month) {
  const day = new Date(year, month, 1).getDay()
  return day === 0 ? 6 : day - 1
}

export default function BookingModal({ open, onClose }) {
  const now = new Date()
  const [step, setStep] = useState(1)
  const [year, setYear] = useState(now.getFullYear())
  const [month, setMonth] = useState(now.getMonth())
  const [selectedDay, setSelectedDay] = useState(null)
  const [selectedTime, setSelectedTime] = useState(null)
  const [form, setForm] = useState({ name: '', email: '', company: '', notes: '' })
  const [done, setDone] = useState(false)

  useEffect(() => {
    if (!open) return undefined
    const onKey = (e) => {
      if (e.key === 'Escape') onClose()
    }
    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = ''
      window.removeEventListener('keydown', onKey)
    }
  }, [open, onClose])

  useEffect(() => {
    if (open) {
      setStep(1)
      setSelectedDay(null)
      setSelectedTime(null)
      setDone(false)
    }
  }, [open])

  const monthLabel = useMemo(
    () =>
      new Date(year, month, 1).toLocaleString('en-GB', {
        month: 'long',
        year: 'numeric',
      }),
    [year, month],
  )

  const calendar = useMemo(() => {
    const total = daysInMonth(year, month)
    const offset = startWeekday(year, month)
    const cells = []
    for (let i = 0; i < offset; i += 1) cells.push(null)
    for (let d = 1; d <= total; d += 1) cells.push(d)
    return cells
  }, [year, month])

  const shiftMonth = (dir) => {
    const next = new Date(year, month + dir, 1)
    setYear(next.getFullYear())
    setMonth(next.getMonth())
    setSelectedDay(null)
  }

  const isPast = (day) => {
    if (!day) return true
    const date = new Date(year, month, day)
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    return date < today || date.getDay() === 0 || date.getDay() === 6
  }

  if (!open) return null

  const progress = done ? 100 : step === 1 ? 33 : step === 2 ? 66 : 100

  return (
    <div className="modal-root" role="dialog" aria-modal="true" aria-label="Book a discovery call">
      <div className="modal-backdrop" onClick={onClose} />
      <div className="modal glass">
        <div className="modal-head">
          <div>
            <h3>Book a FREE Discovery Call</h3>
            <p>20 minutes. No obligation. No jargon.</p>
          </div>
          <button type="button" className="round" onClick={onClose} aria-label="Close">
            ✕
          </button>
        </div>
        <div className="modal-progress">
          <i style={{ width: `${progress}%` }} />
        </div>

        <div className="modal-body">
          {done ? (
            <>
              <h4>You’re booked in.</h4>
              <p>
                Thanks {form.name || 'there'}. We’ll send a calendar invite to{' '}
                {form.email || 'your inbox'} shortly.
              </p>
              <button type="button" className="btn btn-solid" style={{ marginTop: 24 }} onClick={onClose}>
                <span>Close</span>
              </button>
            </>
          ) : (
            <>
              <div className="modal-step">
                <BrandLogo short imgSize={36} />
                <span>Step {step} of 3</span>
              </div>

              {step === 1 && (
                <>
                  <h4>Grab 20 minutes with the team.</h4>
                  <p>Free, no obligation, no jargon. Pick a day that works for you.</p>
                  <div className="tz-pill">Times shown in your local timezone</div>
                  <div className="cal-head">
                    <strong>{monthLabel}</strong>
                    <div className="cal-nav">
                      <button type="button" onClick={() => shiftMonth(-1)} aria-label="Previous month">
                        ‹
                      </button>
                      <button type="button" onClick={() => shiftMonth(1)} aria-label="Next month">
                        ›
                      </button>
                    </div>
                  </div>
                  <div className="cal-grid">
                    {['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'].map((d) => (
                      <div className="cal-dow" key={d}>
                        {d}
                      </div>
                    ))}
                    {calendar.map((day, i) => (
                      <button
                        type="button"
                        className={`cal-day ${selectedDay === day ? 'selected' : ''}`}
                        key={`${day}-${i}`}
                        disabled={isPast(day)}
                        onClick={() => {
                          setSelectedDay(day)
                          setStep(2)
                        }}
                      >
                        {day || ''}
                      </button>
                    ))}
                  </div>
                </>
              )}

              {step === 2 && (
                <>
                  <h4>Pick a time.</h4>
                  <p>
                    {selectedDay} {monthLabel}
                  </p>
                  <div className="time-grid">
                    {TIMES.map((time) => (
                      <button
                        type="button"
                        className={`time-slot ${selectedTime === time ? 'selected' : ''}`}
                        key={time}
                        onClick={() => {
                          setSelectedTime(time)
                          setStep(3)
                        }}
                      >
                        {time}
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    className="btn btn-glass"
                    style={{ marginTop: 18 }}
                    onClick={() => setStep(1)}
                  >
                    <span>Back to calendar</span>
                  </button>
                </>
              )}

              {step === 3 && (
                <>
                  <h4>Your details.</h4>
                  <p>
                    {selectedDay} {monthLabel} at {selectedTime}
                  </p>
                  <form
                    className="modal-form"
                    onSubmit={(e) => {
                      e.preventDefault()
                      setDone(true)
                    }}
                  >
                    <label>
                      Name
                      <input
                        required
                        value={form.name}
                        onChange={(e) => setForm({ ...form, name: e.target.value })}
                        placeholder="Alex Morgan"
                      />
                    </label>
                    <label>
                      Email
                      <input
                        required
                        type="email"
                        value={form.email}
                        onChange={(e) => setForm({ ...form, email: e.target.value })}
                        placeholder="alex@company.com"
                      />
                    </label>
                    <label>
                      Company
                      <input
                        value={form.company}
                        onChange={(e) => setForm({ ...form, company: e.target.value })}
                        placeholder="Your business"
                      />
                    </label>
                    <label>
                      What do you need?
                      <textarea
                        value={form.notes}
                        onChange={(e) => setForm({ ...form, notes: e.target.value })}
                        placeholder="Website, branding, SEO..."
                      />
                    </label>
                    <div style={{ display: 'flex', gap: 10, marginTop: 8 }}>
                      <button type="button" className="btn btn-glass" onClick={() => setStep(2)}>
                        <span>Back</span>
                      </button>
                      <button type="submit" className="btn btn-solid">
                        <span>Confirm booking</span>
                      </button>
                    </div>
                  </form>
                </>
              )}
            </>
          )}
        </div>

        <div className="modal-foot">
          <span>Don’t want to wait for a call?</span>
          <a href={`mailto:${brand.email}`}>Enquire today →</a>
        </div>
      </div>
    </div>
  )
}
