import { Plus, Sparkles } from 'lucide-react'
import { useState } from 'react'
import StimulusPicker from '../components/StimulusPicker'
import { api } from '../api'
import { useApp } from '../app-context'
import { FIELDS as CATEGORIES } from '../data/fields'
import { LEVELS, SENSITIVE, SENSITIVE_LABEL, TRAITS } from '../data/profile'
import QuestionEditor from '../components/QuestionEditor'
import QuestionImport from '../components/QuestionImport'
import StudyPost from '../components/StudyPost'
import { QTYPE, QTYPES, draftError, estSeconds, newQuestion } from '../data/questionTypes'
import { go } from '../router'

const EMPTY_CRIT = { courses: [], year_levels: [], age_min: null, age_max: null, sex: [], programs: [], levels: [], traits_any: [], employed: null, languages_any: [], public_only: null, sensitive: {} }
const QUICK_ADD = ['mc', 'checkbox', 'likert', 'scale', 'text', 'paragraph']

export default function CreateStudy() {
  const { me, refreshMe, toast } = useApp()
  const [f, setF] = useState({
    caption: '', title: '', abstract: '', category: 'Information Technology',
    deadline: new Date(Date.now() + 14 * 864e5).toISOString().slice(0, 10),
    eligibility_text: '', required_respondents: 10, budget: 20,
  })
  const [crit, setCrit] = useState(EMPTY_CRIT)
  const [aiState, setAiState] = useState({ busy: false, error: '', done: false })
  const [questions, setQuestions] = useState([newQuestion('likert')])
  const [stimuli, setStimuli] = useState([])
  const [addOpen, setAddOpen] = useState(false)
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

  const setQ = (i, q) => setQuestions(questions.map((x, j) => (j === i ? q : x)))
  const moveQ = (i, d) => { const next = [...questions]; [next[i], next[i + d]] = [next[i + d], next[i]]; setQuestions(next) }
  function useDraft(draft) {
    const blank = questions.every((q) => !q.text.trim())
    if (!blank && !confirm(`Replace your ${questions.length} question(s) with the ${draft.questions.length} imported ones?`)) return
    setQuestions(draft.questions.map((q) => ({ ...newQuestion(q.type), ...q })))
    if (draft.title && !f.title.trim()) setF((x) => ({ ...x, title: draft.title }))
    toast(`Imported ${draft.questions.length} questions. Check each one before publishing.`)
  }
  const toggleIn = (k, v) => setCrit({ ...crit, [k]: crit[k].includes(v) ? crit[k].filter((x) => x !== v) : [...crit[k], v] })

  const ready = f.title.trim() && f.abstract.trim() && f.deadline && req > 0 && !budgetErr &&
    questions.length && questions.every((q) => !draftError(q))

  async function publish(e) {
    e.preventDefault()
    setBusy(true)
    setError('')
    try {
      await api('/studies', { method: 'POST', body: { ...f, required_respondents: req, budget, criteria: crit, questions, stimuli } })
      await refreshMe()
      toast(`Published. ${budget} tokens are set aside as rewards.`)
      go('/my')
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  const preview = {
    id: 'preview', title: f.title, category: f.category, deadline: f.deadline, criteria: crit,
    required_respondents: req || 1, reward, est_minutes: Math.max(1, Math.ceil(questions.reduce((s, q) => s + estSeconds(q), 0) / 60)),
    post: { author: { name: me.name, program: me.profile?.program || '' }, caption: f.caption, created_at: Date.now() / 1000, heart_count: 0, hearted: false, comment_count: 0, answered_count: 0 },
  }

  return (
    <>
      <div className="col-head"><div className="col-title"><h1>New questionnaire</h1></div></div>
      <form className="page" onSubmit={publish} noValidate>
        <div className="field">
          <label htmlFor="caption">Post text</label>
          <textarea id="caption" className="textarea" style={{ minHeight: 72 }} maxLength={500} placeholder="What do you want to tell respondents?" value={f.caption} onChange={set('caption')} />
        </div>

        <div className="section">
          <h2>About it</h2>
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
              <input id="deadline" type="date" className="input" min={new Date(Date.now() + 8 * 3600e3).toISOString().slice(0, 10)} value={f.deadline} onChange={set('deadline')} /></div>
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
                <p className="hint" style={{ marginBottom: 8 }}>Students answer these privately before they can take your questionnaire. You only see whether they qualify.</p>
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

        <StimulusPicker value={stimuli} onChange={setStimuli} />

        <div className="section">
          <h2>Questions</h2>
          <QuestionImport onDraft={useDraft} />
          {questions.map((q, i) => (
            <QuestionEditor key={i} q={q} i={i} count={questions.length} onChange={(x) => setQ(i, x)}
              onRemove={() => setQuestions(questions.filter((_, j) => j !== i))} onMove={(d) => moveQ(i, d)}
              onDuplicate={() => setQuestions([...questions.slice(0, i + 1), { ...q, options: [...q.options], rows: [...q.rows] }, ...questions.slice(i + 1)])} />
          ))}
          <div className="qadd">
            {QUICK_ADD.map((t) => {
              const Icon = QTYPE[t].icon
              return <button type="button" key={t} className="btn btn-ghost btn-sm" onClick={() => setQuestions([...questions, newQuestion(t)])}><Icon size={16} aria-hidden="true" /> {QTYPE[t].label}</button>
            })}
            <button type="button" className="btn btn-ghost btn-sm" aria-expanded={addOpen} onClick={() => setAddOpen(!addOpen)}><Plus size={16} aria-hidden="true" /> More types</button>
          </div>
          {addOpen && (
            <div className="qadd qadd--more">
              {QTYPES.filter((t) => !QUICK_ADD.includes(t.type)).map(({ type, label, icon: Icon }) => (
                <button type="button" key={type} className="btn btn-ghost btn-sm" onClick={() => { setQuestions([...questions, newQuestion(type)]); setAddOpen(false) }}><Icon size={16} aria-hidden="true" /> {label}</button>
              ))}
            </div>
          )}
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
            {budgetErr || <>Each respondent earns <span className="chip chip-token num">+{reward} tokens</span>. All of it is set aside now; unused tokens come back when you close the questionnaire.</>}
          </p>
        </div>

        <div className="section">
          <h2>Preview</h2>
          <div className="bleed"><StudyPost study={preview} preview action={<span className="btn btn-dark btn-sm">Participate</span>} /></div>
        </div>

        {error && <p className="notice bad" role="alert">{error}</p>}
        <button className="btn btn-brand btn-block" disabled={!ready || busy} aria-busy={busy}>Publish · set aside {budget} tokens</button>
        {!ready && !busy && <p className="hint" style={{ textAlign: 'center' }}>Add a title, abstract, deadline and at least one finished question to publish.</p>}
      </form>
    </>
  )
}
