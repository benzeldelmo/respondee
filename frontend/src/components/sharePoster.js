import QRCode from 'qrcode'

// Draws the 3:4 share poster (900 x 1200) and returns a PNG data URL.
// Violet ground, wordmark, study title, white QR tile with the Respondee mark in the middle, tagline.
const W = 900
const H = 1200
const VIOLET = '#6D28D9'
const INK = '#0F0D14'
const TOKEN = '#FFE45C'

export function wrap(ctx, text, maxWidth, maxLines) {
  const words = text.split(/\s+/)
  const lines = []
  let line = ''
  for (const w of words) {
    const test = line ? `${line} ${w}` : w
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line)
      line = w
    } else line = test
  }
  if (line) lines.push(line)
  if (lines.length > maxLines) {
    const kept = lines.slice(0, maxLines)
    let last = kept[maxLines - 1]
    while (ctx.measureText(`${last}…`).width > maxWidth && last.includes(' ')) last = last.slice(0, last.lastIndexOf(' '))
    kept[maxLines - 1] = `${last}…`
    return kept
  }
  return lines
}

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.arcTo(x + w, y, x + w, y + h, r)
  ctx.arcTo(x + w, y + h, x, y + h, r)
  ctx.arcTo(x, y + h, x, y, r)
  ctx.arcTo(x, y, x + w, y, r)
  ctx.closePath()
}

export async function drawSharePoster({ link, title, reward }) {
  try {
    await Promise.all(['800 58px Figtree', '700 30px Figtree', '600 26px Figtree', '600 30px Figtree'].map((f) => document.fonts.load(f)))
  } catch { /* system font fallback */ }
  const c = document.createElement('canvas')
  c.width = W
  c.height = H
  const ctx = c.getContext('2d')
  const font = (weight, size) => `${weight} ${size}px Figtree, system-ui, sans-serif`
  const CX = W / 2
  const SOFT = 'rgba(255,255,255,0.74)'

  // Ground: violet with a soft lighter band behind the QR
  ctx.fillStyle = VIOLET
  ctx.fillRect(0, 0, W, H)
  const glow = ctx.createRadialGradient(CX, 640, 80, CX, 640, 620)
  glow.addColorStop(0, 'rgba(255,255,255,0.14)')
  glow.addColorStop(1, 'rgba(255,255,255,0)')
  ctx.fillStyle = glow
  ctx.fillRect(0, 0, W, H)

  // One centered column. Scale: title 58/800 > CTA 30/700 + token pill > eyebrow and tagline 26/500-600 (soft) ; wordmark is the small brand mark.
  ctx.textAlign = 'center'
  ctx.textBaseline = 'alphabetic'

  // Brand mark, small, top
  ctx.fillStyle = '#FFFFFF'
  ctx.font = font(800, 40)
  ctx.fillText('respondee', CX, 112)

  // Measure the middle stack so it sits centered between the brand and the footer
  ctx.font = font(800, 58)
  let lines = wrap(ctx, title, W - 180, 3)
  // Balance the lines: narrow the box while the line count holds, so no word sits alone
  const cut = (ls) => ls[ls.length - 1].endsWith('…')
  if (!cut(lines)) {
    for (let w = W - 200; lines.length > 1 && w > 300; w -= 20) {
      const tryLines = wrap(ctx, title, w, 3)
      if (tryLines.length !== lines.length || cut(tryLines)) break
      lines = tryLines
    }
  }
  const LINE = 66, TILE = 480, PILL = 58
  const stack = 30 + 26 + lines.length * LINE + 40 + TILE + 46 + PILL
  const top = 160 + Math.max(0, (1060 - 160 - stack) / 2)

  // Eyebrow: quiet context
  ctx.fillStyle = SOFT
  ctx.font = font(600, 26)
  ctx.fillText("You're invited to answer", CX, top + 26)

  // Study title: the hero
  ctx.fillStyle = '#FFFFFF'
  ctx.font = font(800, 58)
  const t0 = top + 30 + 26 + 46
  lines.forEach((l, i) => ctx.fillText(l, CX, t0 + i * LINE))

  // QR tile
  const tx = (W - TILE) / 2
  const ty = t0 + (lines.length - 1) * LINE + 20 + 40
  ctx.save()
  ctx.shadowColor = 'rgba(15,13,20,0.28)'
  ctx.shadowBlur = 40
  ctx.shadowOffsetY = 16
  ctx.fillStyle = '#FFFFFF'
  roundRect(ctx, tx, ty, TILE, TILE, 40)
  ctx.fill()
  ctx.restore()

  const qr = document.createElement('canvas')
  await QRCode.toCanvas(qr, link, { errorCorrectionLevel: 'H', margin: 0, width: TILE - 80, color: { dark: INK, light: '#FFFFFF' } })
  ctx.drawImage(qr, tx + 40, ty + 40)

  // Respondee mark in the middle of the QR (H correction keeps it scannable)
  const m = 96
  const mx = CX - m / 2
  const my = ty + TILE / 2 - m / 2
  ctx.fillStyle = '#FFFFFF'
  roundRect(ctx, mx - 10, my - 10, m + 20, m + 20, 28)
  ctx.fill()
  ctx.fillStyle = VIOLET
  roundRect(ctx, mx, my, m, m, 24)
  ctx.fill()
  ctx.fillStyle = '#FFFFFF'
  ctx.font = font(800, 70)
  ctx.fillText('r', CX, my + m / 2 + 24)

  // Call to action: "Scan to answer" + token pill, centered as one pair
  const ry = ty + TILE + 46
  ctx.font = font(700, 30)
  const scan = 'Scan to answer'
  const sw = ctx.measureText(scan).width
  let pw = 0
  const tokens = reward ? `+${reward} tokens` : ''
  if (tokens) { ctx.font = font(800, 28); pw = ctx.measureText(tokens).width + 44 }
  const gap = tokens ? 18 : 0
  const x0 = CX - (sw + gap + pw) / 2
  ctx.textAlign = 'start'
  ctx.fillStyle = '#FFFFFF'
  ctx.font = font(700, 30)
  ctx.fillText(scan, x0, ry + PILL / 2 + 11)
  if (tokens) {
    const px = x0 + sw + gap
    ctx.fillStyle = TOKEN
    roundRect(ctx, px, ry, pw, PILL, PILL / 2)
    ctx.fill()
    ctx.fillStyle = '#3D3200'
    ctx.font = font(800, 28)
    ctx.fillText(tokens, px + 22, ry + PILL / 2 + 10)
  }

  // Tagline: quiet sign-off at the foot
  ctx.textAlign = 'center'
  ctx.fillStyle = SOFT
  ctx.font = font(600, 30)
  ctx.fillText('Be Part of the Answer.', CX, H - 72)
  ctx.textAlign = 'start'

  return c.toDataURL('image/png')
}
