import { useEffect, useState } from 'react'
import { api } from '../api'
import { useApp } from '../app-context'
import StudyPost from '../components/StudyPost'

export default function MyResearch() {
  const { refreshMe, toast } = useApp()
  const [items, setItems] = useState(null)
  const [error, setError] = useState('')
  const [confirming, setConfirming] = useState(null)
  const [closing, setClosing] = useState(false)

  const load = () => api('/my-studies').then(setItems).catch((e) => setError(e.message))
  useEffect(() => { load() }, [])

  async function close(s) {
    setClosing(true)
    try {
      const r = await api(`/studies/${s.id}/close`, { method: 'POST' })
      toast(`Questionnaire closed. ${s.held - r.held} tokens returned.`)
      setConfirming(null)
      refreshMe()
      load()
    } catch (e) {
      toast(e.message)
    } finally {
      setClosing(false)
    }
  }

  return (
    <>
      <div className="col-head"><div className="col-title"><h1>My Research</h1></div></div>
      {error && <p className="notice bad" style={{ margin: 16 }}>{error}</p>}
      {items === null && !error && <div className="skeleton" style={{ height: 220, margin: 16 }} />}
      {items?.length === 0 && (
        <div className="empty">
          <h2 style={{ color: 'var(--ink)' }}>No questionnaires yet</h2>
          <p style={{ marginBottom: 16 }}>Publish a questionnaire and it shows up in the feed of every student who qualifies.</p>
          <a className="btn btn-brand" href="#/create">New questionnaire</a>
        </div>
      )}
      {items?.map((s) => (
        <div key={s.id} className="mine" style={{ borderBottom: '1px solid var(--line)' }}>
          <div>
            <StudyPost study={s} action={<a className="btn btn-dark btn-sm" href={`#/results/${s.id}`} onClick={(e) => e.stopPropagation()}>View results</a>} />
          </div>
          <div className="card-row mine-row">
            {s.status === 'closed' ? <span className="chip chip-sample">Closed</span> : <span className="num">{s.held} tokens left for rewards</span>}
            <span className="spacer" />
            {s.status === 'open' && confirming !== s.id && <button className="btn btn-ghost btn-sm" onClick={() => setConfirming(s.id)}>Close questionnaire</button>}
          </div>
          {confirming === s.id && (
            <div className="notice warn mine-row" style={{ marginBottom: 16, display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center' }}>
              <span style={{ flex: '1 1 220px' }}>Close this questionnaire? No new responses, and unused tokens come back to you.</span>
              <button className="btn btn-ghost btn-sm" onClick={() => setConfirming(null)}>Cancel</button>
              <button className="btn btn-dark btn-sm" disabled={closing} aria-busy={closing} onClick={() => close(s)}>Close questionnaire</button>
            </div>
          )}
        </div>
      ))}
    </>
  )
}
