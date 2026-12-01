// WCAG contrast check for the app's color tokens, light and dark.
// Reads :root and :root[data-theme='dark'] from src/styles.css and checks each text/surface pair.
// Run: node scripts/contrast-audit.mjs   (exits 1 when a pair fails)
import { readFileSync } from 'node:fs'

const css = readFileSync(new URL('../src/styles.css', import.meta.url), 'utf8')
const block = (re) => Object.fromEntries([...(css.match(re)?.[1] || '').matchAll(/--([\w-]+):\s*(#[0-9a-fA-F]{3,6})/g)].map((m) => [m[1], m[2]]))
const light = block(/:root\s*\{([^}]*)\}/)
const dark = { ...light, ...block(/:root\[data-theme='dark'\]\s*\{([^}]*)\}/) }

const hex = (h) => { h = h.replace('#', ''); if (h.length === 3) h = [...h].map((c) => c + c).join(''); return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255) }
const lum = (h) => { const [r, g, b] = hex(h).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)); return 0.2126 * r + 0.7152 * g + 0.0722 * b }
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05) }

// [text, surface, minimum, where it's used]
const PAIRS = [
  ['ink', 'bg', 4.5, 'body text'], ['ink', 'surface', 4.5, 'card text'], ['ink', 'hover', 4.5, 'hovered rows'],
  ['ink-2', 'surface', 4.5, 'legal body'], ['muted', 'bg', 4.5, 'hints'], ['muted', 'surface', 4.5, 'card hints'],
  ['muted', 'hover', 4.5, 'tab labels on hover fill'], ['brand', 'bg', 3, 'wordmark, large brand text'],
  ['brand-ink', 'brand-soft', 4.5, 'category chips'], ['brand-ink', 'bg', 4.5, 'brand links'],
  ['danger', 'danger-soft', 4.5, 'flag chips'], ['danger', 'surface', 4.5, 'errors'], ['ok', 'ok-soft', 4.5, 'success chips'],
  ['ok', 'surface', 4.5, 'token gains'], ['warn-ink', 'warn-bg', 4.5, 'warning notices'], ['token-ink', 'token', 4.5, 'token chips'],
  ['on-ink', 'ink', 4.5, 'dark buttons'], ['field-line', 'surface', 3, 'form field borders (UI)'], ['field-line', 'bg', 3, 'form field borders on page (UI)'],
]
const WHITE_ON = [['brand', 4.5, 'brand buttons (white text)']]

let failed = 0
for (const [name, t] of [['light', light], ['dark', dark]]) {
  console.log(`\n${name}`)
  for (const [fg, bg, min, use] of PAIRS) {
    const r = ratio(t[fg], t[bg]); const ok = r >= min; if (!ok) failed++
    console.log(`${ok ? 'ok  ' : 'FAIL'} ${r.toFixed(2).padStart(5)} ≥ ${min}  ${fg} on ${bg}  (${use})`)
  }
  for (const [bg, min, use] of WHITE_ON) {
    const r = ratio('#ffffff', t[bg]); const ok = r >= min; if (!ok) failed++
    console.log(`${ok ? 'ok  ' : 'FAIL'} ${r.toFixed(2).padStart(5)} ≥ ${min}  white on ${bg}  (${use})`)
  }
}
console.log(failed ? `\n${failed} pair(s) fail` : '\nAll pairs pass')
process.exit(failed ? 1 : 0)
