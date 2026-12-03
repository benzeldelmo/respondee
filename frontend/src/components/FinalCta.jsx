import { useRef } from 'react'
import { reducedMotion } from '../theme'

// The closing card: a drifting grid that lights up under the pointer.
export default function FinalCta({ onPilot, onDemo }) {
  const card = useRef(null)
  function move(e) {
    const r = card.current.getBoundingClientRect()
    const x = (e.clientX - r.left) / r.width
    const y = (e.clientY - r.top) / r.height
    card.current.style.setProperty('--mx', `${x * 100}%`)
    card.current.style.setProperty('--my', `${y * 100}%`)
    if (!reducedMotion()) {
      card.current.style.setProperty('--px', (x - 0.5).toFixed(3))
      card.current.style.setProperty('--py', (y - 0.5).toFixed(3))
    }
  }
  function leave() {
    card.current.style.setProperty('--px', 0)
    card.current.style.setProperty('--py', 0)
  }
  return (
    <section className="l-final" ref={card} onPointerMove={move} onPointerLeave={leave}>
      <div className="l-final__grid" aria-hidden="true" />
      <div className="l-final__grid l-final__grid--lit" aria-hidden="true" />
      <h2>Better research starts with participation.</h2>
      <p>Real respondents. Better research. Real solutions.</p>
      <div className="l-final__actions">
        <button className="btn l-final-btn" onClick={onPilot}>Request a pilot</button>
        <button className="btn l-final-ghost" onClick={onDemo}>Try the demo</button>
      </div>
    </section>
  )
}
