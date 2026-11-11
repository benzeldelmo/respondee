import { useEffect, useState } from 'react'

const ROUTES = [
  ['welcome', /^\/welcome$/],
  ['signup', /^\/signup$/],
  ['login', /^\/login$/],
  ['forgot', /^\/forgot$/],
  ['reset', /^\/reset$/],
  ['onboarding', /^\/onboarding$/],
  ['feed', /^\/$/],
  ['explore', /^\/explore$/],
  ['study', /^\/study\/([\w-]+)$/],
  ['create', /^\/create$/],
  ['wallet', /^\/wallet$/],
  ['my', /^\/my$/],
  ['results', /^\/results\/([\w-]+)$/],
  ['profile', /^\/profile$/],
  ['settings', /^\/settings$/],
  ['print', /^\/print\/([\w-]+)$/],
  ['admin', /^\/admin(?:\/([\w-]+))?$/],
  ['invite', /^\/invite\/([\w-]+)$/],
  ['privacy', /^\/privacy$/],
  ['terms', /^\/terms$/],
  ['contact', /^\/contact$/],
]

export function parse(hash) {
  const [path, qs = ''] = (hash.replace(/^#/, '') || '/').split('?')
  const query = Object.fromEntries(new URLSearchParams(qs))
  for (const [name, re] of ROUTES) {
    const m = (path || '/').match(re)
    if (m) return { name, id: m[1], query }
  }
  return { name: 'feed', query }
}

export function go(path) {
  window.location.hash = path
}

export function useRoute() {
  const [route, setRoute] = useState(() => parse(window.location.hash))
  useEffect(() => {
    const on = () => {
      setRoute(parse(window.location.hash))
      window.scrollTo(0, 0)
    }
    window.addEventListener('hashchange', on)
    return () => window.removeEventListener('hashchange', on)
  }, [])
  return route
}

export function studyLink(id) {
  return `${window.location.origin}${window.location.pathname}#/study/${id}`
}

// The public link inside share links and QR codes. VITE_PUBLIC_URL points it at a deployed site.
export function inviteLink(token) {
  const base = (import.meta.env.VITE_PUBLIC_URL || window.location.origin).replace(/\/$/, '')
  return `${base}/#/invite/${token}`
}

// Where to go after sign-up / onboarding (set by the invite page)
const NEXT_KEY = 'respondee.next'
export function setNext(path) {
  try { sessionStorage.setItem(NEXT_KEY, path) } catch { /* storage blocked */ }
}
export function takeNext() {
  try {
    const v = sessionStorage.getItem(NEXT_KEY)
    sessionStorage.removeItem(NEXT_KEY)
    return v
  } catch { return null }
}
