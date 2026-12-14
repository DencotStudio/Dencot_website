export const ART_W = 1024
export const ART_H = 640

const FONT = '"Anybody Variable", system-ui, sans-serif'
const M = 30

function setFont(ctx, weight, size, stretch, spacingEm) {
  ctx.font = `${weight} ${size}px ${FONT}`
  if ('fontStretch' in ctx) ctx.fontStretch = stretch
  if ('letterSpacing' in ctx) ctx.letterSpacing = `${(size * spacingEm).toFixed(2)}px`
}

function fit(ctx, lines, weight, start, stretch, spacingEm, maxW) {
  let size = start
  for (;;) {
    setFont(ctx, weight, size, stretch, spacingEm)
    if (size <= 12 || lines.every((line) => ctx.measureText(line).width <= maxW)) return size
    size -= 2
  }
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath()
  if (ctx.roundRect) {
    ctx.roundRect(x, y, w, h, r)
    return
  }
  ctx.moveTo(x + r, y)
  ctx.arcTo(x + w, y, x + w, y + h, r)
  ctx.arcTo(x + w, y + h, x, y + h, r)
  ctx.arcTo(x, y + h, x, y, r)
  ctx.arcTo(x, y, x + w, y, r)
  ctx.closePath()
}

function circle(ctx, x, y, r) {
  ctx.beginPath()
  ctx.arc(x, y, r, 0, Math.PI * 2)
  ctx.fill()
}

function drawCover(ctx, img, x, y, w, h, fy) {
  const iw = img.naturalWidth || img.width
  const ih = img.naturalHeight || img.height
  if (!iw || !ih) return
  const scale = Math.max(w / iw, h / ih)
  const sw = w / scale
  const sh = h / scale
  const sx = (iw - sw) / 2
  const sy = (ih - sh) * fy
  ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h)
}

function photoBox(ctx, img, x, y, w, h, r, fy, shade) {
  ctx.save()
  roundRect(ctx, x, y, w, h, r)
  ctx.clip()
  if (img) drawCover(ctx, img, x, y, w, h, fy)
  if (shade) {
    const g = ctx.createLinearGradient(0, 0, 0, ART_H)
    g.addColorStop(0.38, 'rgba(0,0,0,0)')
    g.addColorStop(1, 'rgba(0,0,0,0.62)')
    ctx.fillStyle = g
    ctx.fillRect(x, y, w, h)
  }
  ctx.restore()
}

/** Ring-dot + brand name. Returns the label width. */
function brandLabel(ctx, text, x, y, size, ink, cardColor, align) {
  setFont(ctx, 800, size, 'condensed', -0.02)
  const tw = ctx.measureText(text).width
  const R = size * 0.36
  const gap = size * 0.28
  const total = R * 2 + gap + tw
  const x0 = align === 'right' ? x - total : x
  ctx.fillStyle = ink
  circle(ctx, x0 + R, y, R)
  ctx.fillStyle = cardColor
  circle(ctx, x0 + R, y, R * 0.42)
  ctx.fillStyle = ink
  ctx.textAlign = 'left'
  ctx.textBaseline = 'middle'
  ctx.fillText(text, x0 + R * 2 + gap, y + size * 0.04)
  ctx.textBaseline = 'alphabetic'
  return total
}

function drawBand(ctx, c, photo) {
  photoBox(ctx, photo, M, 168, ART_W - M * 2, ART_H - 168 - M, 20, c.fy, false)

  const lines = c.headline
  const size = fit(ctx, lines, 800, 70, 'condensed', -0.025, 640)
  const lh = size * 0.94
  const cap = size * 0.72
  const block = (lines.length - 1) * lh + cap
  const first = (168 - block) / 2 + cap
  ctx.fillStyle = c.ink
  ctx.textAlign = 'left'
  lines.forEach((line, i) => ctx.fillText(line, 42, first + i * lh))

  brandLabel(ctx, c.brand, ART_W - 40, 64, 38, c.ink, c.color, 'right')
}

function drawSide(ctx, c, photo) {
  photoBox(ctx, photo, 250, M, ART_W - M - 250, ART_H - M * 2, 20, c.fy, false)

  const lines = c.headline.map((line) => line.toUpperCase())
  const size = fit(ctx, lines, 900, 116, 'extra-condensed', 0, 606 - M)
  const lh = size * 0.88
  const cap = size * 0.72
  ctx.save()
  ctx.translate(38, 606)
  ctx.rotate(-Math.PI / 2)
  ctx.fillStyle = c.ink
  ctx.textAlign = 'left'
  lines.forEach((line, i) => ctx.fillText(line, 0, cap + i * lh))
  ctx.restore()

  brandLabel(ctx, c.brand, ART_W - 56, 74, 32, '#ffffff', c.color, 'right')
}

function drawFull(ctx, c, photo) {
  photoBox(ctx, photo, 18, 18, ART_W - 36, ART_H - 36, 22, c.fy, true)

  const lines = c.headline
  const size = fit(ctx, lines, 800, 76, 'condensed', -0.03, 760)
  const lh = size * 0.92
  const last = ART_H - 62
  ctx.fillStyle = '#ffffff'
  ctx.textAlign = 'left'
  lines.forEach((line, i) => ctx.fillText(line, 58, last - (lines.length - 1 - i) * lh))

  setFont(ctx, 800, 30, 'condensed', -0.02)
  const pw = ctx.measureText(c.brand).width + 70
  const ph = 54
  const px = ART_W - 40 - pw
  const py = 40
  ctx.fillStyle = c.color
  roundRect(ctx, px, py, pw, ph, 27)
  ctx.fill()
  brandLabel(ctx, c.brand, px + 20, py + ph / 2, 30, c.ink, c.color, 'left')
}

const LAYOUTS = { band: drawBand, side: drawSide, full: drawFull }

export function drawCardArt(ctx, campaign, photo) {
  ctx.save()
  ctx.setTransform(1, 0, 0, 1, 0, 0)
  ctx.clearRect(0, 0, ART_W, ART_H)
  ctx.fillStyle = campaign.color
  ctx.fillRect(0, 0, ART_W, ART_H)
  ;(LAYOUTS[campaign.layout] || drawBand)(ctx, campaign, photo)
  ctx.restore()
}
