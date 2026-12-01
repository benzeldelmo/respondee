import { useEffect, useRef, useState } from 'react'
import { go, parse } from '../router'

// One spotlight: the page dims, the New study button stays lit, a short note sits beside it.
const PAD = 8
const KEY = (id) => `respondee.spotlight.${id}`

export function tourSeen(userId) {
  try { return localStorage.getItem(KEY(userId)) === '1' } catch { return false }
}

const findButton = () => [...document.querySelectorAll('[data-spot="new-study"]')].find((el) => el.getClientRects().length > 0)

export default function Spotlight({ userId, onClose }) {
  const [rect, setRect] = useState(null)
  const btn = useRef(null)

  const close = () => {
    try { localStorage.setItem(KEY(userId), '1') } catch { /* private mode: it may show again */ }
    onClose()
  }

  useEffect(() => {
    if (parse(window.location.hash).name !== 'feed') go('/')
    let tries = 0
    let timer
    const look = () => {
      const el = findButton()
      if (el) setRect(el.getBoundingClientRect())
      else if (tries++ < 40) timer = setTimeout(look, 50)
    }
    look()
    const track = () => { const el = findButton(); if (el) setRect(el.getBoundingClientRect()) }
    addEventListener('resize', track)
    return () => { clearTimeout(timer); removeEventListener('resize', track) }
  }, [])

  useEffect(() => {
    btn.current?.focus({ preventScroll: true })
    const onKey = (e) => { if (e.key === 'Escape') close() }
    addEventListener('keydown', onKey)
    return () => removeEventListener('keydown', onKey)
  })

  if (!rect) return null
  const hole = { top: rect.top - PAD, left: rect.left - PAD, width: rect.width + PAD * 2, height: rect.height + PAD * 2 }
  const w = Math.min(320, innerWidth - 32)
  const above = hole.top > innerHeight / 2 // the phone tab bar sits at the bottom: put the note above it
  const style = {
    width: w,
    left: Math.min(Math.max(16, hole.left + hole.width / 2 - w / 2), innerWidth - w - 16),
    ...(above ? { bottom: innerHeight - hole.top + 12 } : { top: hole.top + hole.height + 12 }),
  }

  return (
    <div className="spot-layer" role="dialog" aria-modal="true" aria-labelledby="spot-title">
      <div className="spot-hole" style={hole} />
      <div className="spot-card" style={style}>
        <h2 id="spot-title">Start a questionnaire here</h2>
        <p>Tap here to write your questionnaire, choose who can answer, and share it with students who fit.</p>
        <div className="spot-actions">
          <button ref={btn} className="btn btn-brand btn-sm" onClick={close}>Got it</button>
        </div>
      </div>
    </div>
  )
}
