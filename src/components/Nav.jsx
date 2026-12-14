import { useEffect, useRef } from 'react'
import { menuLinks, navLinks } from '../data/content'
import BrandLogo from './BrandLogo'

export default function Nav({ menuOpen, setMenuOpen, onEnquire }) {
  const headerRef = useRef(null)
  const menuOpenRef = useRef(menuOpen)

  useEffect(() => {
    menuOpenRef.current = menuOpen
    if (menuOpen) headerRef.current?.classList.remove('hide')
  }, [menuOpen])

  useEffect(() => {
    const header = headerRef.current
    if (!header) return undefined

    let lastY = 0
    let pendingY = 0
    let hidden = false
    let ticking = false

    const apply = () => {
      const y = pendingY
      const next = y > lastY + 6 && y > 140 && !menuOpenRef.current
      const show = y < lastY - 6 || y <= 140 || menuOpenRef.current
      if (next && !hidden) {
        hidden = true
        header.classList.add('hide')
      } else if (show && hidden) {
        hidden = false
        header.classList.remove('hide')
      }
      lastY = y
      ticking = false
    }

    const onScroll = (payload = {}) => {
      pendingY =
        typeof payload.scroll === 'number'
          ? payload.scroll
          : window.scrollY || 0
      if (ticking) return
      ticking = true
      requestAnimationFrame(apply)
    }

    const bind = () => {
      const lenis = window.__lenis
      if (lenis) {
        lenis.on('scroll', onScroll)
        return () => lenis.off('scroll', onScroll)
      }
      window.addEventListener('scroll', onScroll, { passive: true })
      return () => window.removeEventListener('scroll', onScroll)
    }

    let unbind = bind()
    const retry = window.setTimeout(() => {
      unbind?.()
      unbind = bind()
    }, 0)

    return () => {
      window.clearTimeout(retry)
      unbind?.()
    }
  }, [])

  return (
    <>
      <header
        ref={headerRef}
        className={`nav ${menuOpen ? 'menu-open' : ''}`}
      >
        <div className="nav-pill">
          <div className="nav-pill-glass" aria-hidden="true" />
          <BrandLogo href="#top" />

          <nav className="nav-links" aria-label="Primary">
            {navLinks.map((link) => (
              <a key={link.label} href={link.href}>
                {link.label}
              </a>
            ))}
          </nav>

          <div className="nav-actions">
            <button type="button" className="btn btn-solid btn-sm nav-cta" onClick={onEnquire}>
              <span>Let’s Talk</span>
            </button>
            <button
              type="button"
              className="nav-burger"
              aria-label={menuOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen((v) => !v)}
            >
              <span />
              <span />
            </button>
          </div>
        </div>
      </header>

      <div
        className="sheet"
        onClick={() => setMenuOpen(false)}
        aria-hidden={!menuOpen}
        inert={!menuOpen || undefined}
      >
        <div className="sheet-inner" onClick={(e) => e.stopPropagation()}>
          {menuLinks.map((link) => (
            <a
              key={link.label}
              href={link.href}
              onClick={() => setMenuOpen(false)}
            >
              {link.label}
            </a>
          ))}
          <button
            type="button"
            onClick={() => {
              setMenuOpen(false)
              onEnquire()
            }}
          >
            Let’s Talk
          </button>
        </div>
      </div>
    </>
  )
}
