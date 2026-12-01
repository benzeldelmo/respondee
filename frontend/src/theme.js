// Applies Settings > General (theme, reduce motion) to <html>. Kept in localStorage too,
// so the right theme shows before the account loads.
const KEY = 'prefs'
const media = matchMedia('(prefers-color-scheme: dark)')
let current = { theme: 'system', reduce_motion: false }

function paint() {
  const dark = current.theme === 'dark' || (current.theme === 'system' && media.matches)
  document.documentElement.dataset.theme = dark ? 'dark' : 'light'
  document.documentElement.toggleAttribute('data-reduce-motion', !!current.reduce_motion)
}

export function applyPrefs(prefs) {
  current = { ...current, ...prefs }
  try { localStorage.setItem(KEY, JSON.stringify(current)) } catch { /* private mode */ }
  paint()
}

export function loadPrefs() {
  try { current = { ...current, ...JSON.parse(localStorage.getItem(KEY) || '{}') } } catch { /* ignore */ }
  paint()
  media.addEventListener('change', () => current.theme === 'system' && paint())
}

export const reducedMotion = () =>
  document.documentElement.hasAttribute('data-reduce-motion') || matchMedia('(prefers-reduced-motion: reduce)').matches
