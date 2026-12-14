import * as THREE from 'three'
import { campaigns, N } from './campaigns.js'
import { ART_W, ART_H, drawCardArt } from './cardArt.js'
import { CARD_VERT, CARD_FRAG, BG_VERT, BG_FRAG } from './shaders.js'
import './vortex.css'

const LAST = N - 1
const CARD_W = 2.5
const CARD_H = 1.5625
const EMAIL = 'hello@redlineworks.studio'
const THEME_KEY = 'rw-theme'

const RIGS = {
  wide: { ax: 1.6, ay: -0.45, r: 2.8, step: 0.8, dz: 1.35, z0: -5.4, tilt: 0.86, th0: 2.75, dir: -1, fov: 50 },
  tall: { ax: 0.65, ay: -0.75, r: 2.45, step: 0.82, dz: 1.4, z0: -6.4, tilt: 0.95, th0: 1.95, dir: -1, fov: 64 },
}

const STAGE_RGB = { dark: [13 / 255, 8 / 255, 9 / 255], light: [245 / 255, 243 / 255, 242 / 255] }
const LIT_RGB = { dark: [1, 0.96, 0.95], light: [1, 1, 1] }

const ICON_THEME = `<svg viewBox="0 0 20 20" aria-hidden="true"><g class="vx-sun"><circle cx="10" cy="10" r="3.6"/><path d="M10 1.8v1.9M10 16.3v1.9M1.8 10h1.9M16.3 10h1.9M4.2 4.2l1.35 1.35M14.45 14.45l1.35 1.35M4.2 15.8l1.35-1.35M14.45 5.55l1.35-1.35"/></g><g class="vx-moon"><path d="M15.6 12.4A6.2 6.2 0 0 1 7.6 4.4a6.2 6.2 0 1 0 8 8Z"/></g></svg>`
const ICON_COPY = `<svg class="vx-cp" viewBox="0 0 20 20" aria-hidden="true"><rect x="7" y="7" width="9.5" height="9.5" rx="2.2"/><path d="M13 7V5.2a1.7 1.7 0 0 0-1.7-1.7H5.2a1.7 1.7 0 0 0-1.7 1.7v6.1A1.7 1.7 0 0 0 5.2 13H7"/></svg>`
const ICON_CHECK = `<svg class="vx-check" viewBox="0 0 20 20" aria-hidden="true"><path d="M4.5 10.5l3.6 3.6 7.4-7.5"/></svg>`
const ICON_PREV = `<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M12 4.5 6.5 10l5.5 5.5"/></svg>`
const ICON_NEXT = `<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M8 4.5l5.5 5.5L8 15.5"/></svg>`
const ICON_CLOSE = `<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M5.5 5.5l9 9M14.5 5.5l-9 9"/></svg>`

const clamp = (v, a, b) => Math.min(b, Math.max(a, v))
const mod = (a, n) => ((a % n) + n) % n
const damp = (rate, dt) => 1 - Math.exp(-rate * dt)
const smoothstep = (a, b, x) => {
  const t = clamp((x - a) / (b - a), 0, 1)
  return t * t * (3 - 2 * t)
}
const linear = (t) => t
const easeInOutCubic = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2)
const easeOutQuart = (t) => 1 - (1 - t) ** 4
const easeOutCubic = (t) => 1 - (1 - t) ** 3
const pad = (n) => String(n).padStart(2, '0')
const esc = (s) =>
  String(s).replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch])

function hexToRgb(hex) {
  const n = parseInt(hex.slice(1), 16)
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]
}

function parseStat(raw) {
  const m = String(raw).match(/^([^\d]*)(\d+(?:\.\d+)?)(.*)$/)
  if (!m) return { prefix: '', num: 0, suffix: String(raw), decimals: 0, raw: String(raw), plain: true }
  return {
    prefix: m[1],
    num: parseFloat(m[2]),
    suffix: m[3],
    decimals: m[2].includes('.') ? m[2].split('.')[1].length : 0,
    raw: String(raw),
    plain: false,
  }
}

function readTheme() {
  try {
    const saved = localStorage.getItem(THEME_KEY)
    if (saved === 'light' || saved === 'dark') return saved
  } catch {
    /* storage unavailable */
  }
  return 'dark'
}

let uidSeed = 0

