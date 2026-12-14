function roundRect(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2)
  ctx.beginPath()
  ctx.moveTo(x + rr, y)
  ctx.arcTo(x + w, y, x + w, y + h, rr)
  ctx.arcTo(x + w, y + h, x, y + h, rr)
  ctx.arcTo(x, y + h, x, y, rr)
  ctx.arcTo(x, y, x + w, y, rr)
  ctx.closePath()
}

function fitLines(ctx, lines, maxW, startPx, minPx = 28) {
  let size = startPx
  while (size > minPx) {
    ctx.font = ctx._fontSpec(size)
    if (lines.every((l) => ctx.measureText(l).width <= maxW)) break
    size -= 2
  }
  return size
}

function drawBrandLabel(ctx, text, x, y, size, ink, align = 'right') {
  ctx.save()
  ctx.font = `800 ${size}px Anybody, "Anybody Variable", system-ui, sans-serif`
  ctx.letterSpacing = '-0.02em'
  const tw = ctx.measureText(text).width
  let left = x
  if (align === 'right') left = x - tw
  else if (align === 'center') left = x - tw / 2
  left = Math.max(24, Math.min(left, 1024 - 24 - tw))
  ctx.fillStyle = ink
  ctx.textBaseline = 'middle'
  ctx.textAlign = 'left'
  ctx.fillText(text, left, y)
  ctx.restore()
}

function drawPhoto(ctx, img, x, y, w, h, r, fy = 0.5) {
  if (!img) return
  ctx.save()
  roundRect(ctx, x, y, w, h, r)
  ctx.clip()
  const iw = img.naturalWidth || img.width
  const ih = img.naturalHeight || img.height
  const scale = Math.max(w / iw, h / ih)
  const dw = iw * scale
  const dh = ih * scale
  const dx = x + (w - dw) / 2
  const dy = y + (h - dh) * fy
  ctx.drawImage(img, dx, dy, dw, dh)
  ctx.restore()
}

export function createCardTexture(item, img) {
  const canvas = document.createElement('canvas')
  canvas.width = 1024
  canvas.height = 640
  const ctx = canvas.getContext('2d')
  const m = 30
  const colour = item.colour
  const ink = item.ink

  ctx.fillStyle = colour
  ctx.fillRect(0, 0, 1024, 640)

  ctx._fontSpec = (size, weight = 800, stretch = '72%') =>
    `${weight} ${stretch} ${size}px Anybody, "Anybody Variable", system-ui, sans-serif`

  const lines = item.headline

  if (item.layout === 'band') {
    drawPhoto(ctx, img, m, 168, 1024 - m * 2, 640 - 168 - m, 20, item.fy)
    ctx.fillStyle = ink
    ctx.textAlign = 'left'
    ctx.textBaseline = 'middle'
    const size = fitLines(ctx, lines, 640, 70)
    ctx.font = ctx._fontSpec(size)
    ctx.letterSpacing = '-0.025em'
    const lh = size * 0.94
    const blockH = lines.length * lh
    let y = (168 - blockH) / 2 + lh * 0.5
    lines.forEach((line) => {
      ctx.fillText(line, 42, y)
      y += lh
    })
    drawBrandLabel(ctx, item.brand, 1024 - 40, 64, 38, ink)
  } else if (item.layout === 'side') {
    drawPhoto(ctx, img, 250, m, 1024 - 250 - m, 640 - m * 2, 20, item.fy)
    ctx.save()
    ctx.fillStyle = ink
    ctx.translate(38, 606)
    ctx.rotate(-Math.PI / 2)
    const size = fitLines(ctx, lines.map((l) => l.toUpperCase()), 540, 116, 36)
    ctx.font = `900 50% ${size}px Anybody, "Anybody Variable", system-ui, sans-serif`
    ctx.letterSpacing = '-0.03em'
    ctx.textAlign = 'left'
    ctx.textBaseline = 'top'
    const lh = size * 0.88
    lines.forEach((line, i) => {
      ctx.fillText(line.toUpperCase(), 0, i * lh)
    })
    ctx.restore()
    drawBrandLabel(ctx, item.brand, 1024 - 56, 74, 32, '#fff')
  } else {
    drawPhoto(ctx, img, 18, 18, 1024 - 36, 640 - 36, 22, item.fy)
    const g = ctx.createLinearGradient(0, 640 * 0.38, 0, 640)
    g.addColorStop(0, 'rgba(0,0,0,0)')
    g.addColorStop(1, 'rgba(0,0,0,0.62)')
    ctx.fillStyle = g
    roundRect(ctx, 18, 18, 1024 - 36, 640 - 36, 22)
    ctx.fill()
    ctx.fillStyle = '#fff'
    ctx.textAlign = 'left'
    ctx.textBaseline = 'alphabetic'
    const size = fitLines(ctx, lines, 900, 76)
    ctx.font = ctx._fontSpec(size)
    ctx.letterSpacing = '-0.03em'
    const lh = size * 0.92
    let y = 640 - 62 - (lines.length - 1) * lh
    lines.forEach((line) => {
      ctx.fillText(line, 58, y)
      y += lh
    })
    drawBrandLabel(ctx, item.brand, 1024 - 42, 58, 30, '#fff')
  }

  return canvas
}

export function loadImage(url) {
  return new Promise((resolve) => {
    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.onload = () => resolve(img)
    img.onerror = () => resolve(null)
    img.src = url
  })
}
