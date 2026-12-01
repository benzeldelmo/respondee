import { optionLabel } from '../data/questionTypes'
import { roundRect, wrap } from './sharePoster'

// Draws a results summary card (1200 px wide) for slides and chats, and returns a PNG blob.
// Shows up to 4 choice or Likert questions; text answers stay in the PDF.
const W = 1200
const PAD = 72
const VIOLET = '#6D28D9'
const INK = '#0F0D14'
const MUTED = '#6B6578'
const LINE = '#EBE9F0'

export async function drawSummaryImage(d) {
  try { await Promise.all(['900 34px Figtree', '800 46px Figtree', '700 26px Figtree', '500 22px Figtree'].map((f) => document.fonts.load(f))) } catch { /* fallback */ }
  const font = (w, s) => `${w} ${s}px Figtree, system-ui, sans-serif`
  const qs = d.stats.filter((q) => q.counts).slice(0, 4)
  const counted = d.responses.filter((r) => r.status === 'valid' || r.status === 'approved').length
  const sample = d.responses.some((r) => r.sample)

  const measure = document.createElement('canvas').getContext('2d')
  measure.font = font(800, 46)
  const titleLines = wrap(measure, d.study.title, W - PAD * 2, 2)
  measure.font = font(700, 26)
  const blocks = qs.map((q) => {
    const lines = wrap(measure, q.text, W - PAD * 2, 2)
    const rows = Object.keys(q.counts).length
    return { q, lines, h: lines.length * 34 + 14 + rows * 40 + (q.mean != null ? 40 : 0) + 36 }
  })
  const H = PAD + 40 + 44 + titleLines.length * 56 + 44 + 30 + blocks.reduce((a, b) => a + b.h, 0) + 60 + PAD

  const c = Object.assign(document.createElement('canvas'), { width: W, height: H + blocks.length * 40 })
  const ctx = c.getContext('2d')
  ctx.fillStyle = '#FFFFFF'
  ctx.fillRect(0, 0, W, H)
  ctx.fillStyle = VIOLET
  ctx.fillRect(0, 0, W, 10)

  let y = PAD + 30
  ctx.fillStyle = VIOLET
  ctx.font = font(900, 34)
  ctx.fillText('respondee', PAD, y)
  ctx.fillStyle = MUTED
  ctx.font = font(700, 20)
  ctx.textAlign = 'right'
  ctx.fillText('RESULTS SUMMARY', W - PAD, y)
  ctx.textAlign = 'left'

  y += 74
  ctx.fillStyle = INK
  ctx.font = font(800, 46)
  titleLines.forEach((l, i) => ctx.fillText(l, PAD, y + i * 56))
  y += (titleLines.length - 1) * 56 + 48
  ctx.fillStyle = MUTED
  ctx.font = font(500, 24)
  ctx.fillText(`${counted} responses counted · ${d.community_name}${sample ? ' · includes sample data' : ''}`, PAD, y)
  y += 30
  ctx.fillStyle = LINE
  ctx.fillRect(PAD, y, W - PAD * 2, 2)
  y += 20

  const labelW = 300
  const valueW = 140
  const trackX = PAD + labelW
  const trackW = W - PAD * 2 - labelW - valueW - 20
  blocks.forEach(({ q, lines }, i) => {
    y += i === 0 ? 36 : 76
    ctx.fillStyle = INK
    ctx.font = font(700, 26)
    lines.forEach((l, k) => ctx.fillText(k === 0 ? `${d.stats.indexOf(q) + 1}. ${l}` : l, PAD, y + k * 34))
    y += (lines.length - 1) * 34 + 14
    for (const [opt, n] of Object.entries(q.counts)) {
      y += 40
      ctx.fillStyle = INK
      ctx.font = font(500, 22)
      const label = optionLabel(q, opt)
      ctx.fillText(wrap(ctx, label, labelW - 20, 1)[0], PAD, y)
      ctx.fillStyle = '#EFECF4'
      roundRect(ctx, trackX, y - 16, trackW, 14, 7)
      ctx.fill()
      const pw = Math.max(0, (trackW * q.percents[opt]) / 100)
      if (pw > 0) {
        ctx.fillStyle = VIOLET
        roundRect(ctx, trackX, y - 16, Math.max(pw, 14), 14, 7)
        ctx.fill()
      }
      ctx.fillStyle = INK
      ctx.font = font(700, 22)
      ctx.textAlign = 'right'
      ctx.fillText(`${n} · ${q.percents[opt]}%`, W - PAD, y)
      ctx.textAlign = 'left'
    }
    if (q.mean != null) {
      y += 40
      ctx.fillStyle = INK
      ctx.font = font(700, 22)
      ctx.fillText(`${q.type === 'likert' ? 'Weighted mean' : 'Average'} ${q.mean.toFixed(2)} of ${q.max ?? 5}`, PAD, y)
    }
  })

  y += 64
  ctx.fillStyle = LINE
  ctx.fillRect(PAD, y, W - PAD * 2, 2)
  y += 44
  ctx.fillStyle = MUTED
  ctx.font = font(500, 20)
  ctx.fillText(`Generated with Respondee · ${new Date().toLocaleDateString('en-PH', { dateStyle: 'medium' })}`, PAD, y)

  const out = Object.assign(document.createElement('canvas'), { width: W, height: Math.ceil(y + PAD - 20) })
  out.getContext('2d').drawImage(c, 0, 0)
  return new Promise((resolve) => out.toBlob(resolve, 'image/png'))
}
