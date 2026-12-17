import { useEffect, useRef, useState, useCallback } from 'react'
import { createPortal } from 'react-dom'
import { catalogue, CATALOGUE_COUNT as N } from '../data/catalogue'
import { createVortexScene } from '../lib/vortex/createScene'

function pad(n) {
  return String(n).padStart(2, '0')
}

function parseStat(raw) {
  const m = String(raw).match(/^([^0-9]*)([0-9]+(?:\.[0-9]+)?)(.*)$/)
  if (!m) return { literal: String(raw) }
  const decimals = m[2].includes('.') ? m[2].split('.')[1].length : 0
  return { prefix: m[1], num: parseFloat(m[2]), suffix: m[3], decimals }
}

function useCountUp(raw, active, delay = 420) {
  const parsed = parseStat(raw)
  const [val, setVal] = useState(0)
  useEffect(() => {
    if (parsed.literal != null) return undefined
    if (!active) {
      setVal(0)
      return undefined
    }
    let raf = 0
    const startAt = performance.now() + delay
    const dur = 900
    const tick = (now) => {
      if (now < startAt) {
        raf = requestAnimationFrame(tick)
        return
      }
      const t = Math.min(1, (now - startAt) / dur)
      const e = 1 - (1 - t) ** 3
      setVal(parsed.num * e)
      if (t < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [active, raw, delay, parsed.literal, parsed.num])
  if (parsed.literal != null) return parsed.literal
  return `${parsed.prefix}${val.toFixed(parsed.decimals)}${parsed.suffix}`
}

function Stat({ raw, active }) {
  const text = useCountUp(raw, active)
  return <span>{text}</span>
}

export default function WorkVortex() {
  const mainRef = useRef(null)
  const pinRef = useRef(null)
  const stageRef = useRef(null)
  const slotRef = useRef(null)
  const sceneRef = useRef(null)
  const snapTimer = useRef(0)
  const [index, setIndex] = useState(0)
  const [hovered, setHovered] = useState(-1)
  const [openIndex, setOpenIndex] = useState(-1)
  const [hintGone, setHintGone] = useState(false)
  const [indexOpen, setIndexOpen] = useState(false)
  const [galleryView, setGalleryView] = useState(null)
  const [followShow, setFollowShow] = useState(false)
  const followElRef = useRef(null)
  const barFillRef = useRef(null)
  const followPos = useRef({ x: 0, y: 0 })
  const followTarget = useRef({ x: 0, y: 0 })
  const followShowRef = useRef(false)
  const hintGoneRef = useRef(false)
  const frameRef = useRef({ index: 0, hovered: -1, openIndex: -1 })
  const reduced = useRef(
    typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  )

  const scrollToCard = useCallback((i, immediate = false) => {
    const main = mainRef.current
    if (!main || N < 1) return
    const pinH = pinRef.current?.offsetHeight || window.innerHeight
    const runway = Math.max(0, N - 1) * pinH * 0.46
    const top =
      N <= 1 ? main.offsetTop : main.offsetTop + (i / (N - 1)) * runway
    const lenis = window.__lenis
    if (lenis) {
      lenis.scrollTo(top, { immediate, duration: immediate ? 0 : 1.1 })
    } else {
      window.scrollTo({ top, behavior: immediate ? 'auto' : 'smooth' })
    }
  }, [])

  const openCase = useCallback(
    (i) => {
      setGalleryView(null)
      setIndexOpen(false)
      const lenis = window.__lenis
      // Make sure we can scroll into place even if a prior lock stopped Lenis.
      lenis?.start?.()
      scrollToCard(i, true)
      setOpenIndex(i)
      sceneRef.current?.openCase(i)
      // After the fixed pin mounts, keep WebGL sized to the fullscreen stage.
      requestAnimationFrame(() => {
        window.dispatchEvent(new Event('resize'))
        sceneRef.current?.setTarget?.(i)
      })
    },
    [scrollToCard],
  )

  const closeCase = useCallback(() => {
    setGalleryView(null)
    setOpenIndex(-1)
    sceneRef.current?.closeCase()
  }, [])

  const openIndexRef = useRef(-1)
  const indexOpenRef = useRef(false)
  openIndexRef.current = openIndex
  indexOpenRef.current = indexOpen

  useEffect(() => {
    const stage = stageRef.current
    if (!stage) return undefined
    let disposed = false

    const boot = async () => {
      try {
        const s = createVortexScene({
          stageEl: stage,
          slotEl: slotRef.current,
          reducedMotion: reduced.current,
          onFrame: (state) => {
            if (disposed) return
            const prev = frameRef.current
            if (state.index !== prev.index) setIndex(state.index)
            if (state.hovered !== prev.hovered) setHovered(state.hovered)
            if (state.openIndex !== prev.openIndex) setOpenIndex(state.openIndex)
            frameRef.current = {
              index: state.index,
              hovered: state.hovered,
              openIndex: state.openIndex,
            }
            const fill = N <= 1 ? 1 : Math.max(0, Math.min(1, state.disp / (N - 1)))
            if (barFillRef.current) {
              barFillRef.current.style.setProperty('--vx-fill', String(fill))
            }
            if (state.disp > 0.05 && !hintGoneRef.current) {
              hintGoneRef.current = true
              setHintGone(true)
            }
          },
        })
        if (disposed) {
          s.dispose()
          return
        }
        sceneRef.current = s
        window.__lenis?.resize?.()
        import('gsap/ScrollTrigger').then(({ ScrollTrigger }) => {
          ScrollTrigger.refresh()
        }).catch(() => {})
      } catch {
        /* WebGL unavailable — UI still mounts */
      }
    }
    boot()

    let metrics = { top: 0, span: 1 }
    const measure = () => {
      const main = mainRef.current
      const pin = pinRef.current
      if (!main || !pin) return
      const scroll = window.__lenis?.scroll ?? window.scrollY
      metrics = {
        top: main.getBoundingClientRect().top + scroll,
        span: Math.max(1, main.offsetHeight - pin.offsetHeight),
      }
    }

    const updateProgress = () => {
      if (!sceneRef.current) return
      const scroll = window.__lenis?.scroll ?? window.scrollY
      const p = Math.max(0, Math.min(1, (scroll - metrics.top) / metrics.span)) * (N - 1)
      sceneRef.current.setTarget(p)
    }

    const onScroll = () => {
      updateProgress()
      window.clearTimeout(snapTimer.current)
      snapTimer.current = window.setTimeout(() => {
        if (openIndexRef.current >= 0 || indexOpenRef.current) return
        const main = mainRef.current
        const pin = pinRef.current
        if (!main || !pin) return
        const rect = main.getBoundingClientRect()
        if (rect.top > 10 || rect.bottom < pin.offsetHeight - 10) return
        const d = sceneRef.current?.getDisp?.() ?? 0
        const nearest = Math.round(d)
        if (Math.abs(d - nearest) > 0.01) scrollToCard(nearest)
      }, 170)
    }

    const lenis = window.__lenis
    measure()
    if (lenis) {
      lenis.on('scroll', onScroll)
    } else {
      window.addEventListener('scroll', onScroll, { passive: true })
    }
    window.addEventListener('resize', measure, { passive: true })
    const measureTimers = [120, 600].map((ms) => window.setTimeout(measure, ms))
    updateProgress()

    return () => {
      disposed = true
      window.clearTimeout(snapTimer.current)
      measureTimers.forEach((id) => window.clearTimeout(id))
      window.removeEventListener('resize', measure)
      if (lenis) lenis.off('scroll', onScroll)
      else window.removeEventListener('scroll', onScroll)
      sceneRef.current?.dispose()
      sceneRef.current = null
    }
  }, [scrollToCard])

  useEffect(() => {
    const main = mainRef.current
    if (!main) return undefined

    let raf = 0
    let active = false

    const loop = () => {
      if (!active) {
        raf = 0
        return
      }
      followPos.current.x += (followTarget.current.x - followPos.current.x) * 0.22
      followPos.current.y += (followTarget.current.y - followPos.current.y) * 0.22
      const el = followElRef.current
      if (el) {
        const show = followShowRef.current
        el.style.transform = `translate3d(${followPos.current.x}px, ${followPos.current.y}px, 0) scale(${show ? 1 : 0.6})`
      }
      raf = requestAnimationFrame(loop)
    }

    const start = () => {
      if (active) return
      active = true
      if (!raf) raf = requestAnimationFrame(loop)
    }
    const stop = () => {
      active = false
      if (raf) {
        cancelAnimationFrame(raf)
        raf = 0
      }
    }

    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) start()
        else stop()
      },
      { rootMargin: '15% 0px', threshold: 0 },
    )
    io.observe(main)

    const onMove = (e) => {
      followTarget.current = { x: e.clientX + 18, y: e.clientY + 18 }
    }
    window.addEventListener('pointermove', onMove, { passive: true })

    return () => {
      stop()
      io.disconnect()
      window.removeEventListener('pointermove', onMove)
    }
  }, [])

  useEffect(() => {
    const show = hovered >= 0 && openIndex < 0
    followShowRef.current = show
    setFollowShow(show)
  }, [hovered, openIndex])

  useEffect(() => {
    const locked = openIndex >= 0 || indexOpen
    const lenis = window.__lenis
    const root = document.documentElement

    const allowScroll = (t) =>
      Boolean(
        t?.closest?.(
          '.vx-case-panel, .vx-lookbook, .vx-lookbook-rail, .vx-index-list, .vx-lightbox',
        ),
      )

    const block = (e) => {
      if (!locked) return
      // Let the case panel / lookbook scroll natively; block page scroll only.
      if (allowScroll(e.target)) return
      e.preventDefault()
    }

    if (locked) {
      root.classList.add('vx-scroll-lock')
      lenis?.stop?.()
      window.addEventListener('wheel', block, { passive: false, capture: true })
      window.addEventListener('touchmove', block, { passive: false, capture: true })
    } else {
      root.classList.remove('vx-scroll-lock')
      lenis?.start?.()
    }

    return () => {
      window.removeEventListener('wheel', block, { capture: true })
      window.removeEventListener('touchmove', block, { capture: true })
      root.classList.remove('vx-scroll-lock')
      if (locked) lenis?.start?.()
    }
  }, [openIndex, indexOpen])

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') {
        if (galleryView != null) {
          setGalleryView(null)
          return
        }
        closeCase()
        setIndexOpen(false)
        return
      }
      if (galleryView != null && openIndex >= 0) {
        const gal = catalogue[openIndex]?.gallery
        if (!gal?.length) return
        if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
          e.preventDefault()
          setGalleryView((i) => (i + 1) % gal.length)
        }
        if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
          e.preventDefault()
          setGalleryView((i) => (i - 1 + gal.length) % gal.length)
        }
        return
      }
      if (openIndex >= 0) {
        if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
          e.preventDefault()
          openCase((openIndex + 1) % N)
        }
        if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
          e.preventDefault()
          openCase((openIndex - 1 + N) % N)
        }
        return
      }
      const stage = stageRef.current
      if (!stage || document.activeElement !== stage) return
      if (['ArrowDown', 'ArrowRight', 'PageDown'].includes(e.key)) {
        e.preventDefault()
        scrollToCard(Math.min(N - 1, index + 1))
      }
      if (['ArrowUp', 'ArrowLeft', 'PageUp'].includes(e.key)) {
        e.preventDefault()
        scrollToCard(Math.max(0, index - 1))
      }
      if (e.key === 'Home') {
        e.preventDefault()
        scrollToCard(0)
      }
      if (e.key === 'End') {
        e.preventDefault()
        scrollToCard(N - 1)
      }
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault()
        openCase(index)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [closeCase, galleryView, index, openCase, openIndex, scrollToCard])

  const item = catalogue[index]
  const openItem = openIndex >= 0 ? catalogue[openIndex] : null
  const caseOpen = openIndex >= 0

  return (
    <div
      className={`vx ${caseOpen ? 'is-case' : ''} ${indexOpen ? 'is-index' : ''}`}
      ref={mainRef}
      data-theme="dark"
      style={{ '--n': N }}
    >
      <div className="vx-pin" ref={pinRef}>
        <div
          className="vx-stage"
          ref={stageRef}
          tabIndex={0}
          role="group"
          aria-roledescription="carousel"
          aria-label={`${N} campaigns. Scroll or use the arrow keys to move through them, Enter to open the one in front.`}
        />

        <header className={`vx-topbar ${caseOpen ? 'is-hidden' : ''}`}>
          <div className="vx-topbar-copy">
            <h2 className="vx-wordmark">Selected work</h2>
            <p className="vx-tag">Scroll the spiral · click a card to open</p>
          </div>
          <nav className="vx-nav">
            <button
              type="button"
              className={`vx-pill ${indexOpen ? 'is-on' : ''}`}
              onClick={() => {
                // Don't steal the case close hit-target (same corner).
                if (caseOpen) return
                setIndexOpen((v) => !v)
              }}
            >
              Index <sup>{N}</sup>
            </button>
          </nav>
        </header>

        <div className={`vx-caption vx-caption-lite ${caseOpen || indexOpen ? 'is-hidden' : ''}`}>
          <div className="vx-counter">
            <span className="vx-roll" aria-hidden="true">
              <span style={{ transform: `translateY(${-index * 1.3}em)` }}>
                {catalogue.map((_, i) => (
                  <span key={i}>{pad(i + 1)}</span>
                ))}
              </span>
            </span>
            <span> / {pad(N)}</span>
            <span className="vx-caption-brand">
              <span className="vx-dot" style={{ background: item.colour }} />
              {item.brand}
            </span>
          </div>
          <p className={`vx-hint ${hintGone ? 'is-gone' : ''}`}>
            Scroll to travel · click a card to open
          </p>
        </div>

        <div className={`vx-meter ${caseOpen ? 'is-hidden' : ''}`} aria-hidden="true">
          <div className="vx-ticks">
            {catalogue.map((c, i) => (
              <button
                type="button"
                key={c.id}
                className={`vx-tick ${i === index ? 'is-on' : ''}`}
                style={i === index ? { color: c.colour } : undefined}
                title={c.brand}
                onClick={() => scrollToCard(i)}
              >
                <span />
                <i>{c.brand}</i>
              </button>
            ))}
          </div>
          <div className="vx-bar-track">
            <div className="vx-bar-fill" ref={barFillRef} style={{ '--vx-fill': 0 }} />
          </div>
        </div>

        <div
          ref={followElRef}
          className={`vx-follow ${followShow ? 'is-on' : ''}`}
          aria-hidden="true"
        >
          {hovered >= 0 ? (
            <>
              <span className="vx-follow-dot" style={{ background: catalogue[hovered].colour }} />
              {catalogue[hovered].brand}
              <span className="vx-follow-view">View</span>
            </>
          ) : null}
        </div>

        <div
          className={`vx-case ${caseOpen ? 'is-open' : ''} ${openItem?.gallery?.length ? 'has-lookbook' : ''} ${openItem?.instagram ? 'has-reel' : ''}`}
          onClick={(e) => {
            if (e.target === e.currentTarget) closeCase()
          }}
        >
          <div className="vx-slot" ref={slotRef} />
          {openItem ? (
            <div
              className={`vx-case-panel ${openItem.gallery?.length ? 'has-lookbook' : ''} ${openItem.instagram ? 'has-reel' : ''}`}
              data-lenis-prevent
            >
              <p className="vx-case-kicker">
                <span style={{ background: openItem.colour }} />
                Case {pad(openIndex + 1)} / {pad(N)} · {openItem.year}
              </p>
              <h3 className="vx-case-brand">{openItem.brand}</h3>
              <p className="vx-case-title">{openItem.title}</p>
              <p className="vx-case-body">{openItem.caseText}</p>
              <div className="vx-stats">
                {openItem.stats.map((s) => (
                  <div key={s.label}>
                    <div className="vx-stat-val">
                      <Stat raw={s.value} active={caseOpen} />
                    </div>
                    <div className="vx-stat-label">{s.label}</div>
                  </div>
                ))}
              </div>
              <dl className="vx-facts">
                <div>
                  <dt>Role</dt>
                  <dd>{openItem.role}</dd>
                </div>
                <div>
                  <dt>Channels</dt>
                  <dd>{openItem.channels}</dd>
                </div>
              </dl>
              <div className="vx-case-actions">
                {openItem.instagram ? (
                  <a
                    className="vx-case-cta"
                    href={openItem.instagram}
                    target="_blank"
                    rel="noreferrer"
                  >
                    Watch on Instagram ↗
                  </a>
                ) : openItem.pdf ? (
                  <a
                    className="vx-case-cta"
                    href={openItem.pdf}
                    target="_blank"
                    rel="noreferrer"
                  >
                    Open full PDF ↗
                  </a>
                ) : (
                  <a className="vx-case-cta" href="#contact">
                    Full case study ↗
                  </a>
                )}
                <button
                  type="button"
                  className="vx-icon-btn"
                  aria-label="Previous"
                  onClick={() => openCase((openIndex - 1 + N) % N)}
                >
                  ‹
                </button>
                <button
                  type="button"
                  className="vx-icon-btn"
                  aria-label="Next"
                  onClick={() => openCase((openIndex + 1) % N)}
                >
                  ›
                </button>
              </div>
              {openItem.gallery?.length ? (
                <div className="vx-lookbook" aria-label="Catalogue pages">
                  <div className="vx-lookbook-head">
                    <span>Lookbook</span>
                    <span>{openItem.gallery.length} spreads</span>
                  </div>
                  <div className="vx-lookbook-rail">
                    {openItem.gallery.map((g, gi) => (
                      <button
                        type="button"
                        key={g.src}
                        className="vx-lookbook-card"
                        onClick={() => setGalleryView(gi)}
                      >
                        <img src={g.src} alt={g.label || `Spread ${gi + 1}`} loading="lazy" />
                        <span>{g.label || pad(gi + 1)}</span>
                      </button>
                    ))}
                  </div>
                </div>
              ) : null}
            </div>
          ) : null}
          {galleryView == null ? (
            <button
              type="button"
              className="vx-close"
              aria-label="Close"
              onClick={(e) => {
                e.preventDefault()
                e.stopPropagation()
                setIndexOpen(false)
                closeCase()
              }}
              onPointerDown={(e) => e.stopPropagation()}
            >
              ×
            </button>
          ) : null}
        </div>

        {galleryView != null && openItem?.gallery?.[galleryView]
          ? createPortal(
              <div
                className="vx-lightbox"
                role="dialog"
                aria-modal="true"
                aria-label="Spread preview"
                onClick={() => setGalleryView(null)}
              >
                <button
                  type="button"
                  className="vx-lightbox-close"
                  aria-label="Close preview"
                  onClick={(e) => {
                    e.stopPropagation()
                    setGalleryView(null)
                  }}
                >
                  ×
                </button>
                <button
                  type="button"
                  className="vx-lightbox-nav is-prev"
                  aria-label="Previous spread"
                  onClick={(e) => {
                    e.stopPropagation()
                    setGalleryView((i) => (i - 1 + openItem.gallery.length) % openItem.gallery.length)
                  }}
                >
                  ‹
                </button>
                <img
                  src={openItem.gallery[galleryView].src}
                  alt={openItem.gallery[galleryView].label || 'Spread'}
                  onClick={(e) => e.stopPropagation()}
                />
                <button
                  type="button"
                  className="vx-lightbox-nav is-next"
                  aria-label="Next spread"
                  onClick={(e) => {
                    e.stopPropagation()
                    setGalleryView((i) => (i + 1) % openItem.gallery.length)
                  }}
                >
                  ›
                </button>
                <p className="vx-lightbox-cap">
                  {openItem.gallery[galleryView].label} · {galleryView + 1} /{' '}
                  {openItem.gallery.length}
                </p>
              </div>,
              document.body,
            )
          : null}

        <div className={`vx-index ${indexOpen ? 'is-open' : ''}`} inert={!indexOpen || undefined}>
          <div className="vx-index-list">
            {catalogue.map((c, i) => (
              <button
                type="button"
                key={c.id}
                className={`vx-index-row ${i === index ? 'is-on' : ''}`}
                onMouseEnter={() => scrollToCard(i)}
                onFocus={() => scrollToCard(i)}
                onClick={() => openCase(i)}
              >
                <span>{pad(i + 1)}</span>
                <span className="vx-index-dot" style={{ background: c.colour }} />
                <span className="vx-index-brand">{c.brand}</span>
                <span className="vx-index-title">{c.title}</span>
                <span>{c.year}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
