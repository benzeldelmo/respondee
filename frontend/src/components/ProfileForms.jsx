import { useEffect, useState } from 'react'
import { api } from '../api'
import { useApp } from '../app-context'
import UniversityBadge from './UniversityBadge'
import { FIELDS } from '../data/fields'
import { OTHER_PLACE, PLACES, PROVINCES } from '../data/places'
import { EMPLOYMENT, LANGUAGES, SENSITIVE, SEXES, TRAITS, YEARS } from '../data/profile'
import SearchSelect from './SearchSelect'

const PLACE_OPTIONS = [...PLACES.map((p) => ({ value: p.label, label: p.label })), { value: OTHER_PLACE, label: OTHER_PLACE }]

function Chips({ legend, options, value, onChange, multi = false }) {
  const on = (v) => (multi ? value.includes(v) : value === v)
  const toggle = (v) => onChange(multi ? (value.includes(v) ? value.filter((x) => x !== v) : [...value, v]) : v)
  return (
    <fieldset className="field" style={{ border: 0, padding: 0 }}>
      <legend className="label" style={{ marginBottom: 6 }}>{legend}</legend>
      <div className="chips">
        {options.map((o) => {
          const [v, l] = Array.isArray(o) ? o : [o, o]
          return <button type="button" key={String(v)} className="toggle-chip" aria-pressed={on(v)} onClick={() => toggle(v)}>{l}</button>
        })}
      </div>
    </fieldset>
  )
}

const NOT_LISTED = "My program isn't listed"

function maxBirthDate() {
  const d = new Date()
  d.setFullYear(d.getFullYear() - 18)
  return d.toISOString().slice(0, 10)
}

