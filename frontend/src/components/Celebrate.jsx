import { useEffect, useRef, useState } from 'react'
import { reducedMotion } from '../theme'

const COLORS = ['var(--token)', 'var(--brand)', '#c4b5fd', 'var(--token)']

// One orchestrated moment: tokens count up while coins fall. Reduced motion shows the final state.
export default function Celebrate({ amount, title, body, primary, onClose }) {
  const reduce = reducedMotion()
  const [shown, setShown] = useState(reduce ? amount : 0)
  const btn = useRef(null)

  useEffect(() => {
    btn.current?.focus()
    const esc = (e) => e.key === 'Escape' && onClose()
    addEventListener('keydown', esc)
    return () => removeEventListener('keydown', esc)
  }, [onClose])

  useEffect(() => {
    if (reduce || !amount) return setShown(amount)
    let raf
    const t0 = performance.now()
    const tick = (t) => {
      const k = Math.min(1, (t - t0) / 900)
      setShown(Math.round(amount * (1 - Math.pow(1 - k, 3))))
      if (k < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [amount, reduce])

  return (
    <div className="celebrate-backdrop" onClick={(e) => e.target === e.currentTarget && onClose()}>
      {!reduce && (
        <div className="coins" aria-hidden="true">
          {Array.from({ length: 28 }, (_, i) => (
            <i key={i} style={{ left: `${(i * 37) % 100}%`, background: COLORS[i % 4], animationDelay: `${(i % 7) * 70}ms`, '--drift': `${((i % 5) - 2) * 18}px`, '--spin': `${(i % 2 ? 1 : -1) * 280}deg` }} />
          ))}
        </div>
      )}
      <div className="celebrate" role="dialog" aria-modal="true" aria-labelledby="celebrate-title">
        {amount > 0 && <div className="celebrate-amount num" aria-label={`plus ${amount} tokens`}>+{shown}<span>tokens</span></div>}
        <h2 id="celebrate-title">{title}</h2>
        <p>{body}</p>
        <a ref={btn} className="btn btn-brand btn-block" href={primary.href} onClick={onClose}>{primary.label}</a>
        <button className="btn btn-ghost btn-block" onClick={onClose}>Close</button>
      </div>
    </div>
  )
}
