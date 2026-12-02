import { ArrowLeft, Printer } from 'lucide-react'
import { useEffect, useState } from 'react'
import { api } from '../api'
import { optionLabel } from '../data/questionTypes'
import SimpleMarkdown from '../components/SimpleMarkdown'

// Print layouts for "Save as PDF": a summary report, and one answer sheet per respondent
// (like Google Forms' individual responses). Respondents are anonymous unless they chose to share their name.

const STATUS = { valid: 'Counted', approved: 'Approved', flagged: 'Needs review', rejected: 'Rejected' }

const fmtDate = (t) => new Date(t * 1000).toLocaleString('en-PH', { dateStyle: 'medium', timeStyle: 'short' })
const fmtDuration = (s) => (s >= 60 ? `${Math.floor(s / 60)} min ${Math.round(s % 60)} s` : `${Math.round(s)} s`)

function DocHead({ d, kind, now }) {
  const s = d.study
  const counted = d.responses.filter((r) => r.status === 'valid' || r.status === 'approved').length
  return (
    <header className="pr-head">
      <div className="pr-brand"><span>respondee</span><span>{kind}</span></div>
      <h1>{s.title}</h1>
      <dl className="pr-meta">
        <div><dt>University</dt><dd>{d.community_name}</dd></div>
        <div><dt>Responses counted</dt><dd>{counted} of {s.required_respondents}</dd></div>
        <div><dt>Total submitted</dt><dd>{d.responses.length}</dd></div>
        {d.verification?.total > 0 && <div><dt>Verified respondents</dt><dd>{d.verification.verified} of {d.verification.total} confirmed a {d.verification.short} email</dd></div>}
        <div><dt>Generated</dt><dd>{fmtDate(now)}</dd></div>
      </dl>
      {d.responses.some((r) => r.sample) && <p className="pr-note">Includes sample responses seeded for the demo. They are not real students.</p>}
    </header>
  )
}

function Summary({ d, now }) {
  return (
    <article className="pr-page">
      <DocHead d={d} kind="Summary report" now={now} />
      {d.study.abstract && <section className="pr-block"><h2>Abstract</h2><p>{d.study.abstract}</p></section>}
      {(d.study.stimuli || []).length > 0 && (
        <section className="pr-block">
          <h2>What respondents rated</h2>
          {d.study.stimuli.filter((s) => s.kind === 'photo').map((s) => <img key={s.id} src={s.data_url} alt={s.name} style={{ maxWidth: 240, marginRight: 8 }} />)}
          {d.study.stimuli.filter((s) => s.kind === 'model').map((s) => <p key={s.id}>3D model: {s.name}</p>)}
        </section>
      )}
      <section className="pr-block">
        <h2>Responses by question</h2>
        <p className="pr-small">Computed from counted responses. Flagged and rejected responses are left out.</p>
        {d.stats.map((q, i) => (
          <div className="pr-q" key={q.id}>
            <h3>{i + 1}. {q.text} <span className="pr-n">n = {q.n}</span></h3>
            {q.answers ? (
              q.answers.length ? <>{q.earliest && <p className="pr-small">Earliest {q.earliest} · latest {q.latest}</p>}<ol className="pr-text">{q.answers.map((a, j) => <li key={j}>{a}</li>)}</ol></> : <p className="pr-small">No answers yet.</p>
            ) : q.grid ? (
              <table className="pr-table">
                <thead><tr><th>Row</th>{q.columns.map((c) => <th key={c}>{c}</th>)}</tr></thead>
                <tbody>{Object.entries(q.grid).map(([row, counts]) => <tr key={row}><td>{row}</td>{q.columns.map((c) => <td key={c} className="num">{counts[c]}</td>)}</tr>)}</tbody>
              </table>
            ) : (
              <table className="pr-table">
                <thead><tr><th>Answer</th><th aria-label="Share" /><th>Count</th><th>%</th></tr></thead>
                <tbody>
                  {Object.entries(q.counts).map(([opt, c]) => (
                    <tr key={opt}>
                      <td>{optionLabel(q, opt)}</td>
                      <td className="pr-barcell"><span className="pr-bar"><i style={{ width: `${q.percents[opt]}%` }} /></span></td>
                      <td className="num">{c}</td>
                      <td className="num">{q.percents[opt]}%</td>
                    </tr>
                  ))}
                </tbody>
                {q.mean != null && (
                  <tfoot><tr><td colSpan={2}>{q.type === 'likert' ? 'Weighted mean' : 'Average'}</td><td className="num" colSpan={2}><b>{q.mean.toFixed(2)}</b> of {q.max ?? 5}</td></tr></tfoot>
                )}
              </table>
            )}
            {q.multi && <p className="pr-small">People could pick more than one.</p>}
          </div>
        ))}
      </section>
      {d.insight && (
        <section className="pr-block pr-ai">
          <h2>AI-generated interpretation</h2>
          <p className="pr-small">Written by AI from the computed tables above. Check it against the numbers before using it.</p>
          <SimpleMarkdown text={d.insight} />
        </section>
      )}
    </article>
  )
}