// Step 1: who you are, then university → campus → college → program → year (general to specific).
export function Step1Form({ profile, submitLabel, onSaved, hint }) {
  const { me } = useApp()
  const p = profile || {}
  const [cat, setCat] = useState(null) // { university, campuses }
  const [f, setF] = useState({
    name: me?.name || '', birth: p.birth_date || '', sex: p.sex || '', campus: p.campus || '', college: p.college || '',
    program: p.program_other ? NOT_LISTED : p.program || '', otherProgram: p.program_other ? p.program || '' : '', year: p.year_level || '',
  })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  useEffect(() => { api('/me/catalog').then(setCat).catch(() => setCat({ university: me?.university, campuses: [] })) }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const set = (k) => (v) => setF((s) => ({ ...s, [k]: v?.target ? v.target.value : v }))
  // Picking something general clears what depended on it
  const setCampus = (v) => setF((s) => (s.campus === v ? s : { ...s, campus: v, college: '', program: '', otherProgram: '' }))
  const setCollege = (v) => setF((s) => (s.college === v ? s : { ...s, college: v, program: '', otherProgram: '' }))

  const listed = !!cat?.campuses.length
  const campus = cat?.campuses.find((c) => c.name === f.campus)
  const college = campus?.colleges.find((c) => c.name === f.college)
  const opts = (xs) => xs.map((x) => ({ value: x, label: x }))
  const programOther = !listed || f.program === NOT_LISTED
  const program = programOther ? (listed ? f.otherProgram.trim() : f.program.trim()) : f.program
  const ready = f.name.trim() && f.birth && f.birth <= maxBirthDate() && f.sex && f.campus.trim() && f.college.trim() && program && f.year

  async function submit(e) {
    e.preventDefault()
    if (!ready) return
    setBusy(true)
    setError('')
    try {
      onSaved(await api('/me/profile', { method: 'PUT', body: {
        name: f.name.trim(), birth_date: f.birth, sex: f.sex, campus: f.campus.trim(), college: f.college.trim(),
        program, program_other: listed && programOther, year_level: Number(f.year),
      } }))
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <form className="chip-group" onSubmit={submit} style={{ gap: 18 }}>
      <div className="field">
        <label htmlFor="pname">Full name</label>
        <input id="pname" className="input" value={f.name} onChange={set('name')} autoComplete="name" maxLength={80} />
      </div>
      <div className="field" style={{ maxWidth: 220 }}>
        <label htmlFor="birth">Birthday</label>
        <input id="birth" type="date" className="input" value={f.birth} max={maxBirthDate()} min="1946-01-01" onChange={set('birth')} />
        <p className="hint">We use it for your age. You need to be 18 or older.</p>
      </div>
      <Chips legend="Sex" options={SEXES} value={f.sex} onChange={set('sex')} />

      <fieldset className="field" style={{ border: 0, padding: 0 }}>
        <legend className="label" style={{ marginBottom: 6 }}>University</legend>
        {cat ? <UniversityBadge name={cat.university?.name} logo={cat.university?.logo} note="From your university email" /> : <div className="skeleton" style={{ height: 64 }} />}
      </fieldset>

      {listed ? (
        <>
          <SearchSelect id="campus" label="Campus" options={opts(cat.campuses.map((c) => c.name))} value={f.campus} onChange={setCampus} placeholder="Start typing, e.g. Alangilan" />
          <SearchSelect key={`college-${f.campus}`} id="college" label="College or department" options={opts(campus?.colleges.map((c) => c.name) || [])}
            value={f.college} onChange={setCollege} placeholder={campus ? 'Start typing, e.g. Informatics' : 'Choose your campus first'} />
          <SearchSelect key={`program-${f.college}`} id="program" label="Degree program" options={opts([...(college?.programs || []), ...(college ? [NOT_LISTED] : [])])}
            value={f.program} onChange={set('program')} placeholder={college ? 'Start typing, e.g. Information' : 'Choose your college first'} />
          {f.program === NOT_LISTED && (
            <div className="field"><label htmlFor="oprog">Your program</label><input id="oprog" className="input" value={f.otherProgram} onChange={set('otherProgram')} maxLength={120} placeholder="e.g. BS Applied Mathematics" /></div>
          )}
        </>
      ) : cat && (
        <>
          <div className="field"><label htmlFor="campus-t">Campus</label><input id="campus-t" className="input" value={f.campus} onChange={set('campus')} maxLength={80} /></div>
          <div className="field"><label htmlFor="college-t">College or department</label><input id="college-t" className="input" value={f.college} onChange={set('college')} maxLength={120} /></div>
          <div className="field"><label htmlFor="program-t">Degree program</label><input id="program-t" className="input" value={f.program} onChange={set('program')} maxLength={120} /></div>
        </>
      )}

      <Chips legend="Year level" options={YEARS} value={Number(f.year) || ''} onChange={set('year')} />
      {error && <p className="error" role="alert">{error}</p>}
      <button className="btn btn-brand btn-block" disabled={!ready || busy} aria-busy={busy}>{submitLabel}</button>
      {!ready && hint && <p className="hint" style={{ textAlign: 'center' }}>{hint}</p>}
    </form>
  )
}

// Step 2: optional matching details, one screen of chips.
export function Step2Form({ profile, submitLabel, onSaved, only }) {
  const show = (k) => !only || only.includes(k)
  const p = profile || {}
  const known = PLACES.find((x) => x.city === p.city && x.province === p.province)
  const [f, setF] = useState({
    traits: p.traits || [], interests: p.interests || [], languages: p.languages || [],
    answered_before: p.answered_before ?? null, conducted_before: p.conducted_before ?? null,
    place: p.city ? (known ? known.label : OTHER_PLACE) : '', otherCity: known ? '' : p.city || '', otherProvince: known ? '' : p.province || '',
  })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const set = (k) => (v) => setF((s) => ({ ...s, [k]: v?.target ? v.target.value : v }))
  // The full form is how studies find you, so every part but the home city is required
  const missing = only ? [] : [
    !f.traits.length && 'what describes you', !f.interests.length && 'a research topic', !f.languages.length && 'a language',
    (f.answered_before === null || f.conducted_before === null) && 'your research experience',
  ].filter(Boolean)
  const place = f.place === OTHER_PLACE
    ? (() => { const pr = PROVINCES.find((x) => x.province === f.otherProvince); return pr && f.otherCity.trim() ? { city: f.otherCity.trim(), province: pr.province, region: pr.region } : null })()
    : PLACES.find((x) => x.label === f.place)

  async function submit(e) {
    e.preventDefault()
    setBusy(true)
    setError('')
    try {
      const { place: _p, otherCity: _c, otherProvince: _o, ...rest } = f
      const body = { ...rest, ...(only && !only.includes('place') ? { city: p.city ?? null, province: p.province ?? null, region: p.region ?? null }
        : { city: place?.city ?? null, province: place?.province ?? null, region: place?.region ?? null }) }
      onSaved(await api('/me/profile/more', { method: 'PUT', body }))
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <form className="chip-group" onSubmit={submit} style={{ gap: 18 }}>
      {show('place') && <SearchSelect id="place" label="Home city or municipality (optional)" options={PLACE_OPTIONS} value={f.place} onChange={set('place')} placeholder="Start typing, e.g. Lipa" />}
      {show('place') && f.place === OTHER_PLACE && (
        <div className="row2">
          <div className="field"><label htmlFor="ocity">Municipality</label><input id="ocity" className="input" value={f.otherCity} onChange={set('otherCity')} /></div>
          <div className="field"><label htmlFor="oprov">Province</label>
            <select id="oprov" className="select" value={f.otherProvince} onChange={set('otherProvince')}>
              <option value="">Choose</option>
              {PROVINCES.map((x) => <option key={x.province}>{x.province}</option>)}
            </select>
          </div>
        </div>
      )}
      {show('traits') && <Chips legend="Which describe you? (pick at least one)" options={TRAITS} value={f.traits} onChange={set('traits')} multi />}
      {show('interests') && <Chips legend="Research topics that interest you (pick at least one)" options={FIELDS} value={f.interests} onChange={set('interests')} multi />}
      {show('languages') && <Chips legend="Languages you're comfortable answering in (pick at least one)" options={LANGUAGES} value={f.languages} onChange={set('languages')} multi />}
      {show('experience') && <Chips legend="Have you answered a research questionnaire before?" options={[[true, 'Yes'], [false, 'No']]} value={f.answered_before} onChange={set('answered_before')} />}
      {show('experience') && <Chips legend="Have you conducted research before?" options={[[true, 'Yes'], [false, 'No']]} value={f.conducted_before} onChange={set('conducted_before')} />}
      {error && <p className="error" role="alert">{error}</p>}
      <button className="btn btn-brand btn-block" disabled={busy || missing.length > 0} aria-busy={busy}>{submitLabel}</button>
      {missing.length > 0 && <p className="hint" style={{ textAlign: 'center' }}>Still to answer: {missing.join(', ')}.</p>}
    </form>
  )
}

export function EmploymentForm({ profile, onSaved }) {
  const e0 = profile?.employment || {}
  const [f, setF] = useState({ type: e0.type || '', industry: e0.industry || '', support: e0.support || '' })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const set = (k) => (v) => setF((s) => ({ ...s, [k]: v }))
  async function submit(e) {
    e.preventDefault()
    setBusy(true)
    setError('')
    try {
      onSaved(await api('/me/profile/extra', { method: 'PUT', body: { employment: f } }))
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }
  return (
    <form className="chip-group" onSubmit={submit} style={{ gap: 18 }}>
      <Chips legend="What kind of work do you do?" options={EMPLOYMENT.type} value={f.type} onChange={set('type')} />
      <Chips legend="Industry" options={EMPLOYMENT.industry} value={f.industry} onChange={set('industry')} />
      <Chips legend="Main source of financial support" options={EMPLOYMENT.support} value={f.support} onChange={set('support')} />
      {error && <p className="error" role="alert">{error}</p>}
      <button className="btn btn-brand" style={{ alignSelf: 'flex-start' }} disabled={busy || !f.type || !f.industry || !f.support} aria-busy={busy}>Save</button>
    </form>
  )
}

// A sensitive question, asked only for a study that needs it, with explicit consent.
export function PrivateQuestion({ field, study, onSaved }) {
  const q = SENSITIVE[field]
  const [value, setValue] = useState('')
  const [consent, setConsent] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  async function submit(e) {
    e.preventDefault()
    setBusy(true)
    setError('')
    try {
      onSaved(await api('/me/private', { method: 'PUT', body: { field, value, study_id: study.id, consent } }))
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }
  return (
    <form className="chip-group" onSubmit={submit} style={{ gap: 14 }}>
      <Chips legend={q.question} options={[...q.options, ['prefer_not', 'Prefer not to say']]} value={value} onChange={setValue} />
      <label className="check">
        <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
        <span>I agree to share this answer to check if I qualify for “{study.title}” and other questionnaires that ask the same question. Researchers only see whether I qualify, never my answer.</span>
      </label>
      {error && <p className="error" role="alert">{error}</p>}
      <button className="btn btn-brand" style={{ alignSelf: 'flex-start' }} disabled={busy || !value || !consent} aria-busy={busy}>Save answer</button>
    </form>
  )
}
