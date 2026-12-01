import { ArrowDownLeft, ArrowUpRight, Gift, Lock, Megaphone, Play, Sparkles, Undo2 } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { api } from '../api'
import { useApp } from '../app-context'

const ICON = { welcome: Gift, welcome_grant: Gift, profile: Gift, hold: Lock, reward: ArrowDownLeft, ai: Sparkles, refund: Undo2, ad: Megaphone }

// Watch a short sponsored ad, then claim a token. The server checks the watch time and the daily limit.
function EarnWithAds({ onEarned }) {
  const { toast, refreshMe } = useApp()
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const [watching, setWatching] = useState(null) // { id, left }
  const [busy, setBusy] = useState(false)
  const load = useCallback(() => api('/ads').then(setData).catch((e) => setError(e.message)), [])
  useEffect(() => { load() }, [load])

  useEffect(() => {
    if (!watching || watching.left <= 0) return
    const t = setTimeout(() => setWatching((w) => w && { ...w, left: w.left - 1 }), 1000)
    return () => clearTimeout(t)
  }, [watching])

  async function start(ad) {
    setError('')
    try {
      await api(`/ads/${ad.id}/start`, { method: 'POST' })
      setWatching({ id: ad.id, left: ad.seconds, total: ad.seconds })
    } catch (e) { setError(e.message) }
  }

  async function claim(ad) {
    setBusy(true)
    try {
      const r = await api(`/ads/${ad.id}/claim`, { method: 'POST' })
      toast(`+${r.reward} token from ${ad.sponsor}`)
      setWatching(null)
      await Promise.all([load(), refreshMe(), onEarned()])
    } catch (e) { setError(e.message) } finally { setBusy(false) }
  }

  if (!data) return error ? <p className="notice bad" style={{ margin: 16 }}>{error}</p> : null
  const full = data.claimed_today >= data.daily_cap
  return (
    <section className="earn" aria-labelledby="earn-title">
      <div className="earn-head">
        <h2 id="earn-title">Earn tokens</h2>
        <span className="muted num">{data.claimed_today} of {data.daily_cap} today</span>
      </div>
      <p className="muted earn-note">Watch a short ad to earn 1 token, up to {data.daily_cap} a day. Everyone sees the same ads; we don't use your profile to pick them.</p>
      {error && <p className="notice bad">{error}</p>}
      <div className="ad-list">
        {data.ads.map((ad) => {
          const w = watching?.id === ad.id ? watching : null
          return (
            <article className="ad-card" key={ad.id}>
              <span className="ad-label">Sponsored · sample · {ad.sponsor}</span>
              <h3>{ad.title}</h3>
              <p className="muted">{ad.body}</p>
              {w && (
                <div className="ad-progress" role="progressbar" aria-valuemin={0} aria-valuemax={w.total} aria-valuenow={w.total - w.left} aria-label="Ad watched">
                  <i style={{ width: `${((w.total - w.left) / w.total) * 100}%` }} />
                </div>
              )}
              <div className="ad-actions">
                {ad.claimed ? <span className="chip chip-cat">Earned today</span>
                  : w && w.left > 0 ? <span className="muted num">{w.left}s left</span>
                  : w ? <button className="btn btn-brand btn-sm" disabled={busy} onClick={() => claim(ad)}>{busy ? 'Claiming…' : `Claim +${ad.reward} token`}</button>
                  : <button className="btn btn-ghost btn-sm" disabled={full || !!watching} onClick={() => start(ad)}><Play size={16} aria-hidden="true" /> Watch · +{ad.reward} token</button>}
              </div>
            </article>
          )
        })}
      </div>
      {full && <p className="muted earn-note">You've reached today's limit. Come back tomorrow.</p>}
    </section>
  )
}

export default function Wallet() {
  const [w, setW] = useState(null)
  const [error, setError] = useState('')
  const loadWallet = useCallback(() => api('/wallet').then(setW).catch((e) => setError(e.message)), [])
  useEffect(() => { loadWallet() }, [loadWallet])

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
          <EarnWithAds onEarned={loadWallet} />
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
