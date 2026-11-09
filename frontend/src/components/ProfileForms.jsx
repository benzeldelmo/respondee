import { useState } from 'react'
import { api } from '../api'
import { FIELDS } from '../data/fields'
import { OTHER_PLACE, PLACES, PROVINCES } from '../data/places'
import { EMPLOYMENT, LANGUAGES, SENSITIVE, SEXES, TRAITS, YEARS } from '../data/profile'
import { OTHER_PROGRAM, PROGRAMS, fieldOf } from '../data/programs'
import SearchSelect from './SearchSelect'

const PLACE_OPTIONS = [...PLACES.map((p) => ({ value: p.label, label: p.label })), { value: OTHER_PLACE, label: OTHER_PLACE }]
const PROGRAM_OPTIONS = [...PROGRAMS.map((p) => ({ value: p.program, label: p.program })), { value: OTHER_PROGRAM, label: OTHER_PROGRAM }]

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

// Step 1: five required answers.
export function Step1Form({ profile, submitLabel, onSaved, hint }) {
  const p = profile || {}
  const known = PLACES.find((x) => x.city === p.city && x.province === p.province)
  const knownProgram = PROGRAMS.some((x) => x.program === p.program)
  const [f, setF] = useState({
    age: p.age || '', sex: p.sex || '',
    place: p.city ? (known ? known.label : OTHER_PLACE) : '', otherCity: known ? '' : p.city || '', otherProvince: known ? '' : p.province || '',
    program: p.program ? (knownProgram ? p.program : OTHER_PROGRAM) : '', otherProgram: knownProgram ? '' : p.program || '',
    otherField: knownProgram ? '' : p.program_field || '', year: p.year_level || '',
  })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const set = (k) => (v) => setF((s) => ({ ...s, [k]: v?.target ? v.target.value : v }))

  const place = f.place === OTHER_PLACE
    ? (() => { const pr = PROVINCES.find((x) => x.province === f.otherProvince); return pr && f.otherCity.trim() ? { city: f.otherCity.trim(), province: pr.province, region: pr.region } : null })()
    : PLACES.find((x) => x.label === f.place)
  const program = f.program === OTHER_PROGRAM ? f.otherProgram.trim() : f.program
  const field = f.program === OTHER_PROGRAM ? f.otherField : fieldOf(f.program)
  const age = Number(f.age)
  const ready = age >= 16 && age <= 80 && f.sex && place && program && field && f.year

  async function submit(e) {
    e.preventDefault()
    if (!ready) return
    setBusy(true)
    setError('')
    try {
      const u = await api('/me/profile', { method: 'PUT', body: {
        age, sex: f.sex, city: place.city, province: place.province, region: place.region,
        program, program_field: field, year_level: Number(f.year),
      } })
      onSaved(u)
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <form className="chip-group" onSubmit={submit} style={{ gap: 18 }}>
      <div className="field" style={{ maxWidth: 140 }}>
        <label htmlFor="age">Age</label>
        <input id="age" className="input" inputMode="numeric" value={f.age} onChange={set('age')} aria-invalid={!!f.age && !(age >= 16 && age <= 80)} />
      </div>
      <Chips legend="Sex" options={SEXES} value={f.sex} onChange={set('sex')} />
      <SearchSelect id="place" label="City or municipality" options={PLACE_OPTIONS} value={f.place} onChange={set('place')} placeholder="Start typing, e.g. Lipa" />
      {f.place === OTHER_PLACE && (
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
      <SearchSelect id="program" label="Degree program" options={PROGRAM_OPTIONS} value={f.program} onChange={set('program')} placeholder="Start typing, e.g. Information" />
      {f.program === OTHER_PROGRAM && (
        <div className="row2">
          <div className="field"><label htmlFor="oprog">Your program</label><input id="oprog" className="input" value={f.otherProgram} onChange={set('otherProgram')} /></div>
          <div className="field"><label htmlFor="ofield">Field</label>
            <select id="ofield" className="select" value={f.otherField} onChange={set('otherField')}>
              <option value="">Choose</option>
              {FIELDS.map((x) => <option key={x}>{x}</option>)}
            </select>
          </div>
        </div>
      )}
      <Chips legend="Year level" options={YEARS} value={Number(f.year) || ''} onChange={set('year')} />
      {error && <p className="error" role="alert">{error}</p>}
      <button className="btn btn-brand btn-block" disabled={!ready || busy} aria-busy={busy}>{submitLabel}</button>
      {!ready && hint && <p className="hint" style={{ textAlign: 'center' }}>{hint}</p>}
    </form>
  )
}

// Step 2: optional matching details, one screen of chips.
export function Step2Form({ profile, submitLabel, onSaved, onSkip, only }) {
  const show = (k) => !only || only.includes(k)
  const p = profile || {}
  const [f, setF] = useState({
    traits: p.traits || [], interests: p.interests || [], languages: p.languages || [],
    answered_before: p.answered_before ?? null, conducted_before: p.conducted_before ?? null,
  })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const set = (k) => (v) => setF((s) => ({ ...s, [k]: v }))

  async function submit(e) {
    e.preventDefault()
    setBusy(true)
    setError('')
    try {
      onSaved(await api('/me/profile/more', { method: 'PUT', body: f }))
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <form className="chip-group" onSubmit={submit} style={{ gap: 18 }}>
      {show('traits') && <Chips legend="Which describe you?" options={TRAITS} value={f.traits} onChange={set('traits')} multi />}
      {show('interests') && <Chips legend="Research topics that interest you" options={FIELDS} value={f.interests} onChange={set('interests')} multi />}
      {show('languages') && <Chips legend="Languages you're comfortable answering in" options={LANGUAGES} value={f.languages} onChange={set('languages')} multi />}
      {show('experience') && <Chips legend="Have you answered a research study before?" options={[[true, 'Yes'], [false, 'No']]} value={f.answered_before} onChange={set('answered_before')} />}
      {show('experience') && <Chips legend="Have you conducted research before?" options={[[true, 'Yes'], [false, 'No']]} value={f.conducted_before} onChange={set('conducted_before')} />}
      {error && <p className="error" role="alert">{error}</p>}
      <button className="btn btn-brand btn-block" disabled={busy} aria-busy={busy}>{submitLabel}</button>
      {onSkip && <button type="button" className="skip-link" onClick={onSkip}>Skip for now</button>}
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
        <span>I agree to share this answer to check if I qualify for “{study.title}” and other studies that ask the same question. Researchers only see whether I qualify, never my answer.</span>
      </label>
      {error && <p className="error" role="alert">{error}</p>}
      <button className="btn btn-brand" style={{ alignSelf: 'flex-start' }} disabled={busy || !value || !consent} aria-busy={busy}>Save answer</button>
    </form>
  )
}
