import { ArrowLeft, FileText, Image, Sheet, Sparkles, Users } from 'lucide-react'
import { useEffect, useState } from 'react'
import { api, download, saveBlob } from '../api'
import { drawSummaryImage } from '../components/summaryImage'
import { useApp } from '../app-context'
import QuestionStats from '../components/QuestionStats'
import StimulusGallery from '../components/StimulusGallery'
import SimpleMarkdown from '../components/SimpleMarkdown'

export default function Results({ id }) {
  const { refreshMe, toast } = useApp()
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const [ai, setAi] = useState({ stage: 'idle', text: '', error: '' }) // idle | confirm | busy | done
  const [reviewing, setReviewing] = useState(null)
  const [exporting, setExporting] = useState('')

  async function exportFile(kind) {
    setExporting(kind)
    try {
      const slug = data.study.title.replace(/[^\w]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'study'
      if (kind === 'csv') await download(`/studies/${id}/export.csv`, `respondee-${slug}-responses.csv`)
      else saveBlob(await drawSummaryImage(await api(`/studies/${id}/export`)), `respondee-${slug}-summary.png`)
    } catch (e) {
      toast(e.message)
    } finally {
      setExporting('')
    }
  }

  const load = () => api(`/studies/${id}/results`).then((d) => {
    setData(d)
    // Show the last AI interpretation again instead of charging for a new one
    if (d.insight) setAi((a) => (a.text ? a : { stage: 'done', text: d.insight, error: '' }))
  }).catch((e) => setError(e.message))
  useEffect(() => { load() }, [id])

  async function review(rid, verb) {
    setReviewing(rid + verb)
    try {
      await api(`/responses/${rid}/${verb}`, { method: 'POST' })
      toast(verb === 'approve' ? 'Approved. The respondent got their tokens.' : data.study.status === 'closed' ? 'Rejected. The reward went back to your wallet.' : 'Rejected. The reward stays set aside for this questionnaire.')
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
            {data.verification?.official && <span className="chip chip-cat">Official research platform</span>}
          </div>
          <h2 style={{ fontSize: 22 }}>{study.title}</h2>
        </div>

        <StimulusGallery items={study.stimuli} />

        <div className="row2">
          <div className="panel"><div className="stat-big num">{counted}<span className="muted" style={{ fontSize: 18 }}> / {study.required_respondents}</span></div><p className="muted">responses counted</p></div>
          <div className="panel"><div className="stat-big num">{flagged.length}</div><p className="muted">need your review</p></div>
        </div>
        {data.verification?.total > 0 && (
          <p className="notice good num">{data.verification.verified} of {data.verification.total} respondents are verified {data.verification.short} students.</p>
        )}

        {flagged.length > 0 && (
          <section className="section">
            <h2>Needs review</h2>
            <p className="muted">These were flagged automatically. Flags are hints, not proof: you decide. Approving gives the respondent their tokens.</p>
            {flagged.map((r) => (
              <div key={r.id} className="panel" style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center' }}>
                <div style={{ flex: '1 1 240px' }}>
                  {r.flags.map((f) => <span key={f} className="chip chip-flag" style={{ marginRight: 6 }}>{f}</span>)}
                  <p className="hint" style={{ marginTop: 6 }}><b>{r.name || 'Anonymous'}</b>{r.verified && ' · verified student'} · took {Math.round(r.duration_seconds)}s</p>
                </div>
                <button className="btn btn-ghost btn-sm" disabled={!!reviewing} aria-busy={reviewing === r.id + 'reject'} onClick={() => review(r.id, 'reject')}>Reject</button>
                <button className="btn btn-dark btn-sm" disabled={!!reviewing} aria-busy={reviewing === r.id + 'approve'} onClick={() => review(r.id, 'approve')}>Approve</button>
              </div>
            ))}
          </section>
        )}

        <section className="section" aria-labelledby="export-title">
          <h2 id="export-title">Export</h2>
          <p className="hint">Respondents appear as Anonymous unless they chose to share their name. Every one is a student of your university. PDFs open a print view: choose "Save as PDF".</p>
          <div className="export-grid">
            <a className="export-btn" href={`#/print/${id}?mode=summary`}><FileText size={20} aria-hidden="true" /><span><b>Summary report</b><span>PDF · charts, counts, AI interpretation</span></span></a>
            <a className="export-btn" href={`#/print/${id}?mode=responses`}><Users size={20} aria-hidden="true" /><span><b>Answer sheets</b><span>PDF · one page per respondent</span></span></a>
            <button className="export-btn" aria-busy={exporting === 'csv'} disabled={!!exporting} onClick={() => exportFile('csv')}><Sheet size={20} aria-hidden="true" /><span><b>Spreadsheet</b><span>CSV · for Excel, SPSS, Sheets</span></span></button>
            <button className="export-btn" aria-busy={exporting === 'png'} disabled={!!exporting} onClick={() => exportFile('png')}><Image size={20} aria-hidden="true" /><span><b>Summary image</b><span>PNG · for slides and chats</span></span></button>
          </div>
        </section>

        <section className="section">
          <h2>Responses by question</h2>
          <p className="hint">Computed from {counted} counted responses. Flagged and rejected responses are left out.</p>
          {stats.map((q, i) => (
            <div key={q.id} className="panel" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <p style={{ fontWeight: 700 }}>{i + 1}. {q.text}</p>
              <QuestionStats s={q} />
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
