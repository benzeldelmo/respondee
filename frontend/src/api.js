export async function api(path, { method = 'GET', body } = {}) {
  const headers = { 'Content-Type': 'application/json' }
  const session = localStorage.getItem('session')
  const uid = localStorage.getItem('userId')
  if (session) headers.Authorization = `Bearer ${session}`
  else if (uid) headers['X-User-Id'] = uid
  const res = await fetch(`/api${path}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) {
    const d = data.detail
    const msg = Array.isArray(d) ? d.map((e) => e.msg).join('; ') : d || `Request failed (${res.status})`
    const err = new Error(msg)
    err.status = res.status
    throw err
  }
  return data
}

export function timeAgo(seconds) {
  const s = Math.max(0, Date.now() / 1000 - seconds)
  if (s < 60) return 'now'
  if (s < 3600) return `${Math.floor(s / 60)}m`
  if (s < 86400) return `${Math.floor(s / 3600)}h`
  return `${Math.floor(s / 86400)}d`
}

export function initials(name = '') {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0].toUpperCase()).join('')
}

const AVATAR_TINTS = ['#E9DDFF', '#FFD9E8', '#D6F5E3', '#FFE7C7', '#D7E9FF', '#F1E4D3']
export function avatarTint(name = '') {
  let n = 0
  for (const ch of name) n = (n * 31 + ch.charCodeAt(0)) >>> 0
  return AVATAR_TINTS[n % AVATAR_TINTS.length]
}
