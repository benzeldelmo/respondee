import { RotateCcw } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { reducedMotion } from '../theme'
import TokenCoin from './TokenCoin'

// Landing: try the token loop yourself. Press Answer and a coin travels from the researcher's
// held budget to your wallet. Plays one answer by itself when it scrolls into view.
const START = { wallet: 20, held: 60, answered: 12, flights: [] }
const REWARD = 2
const NEED = 30

export default function TokenPlay() {
  const [s, setS] = useState(START)
  const box = useRef(null)
  const from = useRef(null)
  const to = useRef(null)
  const auto = useRef(false)

  function answer() {
    if (s.held < REWARD) return
    const b = box.current.getBoundingClientRect()
    const a = from.current.getBoundingClientRect()
    const w = to.current.getBoundingClientRect()
    const id = Date.now() + Math.random()
    const flight = { id, x0: a.left - b.left + a.width / 2 - 14, y0: a.top - b.top + a.height / 2 - 14, x1: w.left - b.left + w.width / 2 - 14, y1: w.top - b.top + w.height / 2 - 14 }
    const travel = reducedMotion() ? 0 : 720
    setS((v) => ({ ...v, held: v.held - REWARD, answered: v.answered + 1, flights: [...v.flights, flight] }))
    setTimeout(() => setS((v) => ({ ...v, wallet: v.wallet + REWARD, flights: v.flights.filter((f) => f.id !== id) })), travel)
  }

  useEffect(() => {
    const el = box.current
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting && !auto.current) { auto.current = true; setTimeout(answer, 700) }
    }, { threshold: 0.6 })
    io.observe(el)
    return () => io.disconnect()
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const done = s.answered - START.answered
  return (
    <div className="tp" ref={box}>
      <span className="chip chip-sample tp-example">Try it</span>
      <div className="tp-study">
        <div className="tp-study__head">
          <span className="chip chip-cat">Health Sciences</span>
          <span className="chip chip-token">+{REWARD} tokens</span>
        </div>
        <b className="tp-study__title">Sleep quality during exam week</b>
        <div className="tp-meter" aria-hidden="true"><i style={{ width: `${(s.answered / NEED) * 100}%` }} /></div>
        <div className="tp-study__row">
          <span className="muted num">{s.answered} of {NEED} answered</span>
          <button ref={from} className="btn btn-dark btn-sm" onClick={answer} disabled={s.held < REWARD}>Answer</button>
        </div>
      </div>

      <div className="tp-ledger">
        <div className="tp-cell">
          <span className="tp-cell__label">Set aside by the researcher</span>
          <span className="tp-cell__value num">{s.held}</span>
        </div>
        <div className="tp-cell tp-cell--wallet">
          <span className="tp-cell__label">Your wallet</span>
          <span className="tp-cell__value num"><span ref={to} className="tp-wallet-coin"><TokenCoin size={30} /></span>{s.wallet}</span>
        </div>
      </div>

      <p className="tp-note" aria-live="polite">
        {done === 0 ? 'Press Answer. The reward comes out of the tokens the researcher set aside when they published.'
          : done < 3 ? `+${done * REWARD} tokens. Every accepted answer is rewarded from tokens the researcher set aside up front.`
            : `You've answered ${done} questionnaires. Spend your ${s.wallet} tokens to publish your own.`}
      </p>
      {done >= 3 && <button className="btn btn-ghost btn-sm tp-reset" onClick={() => setS(START)}><RotateCcw size={15} aria-hidden="true" /> Start over</button>}

      {s.flights.map((f) => (
        <span key={f.id} className="tp-fly" style={{ '--x0': `${f.x0}px`, '--y0': `${f.y0}px`, '--x1': `${f.x1}px`, '--y1': `${f.y1}px` }} aria-hidden="true">
          <TokenCoin size={28} />
        </span>
      ))}
    </div>
  )
}
