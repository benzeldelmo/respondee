import { useEffect, useState } from 'react'

const ROUTES = [
  ['welcome', /^\/welcome$/],
  ['signup', /^\/signup$/],
  ['onboarding', /^\/onboarding$/],
  ['feed', /^\/$/],
  ['explore', /^\/explore$/],
  ['study', /^\/study\/([\w-]+)$/],
  ['create', /^\/create$/],
  ['wallet', /^\/wallet$/],
  ['my', /^\/my$/],
  ['results', /^\/results\/([\w-]+)$/],
  ['profile', /^\/profile$/],
]

export function parse(hash) {
  const path = hash.replace(/^#/, '') || '/'
  for (const [name, re] of ROUTES) {
    const m = path.match(re)
    if (m) return { name, id: m[1] }
  }
  return { name: 'feed' }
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
