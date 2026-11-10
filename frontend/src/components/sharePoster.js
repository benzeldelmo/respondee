import QRCode from 'qrcode'

// Draws the 3:4 share poster (900 x 1200) and returns a PNG data URL.
// Violet ground, wordmark, study title, white QR tile with the Respondee mark in the middle, tagline.
const W = 900
const H = 1200
const VIOLET = '#6D28D9'
const INK = '#0F0D14'
const TOKEN = '#FFE45C'

function wrap(ctx, text, maxWidth, maxLines) {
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

function roundRect(ctx, x, y, w, h, r) {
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
    await Promise.all([document.fonts.load('800 64px Figtree'), document.fonts.load('600 32px Figtree')])
  } catch { /* system font fallback */ }
  const c = document.createElement('canvas')
  c.width = W
  c.height = H
  const ctx = c.getContext('2d')
  const font = (weight, size) => `${weight} ${size}px Figtree, system-ui, sans-serif`

  // Ground: violet with a soft lighter band behind the QR
  ctx.fillStyle = VIOLET
  ctx.fillRect(0, 0, W, H)
  const glow = ctx.createRadialGradient(W / 2, 640, 80, W / 2, 640, 620)
  glow.addColorStop(0, 'rgba(255,255,255,0.14)')
  glow.addColorStop(1, 'rgba(255,255,255,0)')
  ctx.fillStyle = glow
  ctx.fillRect(0, 0, W, H)

  // Wordmark
  ctx.fillStyle = '#FFFFFF'
  ctx.textBaseline = 'alphabetic'
  ctx.font = font(800, 64)
  ctx.fillText('respondee', 80, 150)

  // Study title (up to 3 lines)
  ctx.font = font(800, 46)
  const lines = wrap(ctx, title, W - 160, 3)
  lines.forEach((l, i) => ctx.fillText(l, 80, 250 + i * 58))

  // QR tile
  const tile = 520
  const tx = (W - tile) / 2
  const ty = 250 + lines.length * 58 + 40
  ctx.save()
  ctx.shadowColor = 'rgba(15,13,20,0.28)'
  ctx.shadowBlur = 40
  ctx.shadowOffsetY = 16
  ctx.fillStyle = '#FFFFFF'
  roundRect(ctx, tx, ty, tile, tile, 44)
  ctx.fill()
  ctx.restore()

  const qr = document.createElement('canvas')
  await QRCode.toCanvas(qr, link, { errorCorrectionLevel: 'H', margin: 0, width: tile - 88, color: { dark: INK, light: '#FFFFFF' } })
  ctx.drawImage(qr, tx + 44, ty + 44)

  // Respondee mark in the middle of the QR (H correction keeps it scannable)
  const m = 104
  const mx = W / 2 - m / 2
  const my = ty + tile / 2 - m / 2
  ctx.fillStyle = '#FFFFFF'
  roundRect(ctx, mx - 10, my - 10, m + 20, m + 20, 30)
  ctx.fill()
  ctx.fillStyle = VIOLET
  roundRect(ctx, mx, my, m, m, 26)
  ctx.fill()
  ctx.fillStyle = '#FFFFFF'
  ctx.font = font(800, 76)
  ctx.textAlign = 'center'
  ctx.fillText('r', W / 2, my + m / 2 + 26)

  // Tagline and call to action
  const ay = ty + tile + 92
  ctx.font = font(800, 54)
  ctx.fillText('Be Part of the Answer.', W / 2, ay)
  ctx.font = font(600, 30)
  const cta = reward ? `Scan to answer · earn +${reward} tokens` : 'Scan to answer'
  const cw = ctx.measureText(cta).width + 56
  ctx.fillStyle = TOKEN
  roundRect(ctx, W / 2 - cw / 2, ay + 34, cw, 60, 30)
  ctx.fill()
  ctx.fillStyle = '#3D3200'
  ctx.fillText(cta, W / 2, ay + 74)
  ctx.textAlign = 'start'

  return c.toDataURL('image/png')
}
