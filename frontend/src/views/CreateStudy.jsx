import { Plus, Sparkles, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { api } from '../api'
import { useApp } from '../app-context'
import { FIELDS as CATEGORIES } from '../data/fields'
import { LEVELS, SENSITIVE, SENSITIVE_LABEL, TRAITS } from '../data/profile'
import StudyPost from '../components/StudyPost'
import { go } from '../router'

const EMPTY_CRIT = { courses: [], year_levels: [], age_min: null, age_max: null, sex: [], programs: [], levels: [], traits_any: [], employed: null, languages_any: [], public_only: null, sensitive: {} }
const NEW_Q = { mc: { type: 'mc', text: '', options: ['', ''] }, likert: { type: 'likert', text: '' }, text: { type: 'text', text: '' } }
const Q_LABEL = { mc: 'Multiple choice', likert: 'Likert 1–5', text: 'Short answer' }

export default function CreateStudy() {
  const { me, refreshMe, toast } = useApp()
  const [f, setF] = useState({
    caption: '', title: '', abstract: '', category: 'Information Technology',
    deadline: new Date(Date.now() + 14 * 864e5).toISOString().slice(0, 10),
    eligibility_text: '', required_respondents: 10, budget: 20,
  })
  const [crit, setCrit] = useState(EMPTY_CRIT)
  const [aiState, setAiState] = useState({ busy: false, error: '', done: false })
  const [questions, setQuestions] = useState([{ ...NEW_Q.likert }])
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })
  const req = +f.required_respondents || 0
  const budget = +f.budget || 0
  const reward = req ? Math.floor(budget / req) : 0
  const budgetErr = req && budget < req * 2 ? `At least ${req * 2} tokens for ${req} respondents (2 each).`
    : budget > me.balance ? `You have ${me.balance} tokens.` : ''

  async function interpret() {
    setAiState({ busy: true, error: '', done: false })
    try {
      setCrit({ ...EMPTY_CRIT, ...(await api('/eligibility/parse', { method: 'POST', body: { text: f.eligibility_text } })) })
      setAiState({ busy: false, error: '', done: true })
    } catch (e) {
      setAiState({ busy: false, error: e.message, done: false })
    }
  }

  const updQ = (i, patch) => setQuestions(questions.map((q, j) => (j === i ? { ...q, ...patch } : q)))
  const toggleIn = (k, v) => setCrit({ ...crit, [k]: crit[k].includes(v) ? crit[k].filter((x) => x !== v) : [...crit[k], v] })

  const ready = f.title.trim() && f.abstract.trim() && f.deadline && req > 0 && !budgetErr &&
    questions.length && questions.every((q) => q.text.trim() && (q.type !== 'mc' || q.options.filter((o) => o.trim()).length >= 2))

  async function publish(e) {
    e.preventDefault()
    setBusy(true)
    setError('')
    try {
      await api('/studies', { method: 'POST', body: { ...f, required_respondents: req, budget, criteria: crit, questions } })
      await refreshMe()
      toast(`Published. ${budget} tokens are held for respondents.`)
      go('/my')
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  const preview = {
    id: 'preview', title: f.title, category: f.category, deadline: f.deadline, criteria: crit,
    required_respondents: req || 1, reward, est_minutes: Math.max(1, Math.ceil(questions.reduce((s, q) => s + (q.type === 'text' ? 30 : 15), 0) / 60)),
    post: { author: { name: me.name, program: me.profile?.program || '' }, caption: f.caption, created_at: Date.now() / 1000, heart_count: 0, hearted: false, comment_count: 0, answered_count: 0 },
  }

  return (
    <>
      <div className="col-head"><div className="col-title"><h1>New study</h1></div></div>
      <form className="page" onSubmit={publish} noValidate>
        <div className="field">
          <label htmlFor="caption">Post text</label>
          <textarea id="caption" className="textarea" style={{ minHeight: 72 }} maxLength={500} placeholder="What do you want to tell respondents?" value={f.caption} onChange={set('caption')} />
        </div>

        <div className="section">
          <h2>Study</h2>
          <div className="field"><label htmlFor="title">Title</label>
            <input id="title" className="input" maxLength={150} value={f.title} onChange={set('title')} /></div>
          <div className="field"><label htmlFor="abstract">Abstract</label>
            <textarea id="abstract" className="textarea" maxLength={3000} value={f.abstract} onChange={set('abstract')} /></div>
          <div className="row2">
            <div className="field"><label htmlFor="category">Category</label>
              <select id="category" className="select" value={f.category} onChange={set('category')}>
                {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select></div>
            <div className="field"><label htmlFor="deadline">Deadline</label>
              <input id="deadline" type="date" className="input" value={f.deadline} onChange={set('deadline')} /></div>
          </div>
        </div>

        <div className="section">
          <h2>Who can answer</h2>
          <div className="field">
            <label htmlFor="elig">Describe your respondents</label>
            <textarea id="elig" className="textarea" style={{ minHeight: 64 }} placeholder="e.g. 3rd-year IT students aged 19–22" value={f.eligibility_text} onChange={set('eligibility_text')} />
          </div>
          <button type="button" className="btn btn-ghost" disabled={!f.eligibility_text.trim() || aiState.busy} aria-busy={aiState.busy} onClick={interpret} style={{ alignSelf: 'flex-start' }}>
            <Sparkles size={18} aria-hidden="true" /> Interpret with AI
          </button>
          {aiState.error && <p className="notice warn" role="alert">AI couldn't read this right now. Set the criteria below yourself.</p>}
          {aiState.done && <p className="hint">AI filled these in. Check them before you publish.</p>}
          <div className="field">
            <label htmlFor="courses">Courses <span className="hint">(comma-separated, empty = any)</span></label>
            <input id="courses" className="input" value={crit.courses.join(', ')} onChange={(e) => setCrit({ ...crit, courses: e.target.value.split(',').map((s) => s.trimStart()).filter((s, i, a) => s || i === a.length - 1) })} />
          </div>
          <fieldset className="field" style={{ border: 0, padding: 0 }}>
            <legend className="label" style={{ marginBottom: 6 }}>Year level <span className="hint">(none = any)</span></legend>
            <div className="chips">{[1, 2, 3, 4, 5].map((y) => <button type="button" key={y} className="toggle-chip" aria-pressed={crit.year_levels.includes(y)} onClick={() => toggleIn('year_levels', y)}>{y}</button>)}</div>
          </fieldset>
          <div className="row2">
            <div className="field"><label htmlFor="amin">Min age</label>
              <input id="amin" className="input" inputMode="numeric" value={crit.age_min ?? ''} onChange={(e) => setCrit({ ...crit, age_min: e.target.value ? +e.target.value : null })} /></div>
            <div className="field"><label htmlFor="amax">Max age</label>
              <input id="amax" className="input" inputMode="numeric" value={crit.age_max ?? ''} onChange={(e) => setCrit({ ...crit, age_max: e.target.value ? +e.target.value : null })} /></div>
          </div>
          <fieldset className="field" style={{ border: 0, padding: 0 }}>
            <legend className="label" style={{ marginBottom: 6 }}>Sex</legend>
            <div className="chips">
              {[['', 'Any'], ['F', 'Female'], ['M', 'Male']].map(([v, l]) => (
                <button type="button" key={l} className="toggle-chip" aria-pressed={v ? crit.sex.length === 1 && crit.sex[0] === v : !crit.sex.length} onClick={() => setCrit({ ...crit, sex: v ? [v] : [] })}>{l}</button>
              ))}
            </div>
          </fieldset>
          <details className="crit-more">
            <summary>More criteria (optional)</summary>
            <div className="chip-group" style={{ gap: 16, marginTop: 12 }}>
              <fieldset className="field" style={{ border: 0, padding: 0 }}>
                <legend className="label" style={{ marginBottom: 6 }}>Level</legend>
                <div className="chips">{LEVELS.map((l) => <button type="button" key={l} className="toggle-chip" aria-pressed={crit.levels.includes(l)} onClick={() => toggleIn('levels', l)}>{l}</button>)}</div>
              </fieldset>
              <fieldset className="field" style={{ border: 0, padding: 0 }}>
                <legend className="label" style={{ marginBottom: 6 }}>Fields of study <span className="hint">(none = any)</span></legend>
                <div className="chips">{CATEGORIES.map((c) => <button type="button" key={c} className="toggle-chip" aria-pressed={crit.programs.includes(c)} onClick={() => toggleIn('programs', c)}>{c}</button>)}</div>
              </fieldset>
              <fieldset className="field" style={{ border: 0, padding: 0 }}>
                <legend className="label" style={{ marginBottom: 6 }}>Which describe them? <span className="hint">(any of these)</span></legend>
                <div className="chips">{TRAITS.map((t) => <button type="button" key={t} className="toggle-chip" aria-pressed={crit.traits_any.includes(t)} onClick={() => toggleIn('traits_any', t)}>{t}</button>)}</div>
              </fieldset>
              <fieldset className="field" style={{ border: 0, padding: 0 }}>
                <legend className="label" style={{ marginBottom: 6 }}>Currently employed</legend>
                <div className="chips">{[[null, 'Any'], [true, 'Yes'], [false, 'No']].map(([v, l]) => <button type="button" key={l} className="toggle-chip" aria-pressed={crit.employed === v} onClick={() => setCrit({ ...crit, employed: v })}>{l}</button>)}</div>
              </fieldset>
              <label className="check">
                <input type="checkbox" checked={!!crit.public_only} onChange={(e) => setCrit({ ...crit, public_only: e.target.checked || null })} />
                <span>Public universities only</span>
              </label>
              <fieldset className="field" style={{ border: 0, padding: 0 }}>
                <legend className="label" style={{ marginBottom: 6 }}>Also require (asked privately)</legend>
                <p className="hint" style={{ marginBottom: 8 }}>Students answer these privately before they can take your study. You only see whether they qualify.</p>
                {Object.keys(SENSITIVE).map((k) => {
                  const on = crit.sensitive[k] || []
                  const toggle = (v) => {
                    const next = on.includes(v) ? on.filter((x) => x !== v) : [...on, v]
                    const sens = { ...crit.sensitive, [k]: next }
                    if (!next.length) delete sens[k]
                    setCrit({ ...crit, sensitive: sens })
                  }
                  return (
                    <div key={k} style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap', marginBottom: 8 }}>
                      <span style={{ minWidth: 190, fontSize: 14 }}>{SENSITIVE_LABEL[k]}</span>
                      {SENSITIVE[k].options.map((v) => <button type="button" key={v} className="toggle-chip" aria-pressed={on.includes(v)} onClick={() => toggle(v)}>{v}</button>)}
                    </div>
                  )
                })}
              </fieldset>
            </div>
          </details>
        </div>

        <div className="section">
          <h2>Questions</h2>
          {questions.map((q, i) => (
            <div key={i} className="panel" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <span className="chip chip-cat">{i + 1}. {Q_LABEL[q.type]}</span>
                <button type="button" className="icon-btn" aria-label={`Remove question ${i + 1}`} onClick={() => setQuestions(questions.filter((_, j) => j !== i))}><Trash2 size={18} aria-hidden="true" /></button>
              </div>
              <label className="sr-only" htmlFor={`q${i}`}>Question {i + 1}</label>
              <input id={`q${i}`} className="input" placeholder="Question" value={q.text} onChange={(e) => updQ(i, { text: e.target.value })} />
              {q.type === 'mc' && (
                <>
                  <label className="sr-only" htmlFor={`o${i}`}>Options</label>
                  <textarea id={`o${i}`} className="textarea" placeholder="One option per line" value={q.options.join('\n')} onChange={(e) => updQ(i, { options: e.target.value.split('\n') })} />
                </>
              )}
            </div>
          ))}
          <div className="chips">
            {Object.keys(NEW_Q).map((t) => (
              <button type="button" key={t} className="btn btn-ghost btn-sm" onClick={() => setQuestions([...questions, { ...NEW_Q[t] }])}><Plus size={16} aria-hidden="true" /> {Q_LABEL[t]}</button>
            ))}
          </div>
        </div>

        <div className="section">
          <h2>Budget</h2>
          <div className="row2">
            <div className="field"><label htmlFor="req">Respondents needed</label>
              <input id="req" className="input" inputMode="numeric" value={f.required_respondents} onChange={set('required_respondents')} /></div>
            <div className="field"><label htmlFor="budget">Token budget</label>
              <input id="budget" className="input" inputMode="numeric" value={f.budget} onChange={set('budget')} aria-invalid={!!budgetErr} aria-describedby="budget-msg" /></div>
          </div>
          <p id="budget-msg" className={budgetErr ? 'error' : 'hint'}>
            {budgetErr || <>Each respondent earns <span className="chip chip-token num">+{reward} tokens</span>. The full budget is held now; unused tokens come back when you close the study.</>}
          </p>
        </div>

        <div className="section">
          <h2>Preview</h2>
          <div className="bleed"><StudyPost study={preview} preview action={<span className="btn btn-dark btn-sm">Participate</span>} /></div>
        </div>

        {error && <p className="notice bad" role="alert">{error}</p>}
        <button className="btn btn-brand btn-block" disabled={!ready || busy} aria-busy={busy}>Publish · hold {budget} tokens</button>
        {!ready && !busy && <p className="hint" style={{ textAlign: 'center' }}>Add a title, abstract, deadline and at least one finished question to publish.</p>}
      </form>
    </>
  )
}
