import { ArrowDownLeft, ArrowUpRight, Gift, Lock, Sparkles, Undo2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import { api } from '../api'

const ICON = { welcome: Gift, profile: Gift, hold: Lock, reward: ArrowDownLeft, ai: Sparkles, refund: Undo2 }

export default function Wallet() {
  const [w, setW] = useState(null)
  const [error, setError] = useState('')
  useEffect(() => { api('/wallet').then(setW).catch((e) => setError(e.message)) }, [])

  return (
    <>
      <div className="col-head"><div className="col-title"><h1>Wallet</h1></div></div>
      {error && <p className="notice bad" style={{ margin: 16 }}>{error}</p>}
      {w && (
        <>
          <div className="page">
            <div className="panel balance">
              <h2>Balance</h2>
              <div className="big num">{w.balance} <span style={{ fontSize: 18, fontWeight: 700 }}>tokens</span></div>
              <p>Tokens have no cash value and can't be transferred.</p>
            </div>
          </div>
          <h2 style={{ padding: '0 20px 8px' }}>History</h2>
          {w.transactions.length === 0 && <p className="empty">No activity yet.</p>}
          {w.transactions.map((t, i) => {
            const Icon = ICON[t.kind] || ArrowUpRight
            return (
              <div className="txn" key={i}>
                <span className="ic"><Icon size={18} aria-hidden="true" /></span>
                <span>{t.note}</span>
                <span className={`num ${t.amount > 0 ? 'plus' : 'minus'}`}>{t.amount > 0 ? '+' : '−'}{Math.abs(t.amount)}</span>
              </div>
            )
          })}
        </>
      )}
      {!w && !error && <div className="skeleton" style={{ height: 160, margin: 16 }} />}
    </>
  )
}
