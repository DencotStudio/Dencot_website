import { brand } from '../data/content'

export default function FloatBar({ onEnquire }) {
  return (
    <div className="float-bar glass liquid-glass-soft">
      <button type="button" className="live" onClick={onEnquire}>
        <i />
        <span>Enquire</span>
      </button>
      <a
        className="round"
        href={brand.whatsapp}
        target="_blank"
        rel="noreferrer"
        aria-label="WhatsApp DENCOT"
      >
        <svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path d="M20.5 3.5A11 11 0 0 0 3.3 17.7L2 22l4.4-1.2A11 11 0 1 0 20.5 3.5zm-8.5 17a9 9 0 0 1-4.6-1.3l-.3-.2-2.7.7.7-2.6-.2-.3a9 9 0 1 1 7.1 3.7zm5-6.7c-.3-.1-1.6-.8-1.9-.9s-.4-.1-.6.1-.7.9-.8 1-.3.2-.6.1a7.4 7.4 0 0 1-2.2-1.4 8.2 8.2 0 0 1-1.5-1.9c-.2-.3 0-.4.1-.6l.4-.5.3-.4c.1-.2 0-.3 0-.5l-.9-2.1c-.2-.6-.5-.5-.6-.5h-.5c-.2 0-.5.1-.7.3s-1 1-1 2.4 1 2.8 1.2 3a12.3 12.3 0 0 0 4.7 4.1c1.7.7 2.1.6 2.5.5s1.3-.5 1.5-1 .2-.9.1-1-.2-.2-.5-.3z" />
        </svg>
      </a>
      <button type="button" className="round" onClick={onEnquire} aria-label="Open enquiry form">
        <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <path d="M21 15a4 4 0 0 1-4 4H8l-5 3V7a4 4 0 0 1 4-4h10a4 4 0 0 1 4 4z" />
        </svg>
      </button>
    </div>
  )
}
