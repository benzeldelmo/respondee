import { ArrowLeft, Sparkles } from 'lucide-react'
import { useEffect, useState } from 'react'
import { api } from '../api'
import { useApp } from '../app-context'
import SimpleMarkdown from '../components/SimpleMarkdown'

export default function Results({ id }) {
  const { refreshMe, toast } = useApp()
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const [ai, setAi] = useState({ stage: 'idle', text: '', error: '' }) // idle | confirm | busy | done
  const [reviewing, setReviewing] = useState(null)

  const load = () => api(`/studies/${id}/results`).then(setData).catch((e) => setError(e.message))
  useEffect(() => { load() }, [id])

  async function review(rid, verb) {
    setReviewing(rid + verb)
    try {
      await api(`/responses/${rid}/${verb}`, { method: 'POST' })
      toast(verb === 'approve' ? 'Approved. The respondent was paid.' : data.study.status === 'closed' ? 'Rejected. The reward went back to your wallet.' : 'Rejected. The reward stays in your study budget.')
      await load()
      refreshMe()
    } catch (e) {
      toast(e.message)
    } finally {
      setReviewing(null)
    }
  }

  async function insights() {
    setAi({ stage: 'busy', text: '', error: '' })
    try {
      const r = await api(`/studies/${id}/insights`, { method: 'POST' })
      setAi({ stage: 'done', text: r.summary, error: '' })
      refreshMe()
    } catch (e) {
      setAi({ stage: 'idle', text: '', error: e.message })
    }
  }

  const header = (
    <div className="col-head">
      <div className="col-title">
        <button className="icon-btn" onClick={() => history.back()} aria-label="Back"><ArrowLeft size={20} aria-hidden="true" /></button>
        <h1>Results</h1>
      </div>
    </div>
  )
  if (error) return <>{header}<p className="notice bad" style={{ margin: 16 }}>{error}</p></>
  if (!data) return <>{header}<div className="skeleton" style={{ height: 320, margin: 16 }} /></>

  const { study, stats, responses } = data
  const counted = responses.filter((r) => r.status === 'valid' || r.status === 'approved').length
  const flagged = responses.filter((r) => r.status === 'flagged')

  return (
    <>
      {header}
      <div className="page">
        <div>
          <div className="chips" style={{ marginBottom: 8 }}>
            <span className="chip chip-cat">{study.category}</span>
            {data.has_sample && <span className="chip chip-sample">Sample data</span>}
          </div>
          <h2 style={{ fontSize: 22 }}>{study.title}</h2>
          {data.has_sample && <p className="hint" style={{ marginTop: 4 }}>Seeded demo responses, not real students.</p>}
        </div>

        <div className="row2">
          <div className="panel"><div className="stat-big num">{counted}<span className="muted" style={{ fontSize: 18 }}> / {study.required_respondents}</span></div><p className="muted">responses counted</p></div>
          <div className="panel"><div className="stat-big num">{flagged.length}</div><p className="muted">need your review</p></div>
        </div>

        {flagged.length > 0 && (
          <section className="section">
            <h2>Needs review</h2>
            <p className="muted">These were flagged automatically. Flags are hints, not proof: you decide. Approving pays the respondent.</p>
            {flagged.map((r) => (
              <div key={r.id} className="panel" style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center' }}>
                <div style={{ flex: '1 1 240px' }}>
                  {r.flags.map((f) => <span key={f} className="chip chip-flag" style={{ marginRight: 6 }}>{f}</span>)}
                  <p className="hint" style={{ marginTop: 6 }}>Took {Math.round(r.duration_seconds)}s · response {r.id}</p>
                </div>
                <button className="btn btn-ghost btn-sm" disabled={!!reviewing} aria-busy={reviewing === r.id + 'reject'} onClick={() => review(r.id, 'reject')}>Reject</button>
                <button className="btn btn-dark btn-sm" disabled={!!reviewing} aria-busy={reviewing === r.id + 'approve'} onClick={() => review(r.id, 'approve')}>Approve</button>
              </div>
            ))}
          </section>
        )}

        <section className="section">
          <h2>Responses by question</h2>
          <p className="hint">Computed from {counted} counted responses. Flagged and rejected responses are left out.</p>
          {stats.map((q, i) => (
            <div key={q.id} className="panel" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <p style={{ fontWeight: 700 }}>{i + 1}. {q.text}</p>
              {q.type === 'text' ? (
                <ul style={{ paddingLeft: 18, display: 'flex', flexDirection: 'column', gap: 6 }}>
                  {q.answers.slice(0, 8).map((a, j) => <li key={j}>{a}</li>)}
                  {q.answers.length > 8 && <li className="muted">and {q.answers.length - 8} more</li>}
                </ul>
              ) : (
                <>
                  {Object.entries(q.counts).map(([opt, c]) => (
                    <div key={opt} className="bar-row">
                      <span>{q.type === 'likert' ? `${opt} ${opt === '1' ? '· Strongly disagree' : opt === '5' ? '· Strongly agree' : ''}` : opt}</span>
                      <div className="bar" aria-hidden="true"><i style={{ width: `${q.percents[opt]}%` }} /></div>
                      <span className="num" style={{ textAlign: 'right' }}>{c} · {q.percents[opt]}%</span>
                    </div>
                  ))}
                  {q.type === 'likert' && q.mean != null && <p className="num"><b>Weighted mean {q.mean.toFixed(2)}</b> <span className="muted">of 5</span></p>}
                </>
              )}
            </div>
          ))}
        </section>

        <section className="section">
          <h2>AI interpretation</h2>
          {ai.stage === 'idle' && (
            <button className="btn btn-brand" style={{ alignSelf: 'flex-start' }} onClick={() => setAi({ ...ai, stage: 'confirm' })} disabled={!counted}>
              <Sparkles size={18} aria-hidden="true" /> Generate AI insights · 3 tokens
            </button>
          )}
          {ai.stage === 'confirm' && (
            <div className="notice warn" style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center' }}>
              <span style={{ flex: '1 1 200px' }}>This uses <b>3 tokens</b>. Continue?</span>
              <button className="btn btn-ghost btn-sm" onClick={() => setAi({ ...ai, stage: 'idle' })}>Cancel</button>
              <button className="btn btn-dark btn-sm" onClick={insights}>Use 3 tokens</button>
            </div>
          )}
          {ai.stage === 'busy' && <div className="skeleton" style={{ height: 140 }} aria-label="Writing summary" />}
          {ai.error && <p className="notice bad" role="alert">{ai.error}</p>}
          {ai.stage === 'done' && (
            <div className="ai-card">
              <p className="chip chip-cat" style={{ marginBottom: 10 }}>AI-generated interpretation</p>
              <p className="hint" style={{ marginBottom: 12 }}>Based on the computed tables above. Check it against the numbers before using it.</p>
              <SimpleMarkdown text={ai.text} />
            </div>
          )}
        </section>
      </div>
    </>
  )
}