function template(uid) {
  const strip = campaigns.map((_, i) => `<span>${pad(i + 1)}</span>`).join('')
  const metas = campaigns
    .map((c) => `<p class="vx-meta" aria-hidden="true">${esc(`${c.role} · ${c.channels} · ${c.year}`)}</p>`)
    .join('')
  const titles = campaigns
    .map((c) => `<p class="vx-title" style="--c:${c.color}" aria-hidden="true"><i></i>${esc(c.brand)}</p>`)
    .join('')
  const ticks = campaigns
    .map(
      (c, i) =>
        `<button type="button" class="vx-tick" data-i="${i}" style="--c:${c.color}" aria-label="${esc(`Go to ${c.brand}`)}"><span class="vx-tip" aria-hidden="true">${esc(c.brand)}</span></button>`,
    )
    .join('')
  const rows = campaigns
    .map(
      (c, i) =>
        `<button type="button" class="vx-row" data-i="${i}" style="--i:${i};--c:${c.color}"><span class="vx-row-n">${pad(i + 1)}</span><span class="vx-row-dot"></span><span class="vx-row-b">${esc(c.brand)}</span><span class="vx-row-t">${esc(c.title)}</span><span class="vx-row-y">${esc(c.year)}</span></button>`,
    )
    .join('')

  return `
<div class="vx-pin">
  <div class="vx-stage" tabindex="0" role="group" aria-roledescription="carousel"
    aria-label="${N} campaigns. Scroll or use the arrow keys to move through them, Enter to open the one in front.">
    <canvas class="vx-canvas" aria-hidden="true"></canvas>
  </div>
  <div class="vx-fallback" hidden></div>

  <header class="vx-top">
    <a class="vx-mark" href="/">Redline Works</a>
    <p class="vx-tag">Motorsport ad studio, Turin</p>
    <nav class="vx-nav" aria-label="Studio">
      <button type="button" class="vx-pill vx-theme" aria-label="Switch to light theme">${ICON_THEME}</button>
      <button type="button" class="vx-pill vx-index-btn" aria-expanded="false" aria-controls="vx-index-${uid}">Index<sup>${N}</sup></button>
      <div class="vx-contact">
        <button type="button" class="vx-pill vx-contact-btn" aria-expanded="false" aria-controls="vx-pop-${uid}">Contact</button>
        <div class="vx-pop" id="vx-pop-${uid}" role="dialog" aria-label="Contact">
          <p>We make race campaigns people stop to watch. Fourteen projects, five seasons, one rule: if it looks slow, shoot it again.</p>
          <button type="button" class="vx-copy" aria-label="Copy email address ${EMAIL}"><span>${EMAIL}</span><span class="vx-copy-ico">${ICON_COPY}${ICON_CHECK}</span></button>
          <span class="vx-sr vx-copy-live" aria-live="polite"></span>
          <div class="vx-links">
            <a href="https://www.instagram.com/" target="_blank" rel="noopener noreferrer">Instagram</a>
            <a href="https://www.linkedin.com/" target="_blank" rel="noopener noreferrer">LinkedIn</a>
            <a href="https://vimeo.com/" target="_blank" rel="noopener noreferrer">Vimeo</a>
          </div>
        </div>
      </div>
    </nav>
  </header>

  <div class="vx-cap">
    <div class="vx-count" aria-hidden="true"><span class="vx-roll"><span class="vx-strip">${strip}</span></span><span>/ ${N}</span></div>
    <div class="vx-metas">${metas}</div>
    <p class="vx-hint">Scroll to travel · click a card to open</p>
    <div class="vx-titles">${titles}</div>
    <span class="vx-sr vx-announce" aria-live="polite"></span>
  </div>

  <div class="vx-meter">
    <div class="vx-ticks">${ticks}</div>
    <div class="vx-bar" aria-hidden="true"><i></i></div>
  </div>

  <div class="vx-follow" aria-hidden="true"><div class="vx-follow-in"><i></i><b></b><span>View</span></div></div>

  <div class="vx-case" role="dialog" aria-modal="true" aria-label="Case study">
    <div class="vx-slot"></div>
    <div class="vx-panel" data-lenis-prevent>
      <div class="vx-panel-in">
        <p class="vx-c-kick" style="--i:0"><i></i><span></span></p>
        <h3 class="vx-c-brand" style="--i:1"></h3>
        <p class="vx-c-title" style="--i:2"></p>
        <p class="vx-c-text" style="--i:3"></p>
        <div class="vx-c-stats" style="--i:4"><div><b></b><span></span></div><div><b></b><span></span></div></div>
        <dl class="vx-c-list" style="--i:5"><div><dt>Role</dt><dd></dd></div><div><dt>Channels</dt><dd></dd></div></dl>
        <div class="vx-c-actions" style="--i:6">
          <a class="vx-cta" href="#contact">Full case study <span aria-hidden="true">↗</span></a>
          <button type="button" class="vx-round vx-prev" aria-label="Previous case">${ICON_PREV}</button>
          <button type="button" class="vx-round vx-next" aria-label="Next case">${ICON_NEXT}</button>
        </div>
      </div>
    </div>
    <button type="button" class="vx-round vx-close" aria-label="Close case study">${ICON_CLOSE}</button>
  </div>

  <div class="vx-index" id="vx-index-${uid}" role="dialog" aria-label="Index of campaigns">
    <div class="vx-list" data-lenis-prevent>${rows}</div>
  </div>
</div>`
}

/**
 * Builds the Redline Works spiral catalogue inside `host`.
 * @param {HTMLElement} host
 * @returns {{ destroy: () => void, root: HTMLElement }}
 */