function Answer({ q, value }) {
  const blank = value === undefined || value === null || value === '' || (Array.isArray(value) && !value.length)
  if (['text', 'paragraph', 'date', 'time'].includes(q.type)) return <div className="pr-answerbox">{blank ? <span className="pr-small">No answer</span> : value}</div>
  if (q.type === 'mc_grid' || q.type === 'checkbox_grid') {
    const v = value || {}
    return (
      <table className="pr-table pr-gridsheet">
        <thead><tr><th>Row</th>{q.options.map((c) => <th key={c}>{c}</th>)}</tr></thead>
        <tbody>{q.rows.map((r) => (
          <tr key={r}><td>{r}</td>{q.options.map((c) => {
            const on = Array.isArray(v[r]) ? v[r].includes(c) : v[r] === c
            return <td key={c}><span className={`pr-opt ${on ? 'on' : ''}`}><span className={q.type === 'checkbox_grid' ? 'pr-box' : 'pr-radio'} aria-hidden="true" />{on && <span className="sr-only">(selected)</span>}</span></td>
          })}</tr>
        ))}</tbody>
      </table>
    )
  }
  const [lo, hi] = q.type === 'scale' ? [q.scale_min, q.scale_max] : [1, 5]
  const options = ['likert', 'scale', 'rating'].includes(q.type) ? Array.from({ length: hi - lo + 1 }, (_, i) => String(lo + i)) : q.options
  const picked = (o) => (Array.isArray(value) ? value.includes(o) : String(value) === o)
  const other = q.type === 'mc' && q.allow_other && !blank && !q.options.includes(value) ? value : null
  const ends = q.type === 'likert' ? ['Strongly disagree', 'Strongly agree'] : q.type === 'scale' ? [q.min_label, q.max_label] : q.type === 'rating' ? ['1 star', '5 stars'] : null
  return (
    <div className={ends ? 'pr-likert' : 'pr-options'}>
      {ends && ends[0] && <span className="pr-small">{ends[0]}</span>}
      {options.map((o) => (
        <span key={o} className={`pr-opt ${picked(o) ? 'on' : ''}`}>
          <span className={q.type === 'checkbox' ? 'pr-box' : 'pr-radio'} aria-hidden="true" /><span>{o}</span>
          {picked(o) && <span className="sr-only">(selected)</span>}
        </span>
      ))}
      {q.type === 'mc' && q.allow_other && <span className={`pr-opt ${other ? 'on' : ''}`}><span className="pr-radio" aria-hidden="true" /><span>Other{other ? `: ${other}` : ''}</span></span>}
      {ends && ends[1] && <span className="pr-small">{ends[1]}</span>}
      {blank && <span className="pr-small">No answer</span>}
    </div>
  )
}

function Sheets({ d, now }) {
  if (!d.responses.length) return <article className="pr-page"><DocHead d={d} kind="Individual responses" now={now} /><p>No responses yet.</p></article>
  return d.responses.map((r) => (
    <article className="pr-page pr-sheet" key={r.n}>
      <div className="pr-brand"><span>respondee</span><span>Individual responses</span></div>
      <h1 className="pr-sheet-title">{d.study.title}</h1>
      <div className="pr-sheet-head">
        <b>Respondent {r.n} of {d.responses.length}</b> · {r.name || 'Anonymous'}
        <span>{fmtDate(r.submitted_at)}</span>
        <span>Took {fmtDuration(r.duration_seconds)}</span>
        <span className={`pr-status ${r.status}`}>{STATUS[r.status]}</span>
        {r.sample && <span className="pr-status">Sample</span>}
      </div>
      {r.flags.length > 0 && <p className="pr-note">Flagged: {r.flags.join('; ')}</p>}
      {d.study.questions.map((q, i) => (
        <div className="pr-q pr-card" key={q.id}>
          <h3>{i + 1}. {q.text}{!q.required && <span className="pr-n"> optional</span>}</h3>
          {q.description && <p className="pr-small" style={{ margin: '-4px 0 8px' }}>{q.description}</p>}
          <Answer q={q} value={r.answers[q.id]} />
        </div>
      ))}
    </article>
  ))
}

export default function PrintReport({ id, mode = 'summary' }) {
  const [d, setD] = useState(null)
  const [error, setError] = useState('')
  const [now] = useState(() => Date.now() / 1000)
  useEffect(() => { api(`/studies/${id}/export`).then(setD).catch((e) => setError(e.message)) }, [id])
  useEffect(() => {
    if (!d) return
    const prev = document.title
    // Browsers use the page title as the PDF file name
    document.title = `Respondee - ${d.study.title} - ${mode === 'responses' ? 'Individual responses' : 'Summary'}`
    return () => { document.title = prev }
  }, [d, mode])

  return (
    <div className="pr">
      <div className="pr-bar-top no-print">
        <a className="btn btn-ghost btn-sm" href={`#/results/${id}`}><ArrowLeft size={16} aria-hidden="true" /> Back to results</a>
        <div className="segmented" role="radiogroup" aria-label="Report">
          <a role="radio" aria-checked={mode !== 'responses'} href={`#/print/${id}?mode=summary`}>Summary</a>
          <a role="radio" aria-checked={mode === 'responses'} href={`#/print/${id}?mode=responses`}>Answer sheets</a>
        </div>
        <button className="btn btn-brand btn-sm" disabled={!d} onClick={() => window.print()}><Printer size={16} aria-hidden="true" /> Save as PDF</button>
      </div>
      {error && <p className="notice bad" style={{ margin: 16 }}>{error}</p>}
      {!d && !error && <div className="skeleton" style={{ height: 400, margin: 16 }} />}
      {d && (mode === 'responses' ? <Sheets d={d} now={now} /> : <Summary d={d} now={now} />)}
      <p className="pr-hint no-print">In the print window, choose "Save as PDF" as the destination.</p>
    </div>
  )
}
