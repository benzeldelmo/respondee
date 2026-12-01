import { useRef } from 'react'
import { reducedMotion } from '../theme'
import TokenCoin from './TokenCoin'

// The closing card: a drifting grid that lights up under the pointer, and tokens that lean toward it.
export default function FinalCta({ onStart }) {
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
      <span className="l-final__coin l-final__coin--a" aria-hidden="true"><TokenCoin size={72} /></span>
      <span className="l-final__coin l-final__coin--b" aria-hidden="true"><TokenCoin size={48} /></span>
      <span className="l-final__coin l-final__coin--c" aria-hidden="true"><TokenCoin size={36} /></span>
      <h2>Get your answers. Be part of the answer.</h2>
      <p>Post your questionnaire in minutes. Answer questionnaires, earn tokens, and get responses you can trust.</p>
      <button className="btn l-final-btn" onClick={onStart}>Get Started</button>
    </section>
  )
}