export function createVortex(host) {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const fineMq = window.matchMedia('(hover: hover) and (pointer: fine)')
  const mobileMq = window.matchMedia('(max-width: 760px)')
  const docEl = document.documentElement
  const uid = ++uidSeed

  let theme = readTheme()
  let destroyed = false

  const root = document.createElement('div')
  root.className = 'vx'
  root.dataset.theme = theme
  root.style.setProperty('--n', String(N))
  root.innerHTML = template(uid)
  host.appendChild(root)

  const $ = (sel) => root.querySelector(sel)
  const $$ = (sel) => Array.from(root.querySelectorAll(sel))

  const pin = $('.vx-pin')
  const stage = $('.vx-stage')
  const canvas = $('.vx-canvas')
  const fallback = $('.vx-fallback')
  const themeBtn = $('.vx-theme')
  const indexBtn = $('.vx-index-btn')
  const contactWrap = $('.vx-contact')
  const contactBtn = $('.vx-contact-btn')
  const pop = $('.vx-pop')
  const copyBtn = $('.vx-copy')
  const copyLive = $('.vx-copy-live')
  const strip = $('.vx-strip')
  const metaEls = $$('.vx-meta')
  const titleEls = $$('.vx-title')
  const hint = $('.vx-hint')
  const announce = $('.vx-announce')
  const tickEls = $$('.vx-tick')
  const barFill = $('.vx-bar i')
  const follow = $('.vx-follow')
  const followDot = $('.vx-follow-in i')
  const followName = $('.vx-follow-in b')
  const caseEl = $('.vx-case')
  const slot = $('.vx-slot')
  const panel = $('.vx-panel')
  const kickText = $('.vx-c-kick span')
  const brandEl = $('.vx-c-brand')
  const caseTitle = $('.vx-c-title')
  const caseText = $('.vx-c-text')
  const statEls = $$('.vx-c-stats > div').map((el) => ({ value: el.querySelector('b'), label: el.querySelector('span') }))
  const listDds = $$('.vx-c-list dd')
  const cta = $('.vx-cta')
  const prevBtn = $('.vx-prev')
  const nextBtn = $('.vx-next')
  const closeBtn = $('.vx-close')
  const indexEl = $('.vx-index')
  const rowEls = $$('.vx-row')

  caseEl.inert = true
  indexEl.inert = true
  pop.inert = true
  themeBtn.setAttribute('aria-label', theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme')

  /* ---------- motion state ---------- */

  const look = { x: 0, y: 0 }
  const ptr = { nx: 0, ny: 0, cx: -200, cy: -200, inside: false }
  const followPos = { x: -200, y: -200 }
  const state = {
    disp: reduced ? 0 : -5.5,
    warp: 0,
    spin: 0,
    time: 0,
    travel: 0,
    openAmount: 0,
    themeMix: theme === 'light' ? 1 : 0,
  }

  let live = false
  let visible = false
  let running = false
  let raf = 0
  let last = 0
  let current = -1
  let hintGone = false
  let openIdx = -1
  let openedAt = 0
  let indexOpen = false
  let contactOpen = false
  let hovered = -1
  let snapTimer = 0
  let anchor = 0
  let pendingNav = null
  let blocking = false
  let lenisStoppedByUs = false
  let countRaf = 0
  let copyTimer = 0
  let down = null
  let W = 1
  let H = 1
  let rig = RIGS.wide

  /* ---------- cards: canvas art + photos ---------- */

  const cards = campaigns.map((c, i) => {
    const art = document.createElement('canvas')
    art.width = ART_W
    art.height = ART_H
    const ctx = art.getContext('2d')
    return {
      i,
      c,
      art,
      ctx,
      rgb: new THREE.Vector3(...hexToRgb(c.color)),
      photo: null,
      img: null,
      tex: null,
      geo: null,
      mat: null,
      mesh: null,
      k: -1,
      hover: 0,
      glint: 2,
      op: 0,
      tween: null,
      roll: 1,
      alpha: 0,
    }
  })

  const redraw = (card) => {
    drawCardArt(card.ctx, card.c, card.photo)
    if (card.tex) card.tex.needsUpdate = true
  }

  cards.forEach(redraw)

  const fontsReady = document.fonts
    ? Promise.all([
        document.fonts.load('800 64px "Anybody Variable"'),
        document.fonts.load('900 100px "Anybody Variable"'),
      ]).catch(() => {})
    : Promise.resolve()

  fontsReady.then(() => {
    if (destroyed) return
    cards.forEach((card) => {
      redraw(card)
      const img = new Image()
      img.crossOrigin = 'anonymous'
      img.decoding = 'async'
      img.onload = () => {
        if (destroyed) return
        card.photo = img
        redraw(card)
      }
      img.src = card.c.photo
      card.img = img
    })
  })

  /* ---------- WebGL ---------- */

  let renderer = null
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
    })
  } catch {
    renderer = null
  }

  let scene = null
  let camera = null
  let bgMat = null
  let bgGeo = null
  let ray = null
  let slotArt = null
  const bufSize = new THREE.Vector2()
  const ndc = new THREE.Vector2()
  const accent = cards[0].rgb.clone()
  const stageU = { value: new THREE.Vector3(...STAGE_RGB[theme]) }
  const litU = { value: new THREE.Vector3(...LIT_RGB[theme]) }
  const coreU = { value: new THREE.Vector3() }

  // scratch objects
  const vP = new THREE.Vector3()
  const vT = new THREE.Vector3()
  const vN = new THREE.Vector3()
  const vUp = new THREE.Vector3()
  const vRight = new THREE.Vector3()
  const vTmp = new THREE.Vector3()
  const mBasis = new THREE.Matrix4()
  const qS = new THREE.Quaternion()
  const qT = new THREE.Quaternion()
  const qTilt = new THREE.Quaternion()
  const qRoll = new THREE.Quaternion()
  const eul = new THREE.Euler()
  const Z_AXIS = new THREE.Vector3(0, 0, 1)
  const targetPos = new THREE.Vector3()
  const targetQuat = new THREE.Quaternion()
  const darkStage = new THREE.Vector3(...STAGE_RGB.dark)
  const lightStage = new THREE.Vector3(...STAGE_RGB.light)
  const darkLit = new THREE.Vector3(...LIT_RGB.dark)
  const lightLit = new THREE.Vector3(...LIT_RGB.light)
  const clearColor = new THREE.Color()

  if (renderer) {
    renderer.outputColorSpace = THREE.LinearSRGBColorSpace
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75))
    renderer.setClearColor(clearColor.setRGB(...STAGE_RGB[theme], THREE.LinearSRGBColorSpace), 1)

    scene = new THREE.Scene()
    camera = new THREE.PerspectiveCamera(50, 1, 0.05, 120)
    ray = new THREE.Raycaster()

    bgGeo = new THREE.BufferGeometry()
    bgGeo.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3))
    bgMat = new THREE.ShaderMaterial({
      vertexShader: BG_VERT,
      fragmentShader: BG_FRAG,
      depthTest: false,
      depthWrite: false,
      uniforms: {
        uRes: { value: new THREE.Vector2(1, 1) },
        uCore: { value: new THREE.Vector2() },
        uStage: stageU,
        uAccent: { value: accent },
        uSpin: { value: 0 },
        uDisp: { value: 0 },
        uTravel: { value: 0 },
        uOpen: { value: 0 },
        uLight: { value: state.themeMix },
        uSeed: { value: 0 },
      },
    })
    const bg = new THREE.Mesh(bgGeo, bgMat)
    bg.frustumCulled = false
    bg.renderOrder = -10
    scene.add(bg)

    const maxAniso = renderer.capabilities.getMaxAnisotropy()

    cards.forEach((card) => {
      const geo = new THREE.PlaneGeometry(CARD_W, CARD_H, 40, 1)
      const pos = geo.attributes.position
      const baseX = new Float32Array(pos.count)
      for (let v = 0; v < pos.count; v++) baseX[v] = pos.getX(v)
      geo.userData.baseX = baseX
      geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0, 0.32), 1.62)

      const tex = new THREE.CanvasTexture(card.art)
      tex.colorSpace = THREE.NoColorSpace
      tex.anisotropy = Math.min(8, maxAniso)
      tex.generateMipmaps = true
      tex.minFilter = THREE.LinearMipmapLinearFilter
      tex.magFilter = THREE.LinearFilter

      const mat = new THREE.ShaderMaterial({
        vertexShader: CARD_VERT,
        fragmentShader: CARD_FRAG,
        side: THREE.DoubleSide,
        transparent: true,
        forceSinglePass: true,
        uniforms: {
          uMap: { value: tex },
          uColor: { value: card.rgb },
          uStage: stageU,
          uLit: litU,
          uCore: coreU,
          uSize: { value: new THREE.Vector2(CARD_W, CARD_H) },
          uAlpha: { value: 0 },
          uFog: { value: 0 },
          uHover: { value: 0 },
          uGlint: { value: 2 },
        },
      })

      const mesh = new THREE.Mesh(geo, mat)
      mesh.userData.i = card.i
      mesh.visible = false
      scene.add(mesh)

      card.geo = geo
      card.tex = tex
      card.mat = mat
      card.mesh = mesh
    })
  } else {
    root.classList.add('no-gl')
    canvas.remove()
    fallback.hidden = false
    cards.forEach((card) => {
      const b = document.createElement('button')
      b.type = 'button'
      b.setAttribute('aria-label', `Open ${card.c.brand} case study`)
      b.appendChild(card.art)
      b.addEventListener('click', () => openCase(card.i))
      fallback.appendChild(b)
    })
    slotArt = document.createElement('canvas')
    slotArt.width = ART_W
    slotArt.height = ART_H
    slotArt.className = 'vx-slot-art'
    slot.appendChild(slotArt)
  }

  function bend(card, k) {
    const geo = card.geo
    const pos = geo.attributes.position
    const nor = geo.attributes.normal
    const baseX = geo.userData.baseX
    const flat = k < 1e-4
    for (let v = 0; v < pos.count; v++) {
      const x = baseX[v]
      if (flat) {
        pos.setX(v, x)
        pos.setZ(v, 0)
        nor.setXYZ(v, 0, 0, 1)
      } else {
        const a = x * k
        const s = Math.sin(a)
        const c = Math.cos(a)
        pos.setX(v, s / k)
        pos.setZ(v, (1 - c) / k)
        nor.setXYZ(v, -s, 0, c)
      }
    }
    pos.needsUpdate = true
    nor.needsUpdate = true
    card.k = k
  }

  /* ---------- sizing ---------- */

  function resize() {
    W = Math.max(1, stage.clientWidth)
    H = Math.max(1, stage.clientHeight)
    rig = W / H < 0.85 ? RIGS.tall : RIGS.wide
    if (!renderer) return
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75))
    renderer.setSize(W, H, false)
    camera.aspect = W / H
    camera.fov = rig.fov
    camera.updateProjectionMatrix()
    renderer.getDrawingBufferSize(bufSize)
    bgMat.uniforms.uRes.value.copy(bufSize)
  }

  const ro = new ResizeObserver(resize)
  ro.observe(stage)
  resize()

  /* ---------- scroll helpers ---------- */

  function scrollMetrics() {
    const rect = root.getBoundingClientRect()
    const pinH = pin.offsetHeight
    return { rect, pinH, range: Math.max(1, root.offsetHeight - pinH) }
  }

  function readProgress() {
    const { rect, range } = scrollMetrics()
    return clamp(-rect.top / range, 0, 1) * LAST
  }

  function isPinned() {
    const { rect, pinH } = scrollMetrics()
    return rect.top <= 1 && rect.bottom >= pinH - 1
  }

  function cardY(i) {
    const { rect, range } = scrollMetrics()
    return window.scrollY + rect.top + (clamp(i, 0, LAST) / LAST) * range
  }

  function scrollToY(y, smooth) {
    const lenis = window.__lenis
    if (lenis) {
      if (smooth) {
        const dist = Math.abs(y - window.scrollY)
        lenis.scrollTo(y, { duration: clamp(0.45 + dist / 2400, 0.45, 1.2), easing: easeOutCubic, force: true })
      } else {
        lenis.scrollTo(y, { immediate: true, force: true })
      }
    } else {
      window.scrollTo({ top: y, behavior: smooth && !reduced ? 'smooth' : 'auto' })
    }
  }

  function scrollByPx(d) {
    const lenis = window.__lenis
    if (lenis) lenis.scrollTo((lenis.targetScroll ?? window.scrollY) + d, { immediate: true, force: true })
    else window.scrollBy(0, d)
  }

  function goTo(i, smooth = true) {
    const t = clamp(i, 0, LAST)
    pendingNav = t
    anchor = t
    scrollToY(cardY(t), smooth)
  }

  function updatePinned() {
    const pinned = visible && isPinned()
    docEl.classList.toggle('vx-pinned', pinned)
    return pinned
  }

  function snap() {
    pendingNav = null
    if (destroyed || openIdx >= 0 || indexOpen) return
    const p = readProgress()
    if (!isPinned()) {
      anchor = p < LAST / 2 ? 0 : LAST
      return
    }
    const near = Math.round(p)
    if (Math.abs(p - near) <= 0.01) {
      anchor = near
      return
    }
    const dir = Math.sign(p - anchor)
    goTo(dir > 0 ? Math.ceil(p) : dir < 0 ? Math.floor(p) : near)
  }

  function onScroll() {
    updatePinned()
    window.clearTimeout(snapTimer)
    snapTimer = window.setTimeout(snap, 170)
  }

  /* ---------- modal plumbing (Lenis + wheel/touch block) ---------- */

  const blockOpts = { passive: false, capture: true }

  function blocker(e) {
    const t = e.target
    if (t instanceof Element && t.closest('.vx-panel, .vx-list')) return
    if (e.cancelable) e.preventDefault()
  }

  function syncModal() {
    const modal = openIdx >= 0 || indexOpen
    if (modal && !blocking) {
      blocking = true
      window.addEventListener('wheel', blocker, blockOpts)
      window.addEventListener('touchmove', blocker, blockOpts)
      const lenis = window.__lenis
      if (lenis && !lenis.isStopped) {
        lenis.stop()
        lenisStoppedByUs = true
      }
    } else if (!modal && blocking) {
      blocking = false
      window.removeEventListener('wheel', blocker, blockOpts)
      window.removeEventListener('touchmove', blocker, blockOpts)
      if (lenisStoppedByUs) {
        window.__lenis?.start()
        lenisStoppedByUs = false
      }
    }
  }

  /* ---------- caption / meter ---------- */

  function setCurrent(idx) {
    if (idx === current) return
    current = idx
    strip.style.transform = `translateY(${-idx * 1.3}em)`
    for (let k = 0; k < N; k++) {
      const on = k === idx
      const past = k < idx
      metaEls[k].classList.toggle('is-on', on)
      metaEls[k].classList.toggle('is-past', past)
      titleEls[k].classList.toggle('is-on', on)
      titleEls[k].classList.toggle('is-past', past)
      titleEls[k].setAttribute('aria-hidden', on ? 'false' : 'true')
      tickEls[k].classList.toggle('is-on', on)
      if (on) tickEls[k].setAttribute('aria-current', 'true')
      else tickEls[k].removeAttribute('aria-current')
      rowEls[k].classList.toggle('is-on', on)
    }
    if (live) announce.textContent = `${pad(idx + 1)} of ${N}: ${campaigns[idx].brand}`
  }

  /* ---------- hover / follow pill ---------- */

  function setHovered(i) {
    if (i === hovered) return
    hovered = i
    stage.classList.toggle('is-hover', i >= 0)
    if (i >= 0) {
      const card = cards[i]
      card.glint = reduced ? 2 : -0.4
      followDot.style.setProperty('--c', card.c.color)
      followName.textContent = card.c.brand
    }
    follow.classList.toggle('is-on', i >= 0 && openIdx < 0 && fineMq.matches)
  }

  function raycastAt(x, y) {
    if (!renderer) return -1
    ndc.set(x * 2 - 1, -(y * 2 - 1))
    ray.setFromCamera(ndc, camera)
    const candidates = []
    for (const card of cards) if (card.mesh.visible && card.alpha > 0.35) candidates.push(card.mesh)
    const hit = ray.intersectObjects(candidates, false)[0]
    return hit ? hit.object.userData.i : -1
  }

  function pickAtClient(cx, cy) {
    const r = stage.getBoundingClientRect()
    return raycastAt((cx - r.left) / r.width, (cy - r.top) / r.height)
  }

  /* ---------- card flight ---------- */

  function animateCard(i, to) {
    const card = cards[i]
    if (!card) return
    if (to === 1) card.roll = Math.random() < 0.5 ? -1 : 1
    card.tween = {
      from: card.op,
      to,
      t0: performance.now(),
      dur: reduced ? 0.32 : to === 1 ? 0.95 : 0.85,
      ease: reduced ? linear : to === 1 ? easeInOutCubic : easeOutQuart,
    }
  }

  function computeTarget() {
    const sr = slot.getBoundingClientRect()
    const st = stage.getBoundingClientRect()
    const sw = sr.width
    const sh = sr.height
    const cx = sr.left - st.left + sw / 2
    const cy = sr.top - st.top + sh / 2
    const F = Math.max(40, Math.min(sw, sh * 1.6))
    const tanH = Math.tan((camera.fov * Math.PI) / 360)
    const D = (CARD_W * H) / (2 * F * tanH)
    const nx = (cx / W) * 2 - 1
    const ny = 1 - (cy / H) * 2
    targetPos.set(nx * D * tanH * camera.aspect, ny * D * tanH, -D).applyMatrix4(camera.matrixWorld)
    qTilt.setFromEuler(eul.set(look.y * 0.1, -look.x * 0.14, 0))
    targetQuat.copy(camera.quaternion).multiply(qTilt)
  }

  /* ---------- case study ---------- */

  function stopCount() {
    cancelAnimationFrame(countRaf)
    countRaf = 0
  }

  function startCount(c) {
    stopCount()
    const parsed = c.stats.map(([value]) => parseStat(value))
    const fmt = (s, v) => (s.plain ? s.raw : `${s.prefix}${v.toFixed(s.decimals)}${s.suffix}`)
    if (reduced) {
      parsed.forEach((s, k) => (statEls[k].value.textContent = fmt(s, s.num)))
      return
    }
    parsed.forEach((s, k) => (statEls[k].value.textContent = fmt(s, 0)))
    const t0 = performance.now() + 420
    const tick = (now) => {
      const t = clamp((now - t0) / 900, 0, 1)
      const e = easeOutCubic(t)
      parsed.forEach((s, k) => (statEls[k].value.textContent = fmt(s, s.num * e)))
      countRaf = t < 1 ? requestAnimationFrame(tick) : 0
    }
    countRaf = requestAnimationFrame(tick)
  }

  function fillCase(i) {
    const c = campaigns[i]
    panel.style.setProperty('--c', c.color)
    kickText.textContent = `Case ${pad(i + 1)} / ${N} · ${c.year}`
    brandEl.textContent = c.brand
    caseTitle.textContent = c.title
    caseText.textContent = c.text
    c.stats.forEach(([, label], k) => (statEls[k].label.textContent = label))
    listDds[0].textContent = c.role
    listDds[1].textContent = c.channels
    cta.setAttribute('href', c.url || '#contact')
    caseEl.setAttribute('aria-label', `${c.brand} case study`)
    panel.scrollTop = 0
    panel.classList.remove('is-in')
    void panel.offsetWidth
    panel.classList.add('is-in')
    startCount(c)
  }

  function openCase(i) {
    if (destroyed || i < 0 || i > LAST || i === openIdx) return
    const wasOpen = openIdx >= 0
    if (wasOpen && renderer) animateCard(openIdx, 0)
    closeIndex(false)
    closeContact(false)
    openIdx = i
    openedAt = performance.now()
    setHovered(-1)
    follow.classList.remove('is-on')

    window.clearTimeout(snapTimer)
    scrollToY(cardY(i), false)
    anchor = i
    pendingNav = null

    if (renderer) animateCard(i, 1)
    else slotArt.getContext('2d').drawImage(cards[i].art, 0, 0)

    fillCase(i)
    root.classList.add('is-case')
    caseEl.inert = false
    syncModal()
    if (!wasOpen) requestAnimationFrame(() => closeBtn.focus({ preventScroll: true }))
  }

  function closeCase() {
    if (openIdx < 0) return
    const hadFocus = caseEl.contains(document.activeElement)
    if (renderer) animateCard(openIdx, 0)
    openIdx = -1
    root.classList.remove('is-case')
    caseEl.inert = true
    panel.classList.remove('is-in')
    stopCount()
    syncModal()
    if (hadFocus) stage.focus({ preventScroll: true })
  }

  function stepCase(step) {
    if (openIdx < 0) return
    openCase(mod(openIdx + step, N))
  }

  /* ---------- index ---------- */

  function openIndex() {
    if (openIdx >= 0) return
    closeContact(false)
    indexOpen = true
    root.classList.add('is-index')
    indexEl.inert = false
    indexBtn.setAttribute('aria-expanded', 'true')
    setHovered(-1)
    syncModal()
    const row = rowEls[Math.max(0, current)]
    requestAnimationFrame(() => {
      row?.focus({ preventScroll: true })
      row?.scrollIntoView({ block: 'nearest' })
    })
  }

  function closeIndex(returnFocus = true) {
    if (!indexOpen) return
    const hadFocus = indexEl.contains(document.activeElement)
    indexOpen = false
    root.classList.remove('is-index')
    indexEl.inert = true
    indexBtn.setAttribute('aria-expanded', 'false')
    syncModal()
    if (returnFocus && hadFocus) indexBtn.focus({ preventScroll: true })
  }

  /* ---------- contact ---------- */

  function openContact() {
    closeIndex(false)
    contactOpen = true
    pop.classList.add('is-open')
    pop.inert = false
    contactBtn.setAttribute('aria-expanded', 'true')
  }

  function closeContact(returnFocus = true) {
    if (!contactOpen) return
    const hadFocus = pop.contains(document.activeElement)
    contactOpen = false
    pop.classList.remove('is-open')
    pop.inert = true
    contactBtn.setAttribute('aria-expanded', 'false')
    if (returnFocus && hadFocus) contactBtn.focus({ preventScroll: true })
  }

  function closeAll() {
    closeContact()
    closeIndex()
    closeCase()
  }

  /* ---------- theme ---------- */

  function setTheme(next) {
    theme = next
    root.dataset.theme = theme
    themeBtn.setAttribute('aria-label', theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme')
    try {
      localStorage.setItem(THEME_KEY, theme)
    } catch {
      /* storage unavailable */
    }
  }

  /* ---------- frame loop ---------- */

  function renderScene(dt, now) {
    const oa = state.openAmount
    const m = state.themeMix

    stageU.value.lerpVectors(darkStage, lightStage, m)
    litU.value.lerpVectors(darkLit, lightLit, m)
    renderer.setClearColor(clearColor.setRGB(stageU.value.x, stageU.value.y, stageU.value.z, THREE.LinearSRGBColorSpace), 1)

    camera.rotation.set(look.y * 0.035, -look.x * 0.05, 0)
    camera.updateMatrixWorld()

    coreU.value.set(rig.ax, rig.ay, rig.z0 - rig.dz * 12)
    vTmp.copy(coreU.value).project(camera)
    const u = bgMat.uniforms
    u.uCore.value.set((vTmp.x * 0.5 + 0.5) * bufSize.x, (vTmp.y * 0.5 + 0.5) * bufSize.y)
    u.uSpin.value = state.spin
    u.uDisp.value = state.disp
    u.uTravel.value = state.travel
    u.uOpen.value = oa
    u.uLight.value = m
    u.uSeed.value = (state.time * 97.13) % 1000

    let needTarget = false
    for (const card of cards) {
      if (card.tween) {
        const tw = card.tween
        const t = clamp((now - tw.t0) / 1000 / tw.dur, 0, 1)
        card.op = tw.from + (tw.to - tw.from) * tw.ease(t)
        if (t >= 1) card.tween = null
      }
      if (card.op > 0) needTarget = true
    }
    if (needTarget) computeTarget()

    const warp = state.warp
    for (const card of cards) {
      const j = card.i
      let X = mod(j - state.disp, N)
      if (X > 11.5) X -= N

      card.hover += ((hovered === j ? 1 : 0) - card.hover) * damp(9, dt)
      if (card.hover < 1e-4) card.hover = 0
      if (card.glint < 1.6) card.glint += dt * 2.2
      const h = card.hover

      const U = rig.th0 + rig.dir * X * rig.step * (1 - warp * 0.06) + state.spin
      const cu = Math.cos(U)
      const su = Math.sin(U)
      const z = rig.z0 - X * rig.dz * (1 + warp * 0.2)
      vP.set(rig.ax + rig.r * cu, rig.ay + rig.r * su, z)
      if (h > 0) {
        vP.x -= cu * 0.32 * h
        vP.y -= su * 0.32 * h
        vTmp.copy(vP).negate().normalize().multiplyScalar(0.3 * h)
        vP.add(vTmp)
      }

      vN.set(-cu, -su, rig.tilt * (1 + h * 0.35)).normalize()
      vUp.set(0, 1, 0).addScaledVector(vN, -vN.y).normalize()
      vRight.crossVectors(vUp, vN)
      mBasis.makeBasis(vRight, vUp, vN)
      qS.setFromRotationMatrix(mBasis)

      const op = card.op
      const back = smoothstep(1.5, 11, X)
      const front = smoothstep(-0.95, -0.25, X) * (1 - back * 0.9) * (1 - smoothstep(9.5, 11.3, X))
      const dim = 1 - oa * (1 - op) * 0.6
      let alpha

      if (op > 0) {
        if (reduced) {
          if (op < 0.5) {
            card.mesh.position.copy(vP)
            card.mesh.quaternion.copy(qS)
            alpha = front * (1 - op * 2) * dim
          } else {
            card.mesh.position.copy(targetPos)
            card.mesh.quaternion.copy(targetQuat)
            alpha = op * 2 - 1
          }
        } else {
          vT.lerpVectors(vP, targetPos, op)
          const arc = Math.sin(Math.PI * op) * 0.7
          vTmp.copy(vT).negate().normalize().multiplyScalar(arc)
          vT.add(vTmp)
          card.mesh.position.copy(vT)
          qT.slerpQuaternions(qS, targetQuat, op)
          qRoll.setFromAxisAngle(Z_AXIS, Math.sin(Math.PI * op) * 0.22 * card.roll)
          qT.multiply(qRoll)
          card.mesh.quaternion.copy(qT)
          alpha = (front + (1 - front) * op) * dim
        }
      } else {
        card.mesh.position.copy(vP)
        card.mesh.quaternion.copy(qS)
        alpha = front * dim
      }

      const fog = Math.min(1, back * 0.35 * (1 - op) + oa * (1 - op) * 0.6)
      const k = 0.42 * (1 + warp * 0.9) * (1 - h * 0.25) * (1 - smoothstep(0.12, 0.85, op))
      if (Math.abs(k - card.k) > 1e-4 || (k < 1e-4 && card.k !== 0)) bend(card, k < 1e-4 ? 0 : k)

      card.mesh.scale.setScalar(1 + 0.035 * h)
      card.alpha = alpha
      card.mesh.visible = alpha > 0.002

      const mu = card.mat.uniforms
      mu.uAlpha.value = alpha
      mu.uFog.value = fog
      mu.uHover.value = h
      mu.uGlint.value = reduced ? 2 : card.glint

      const onTop = op > 0.02
      card.mat.depthTest = !onTop
      card.mesh.renderOrder = onTop ? 10 : 0
    }

    scene.updateMatrixWorld()

    let pick = -1
    if (live && fineMq.matches && ptr.inside && !(down && down.drag) && openIdx < 0 && !indexOpen) {
      pick = raycastAt(ptr.nx, ptr.ny)
    }
    setHovered(pick)

    renderer.render(scene, camera)
  }

  function frame(now) {
    raf = requestAnimationFrame(frame)
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60
    last = now
    state.time += dt

    const p = readProgress()
    if (!hintGone && p > 0.05) {
      hintGone = true
      hint.classList.add('is-gone')
    }

    const target = live ? p : state.disp
    const prev = state.disp
    state.disp += (target - state.disp) * damp(reduced ? 40 : 6, dt)
    if (Math.abs(target - state.disp) < 1e-4) state.disp = target
    const v = (state.disp - prev) / dt

    state.warp += ((reduced ? 0 : clamp(Math.abs(v) * 0.32, 0, 1.3)) - state.warp) * damp(5, dt)
    if (!reduced) state.spin += dt * 0.03 * (1 - state.openAmount * 0.7)
    state.travel = state.disp * 0.5 + (reduced ? 0 : state.time * 0.04)
    state.openAmount += ((openIdx >= 0 ? 1 : 0) - state.openAmount) * damp(5, dt)
    state.themeMix += ((theme === 'light' ? 1 : 0) - state.themeMix) * damp(8, dt)

    const lx = reduced ? 0 : ptr.inside ? ptr.nx * 2 - 1 : 0
    const ly = reduced ? 0 : ptr.inside ? -(ptr.ny * 2 - 1) : 0
    look.x += (lx - look.x) * damp(3, dt)
    look.y += (ly - look.y) * damp(3, dt)

    const ai = openIdx >= 0 ? openIdx : mod(Math.round(state.disp), N)
    accent.lerp(cards[ai].rgb, damp(3, dt))

    setCurrent(Math.round(clamp(state.disp, 0, LAST)))

    const fill = clamp(state.disp / LAST, 0, 1)
    barFill.style.transform = mobileMq.matches ? `scaleX(${fill})` : `scaleY(${fill})`

    if (fineMq.matches) {
      followPos.x += (ptr.cx - followPos.x) * 0.22
      followPos.y += (ptr.cy - followPos.y) * 0.22
      follow.style.transform = `translate3d(${followPos.x.toFixed(2)}px, ${followPos.y.toFixed(2)}px, 0)`
    }

    if (renderer) renderScene(dt, now)
  }

  function updateRunning() {
    const should = visible && !document.hidden && !destroyed
    if (should && !running) {
      running = true
      last = 0
      raf = requestAnimationFrame(frame)
    } else if (!should && running) {
      running = false
      cancelAnimationFrame(raf)
    }
  }

  /* ---------- observers ---------- */

  const ioRun = new IntersectionObserver(
    ([entry]) => {
      visible = entry.isIntersecting
      if (!visible) {
        docEl.classList.remove('vx-pinned')
        ptr.inside = false
      } else {
        updatePinned()
      }
      updateRunning()
    },
    { threshold: 0 },
  )
  ioRun.observe(root)

  const ioLive = new IntersectionObserver(
    ([entry]) => {
      if (!entry.isIntersecting || live) return
      live = true
      root.classList.add('is-live')
      ioLive.disconnect()
    },
    { threshold: 0.35 },
  )
  ioLive.observe(pin)

  const onVisibility = () => updateRunning()
  document.addEventListener('visibilitychange', onVisibility)
  window.addEventListener('scroll', onScroll, { passive: true })

  /* ---------- pointer ---------- */

  function setPointerFromEvent(e) {
    const r = pin.getBoundingClientRect()
    ptr.nx = clamp((e.clientX - r.left) / r.width, 0, 1)
    ptr.ny = clamp((e.clientY - r.top) / r.height, 0, 1)
    ptr.cx = e.clientX
    ptr.cy = e.clientY
  }

  const onPinEnter = () => docEl.classList.add('vx-over')
  const onPinLeave = () => {
    docEl.classList.remove('vx-over')
    ptr.inside = false
  }
  const onPinMove = (e) => setPointerFromEvent(e)
  pin.addEventListener('pointerenter', onPinEnter)
  pin.addEventListener('pointerleave', onPinLeave)
  pin.addEventListener('pointermove', onPinMove)

  stage.addEventListener('pointerenter', (e) => {
    ptr.inside = true
    setPointerFromEvent(e)
    if (!fineMq.matches) return
    followPos.x = e.clientX
    followPos.y = e.clientY
  })

  stage.addEventListener('pointerleave', () => {
    ptr.inside = false
    if (!down) setHovered(-1)
  })

  stage.addEventListener('pointerdown', (e) => {
    if (indexOpen) closeIndex(false)
    if (contactOpen) closeContact(false)
    if (e.button !== 0) return
    ptr.inside = true
    setPointerFromEvent(e)
    down = { x: e.clientX, y: e.clientY, lx: e.clientX, ly: e.clientY, id: e.pointerId, type: e.pointerType, drag: false }
    if (e.pointerType === 'mouse') {
      stage.classList.add('is-down')
      try {
        stage.setPointerCapture(e.pointerId)
      } catch {
        /* capture unsupported */
      }
    }
  })

  stage.addEventListener('pointermove', (e) => {
    ptr.inside = true
    setPointerFromEvent(e)
    if (!down || e.pointerId !== down.id) return
    const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y)
    if (down.type !== 'mouse') {
      if (moved > 10) down.drag = true
      return
    }
    if (!down.drag && moved > 5) {
      down.drag = true
      setHovered(-1)
    }
    if (down.drag && openIdx < 0) {
      const dy = e.clientY - down.ly
      const dx = e.clientX - down.lx
      scrollByPx(-(dy * 2.2 + dx * 1.4))
    }
    down.lx = e.clientX
    down.ly = e.clientY
  })

  const endPress = (e, cancelled) => {
    if (!down || e.pointerId !== down.id) return
    const press = down
    down = null
    stage.classList.remove('is-down')
    if (stage.hasPointerCapture?.(e.pointerId)) stage.releasePointerCapture(e.pointerId)
    if (cancelled || press.drag || openIdx >= 0) return
    let i = press.type === 'mouse' ? hovered : -1
    if (i < 0) i = pickAtClient(e.clientX, e.clientY)
    if (i >= 0) openCase(i)
  }

  stage.addEventListener('pointerup', (e) => endPress(e, false))
  stage.addEventListener('pointercancel', (e) => endPress(e, true))

  /* ---------- keyboard ---------- */

  stage.addEventListener('keydown', (e) => {
    if (openIdx >= 0 || e.altKey || e.ctrlKey || e.metaKey) return
    const base = pendingNav ?? Math.round(readProgress())
    let next = null
    switch (e.key) {
      case 'ArrowDown':
      case 'ArrowRight':
      case 'PageDown':
        next = base + 1
        break
      case 'ArrowUp':
      case 'ArrowLeft':
      case 'PageUp':
        next = base - 1
        break
      case 'Home':
        next = 0
        break
      case 'End':
        next = LAST
        break
      case 'Enter':
      case ' ':
        e.preventDefault()
        openCase(Math.max(0, current))
        return
      default:
        return
    }
    if (next < 0 || next > LAST) return
    e.preventDefault()
    goTo(next)
  })

  const onDocKey = (e) => {
    if (e.key === 'Escape') {
      if (openIdx >= 0 || indexOpen || contactOpen) {
        e.preventDefault()
        closeAll()
      }
      return
    }
    if (openIdx < 0) return
    if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
      e.preventDefault()
      stepCase(-1)
    } else if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
      e.preventDefault()
      stepCase(1)
    }
  }
  document.addEventListener('keydown', onDocKey)

  const onDocPointerDown = (e) => {
    if (contactOpen && !contactWrap.contains(e.target)) closeContact(false)
  }
  document.addEventListener('pointerdown', onDocPointerDown)

  /* ---------- UI wiring ---------- */

  themeBtn.addEventListener('click', () => setTheme(theme === 'dark' ? 'light' : 'dark'))
  indexBtn.addEventListener('click', () => (indexOpen ? closeIndex() : openIndex()))
  contactBtn.addEventListener('click', () => (contactOpen ? closeContact() : openContact()))

  copyBtn.addEventListener('click', () => {
    if (!navigator.clipboard?.writeText) return
    navigator.clipboard
      .writeText(EMAIL)
      .then(() => {
        if (destroyed) return
        copyBtn.classList.add('is-done')
        copyLive.textContent = 'Email copied'
        window.clearTimeout(copyTimer)
        copyTimer = window.setTimeout(() => {
          copyBtn.classList.remove('is-done')
          copyLive.textContent = ''
        }, 1800)
      })
      .catch(() => {})
  })

  tickEls.forEach((tick, i) => tick.addEventListener('click', () => goTo(i)))

  rowEls.forEach((row, i) => {
    row.addEventListener('pointerenter', () => indexOpen && goTo(i))
    row.addEventListener('focus', () => indexOpen && goTo(i))
    row.addEventListener('click', () => {
      closeIndex(false)
      openCase(i)
    })
  })

  caseEl.addEventListener('click', (e) => {
    if (performance.now() - openedAt < 400) return
    if (e.target === caseEl || e.target === slot || e.target === slotArt) closeCase()
  })
  closeBtn.addEventListener('click', closeCase)
  prevBtn.addEventListener('click', () => stepCase(-1))
  nextBtn.addEventListener('click', () => stepCase(1))

  cta.addEventListener('click', (e) => {
    const href = cta.getAttribute('href') || ''
    if (!href.startsWith('#')) return
    e.preventDefault()
    closeCase()
    const target = href.length > 1 ? document.getElementById(href.slice(1)) : null
    if (!target) return
    requestAnimationFrame(() => {
      const lenis = window.__lenis
      if (lenis) lenis.scrollTo(target, { offset: -100, duration: 1.4, easing: easeOutCubic })
      else target.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' })
    })
  })

  setCurrent(0)

  /* ---------- teardown ---------- */

  function destroy() {
    if (destroyed) return
    destroyed = true
    cancelAnimationFrame(raf)
    stopCount()
    window.clearTimeout(snapTimer)
    window.clearTimeout(copyTimer)
    ioRun.disconnect()
    ioLive.disconnect()
    ro.disconnect()
    document.removeEventListener('visibilitychange', onVisibility)
    document.removeEventListener('keydown', onDocKey)
    document.removeEventListener('pointerdown', onDocPointerDown)
    window.removeEventListener('scroll', onScroll)
    pin.removeEventListener('pointerenter', onPinEnter)
    pin.removeEventListener('pointerleave', onPinLeave)
    pin.removeEventListener('pointermove', onPinMove)
    openIdx = -1
    indexOpen = false
    syncModal()
    docEl.classList.remove('vx-pinned', 'vx-over')

    cards.forEach((card) => {
      if (card.img) {
        card.img.onload = null
        card.img.src = ''
      }
      card.geo?.dispose()
      card.mat?.dispose()
      card.tex?.dispose()
    })
    bgGeo?.dispose()
    bgMat?.dispose()
    if (renderer) {
      renderer.dispose()
      renderer.forceContextLoss()
    }
    root.remove()
  }

  return { destroy, root }
}

export default createVortex
