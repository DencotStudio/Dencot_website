import { brand, footerCols } from '../data/content'
import BrandLogo from './BrandLogo'

export default function Footer() {
  return (
    <footer className="footer">
      <div className="foot-inner">
        <div className="foot-top">
          <div className="foot-brand">
            <BrandLogo href="#top" />
            <p className="foot-name">
              {brand.legal}
            </p>
            <p className="foot-line">
              Creative & brand growth partner. Strategy, creativity, content and
              marketing for businesses that want a stronger presence.
            </p>
            <div className="socials">
              <a
                className="round"
                href={brand.instagram}
                target="_blank"
                rel="noreferrer"
                aria-label="Instagram"
              >
                <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.7">
                  <rect x="3.5" y="3.5" width="17" height="17" rx="5" />
                  <circle cx="12" cy="12" r="4.2" />
                  <circle cx="17.2" cy="6.8" r="1" fill="currentColor" stroke="none" />
                </svg>
              </a>
              <a
                className="round"
                href={brand.whatsapp}
                target="_blank"
                rel="noreferrer"
                aria-label="WhatsApp"
              >
                <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="currentColor">
                  <path d="M12.04 2.2A9.8 9.8 0 0 0 2.2 12c0 1.73.45 3.4 1.3 4.88L2 22l5.28-1.45A9.8 9.8 0 0 0 21.8 12 9.8 9.8 0 0 0 12.04 2.2Zm0 17.7a7.9 7.9 0 0 1-4.02-1.1l-.29-.17-3.13.86.84-3.05-.19-.31a7.88 7.88 0 1 1 6.79 3.77Zm4.33-5.92c-.24-.12-1.4-.69-1.62-.77-.22-.08-.38-.12-.54.12-.16.24-.62.77-.76.93-.14.16-.28.18-.52.06-.24-.12-1.01-.37-1.93-1.19-.71-.64-1.19-1.42-1.33-1.66-.14-.24-.02-.37.1-.49.11-.11.24-.28.36-.42.12-.14.16-.24.24-.4.08-.16.04-.3-.02-.42-.06-.12-.54-1.3-.74-1.78-.2-.48-.4-.41-.54-.42h-.46c-.16 0-.42.06-.64.3-.22.24-.84.82-.84 2s.86 2.32.98 2.48c.12.16 1.69 2.58 4.1 3.62.57.25 1.02.4 1.37.51.58.18 1.1.16 1.52.1.46-.07 1.4-.57 1.6-1.12.2-.55.2-1.02.14-1.12-.06-.1-.22-.16-.46-.28Z" />
                </svg>
              </a>
              <a
                className="round"
                href={`mailto:${brand.email}`}
                aria-label="Email"
              >
                <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.7">
                  <rect x="3" y="5.5" width="18" height="13" rx="2.5" />
                  <path d="M4.5 8.2 12 13.2l7.5-5" />
                </svg>
              </a>
            </div>
            <div className="foot-contact">
              <a href={`mailto:${brand.email}`}>{brand.email}</a>
              <a href={`tel:${brand.phoneHref}`}>{brand.phone}</a>
              <span style={{ color: 'var(--ink-3)', fontSize: 14 }}>
                {brand.location} · Founder {brand.founder}
              </span>
            </div>
          </div>

          <div className="foot-cols">
            {footerCols.map((col) => (
              <div key={col.title}>
                <h4>{col.title}</h4>
                {col.links.map((link) => (
                  <a href={link.href} key={link.label}>
                    {link.label}
                  </a>
                ))}
              </div>
            ))}
          </div>
        </div>

        <div className="foot-bottom">
          <span>
            © {new Date().getFullYear()} {brand.legal}. All rights reserved.
          </span>
          <a
            href="https://www.levupmt.com/"
            target="_blank"
            rel="noreferrer"
          >
            Website by LevUP MediaTech
          </a>
        </div>
      </div>
    </footer>
  )
}
