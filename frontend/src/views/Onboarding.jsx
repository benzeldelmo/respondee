import { useState } from 'react'
import { api } from '../api'
import { useApp } from '../app-context'
import { FIELDS as CATEGORIES } from '../data/fields'
import { go, takeNext } from '../router'

const COURSES = ['BS Information Technology', 'BS Computer Science', 'BS Nursing', 'BS Education', 'BS Business Administration', 'BS Psychology', 'BS Civil Engineering']

export default function Onboarding({ edit = false }) {
  const { me, setUser, toast, signOut, celebrate } = useApp()
  const p = me?.profile || {}
  const [form, setForm] = useState({
    course: p.course || '', year_level: p.year_level || '', age: p.age || '', sex: p.sex || '', interests: p.interests || [],
  })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })
  const toggle = (c) => setForm({ ...form, interests: form.interests.includes(c) ? form.interests.filter((x) => x !== c) : [...form.interests, c] })
  const ready = form.course && form.year_level && form.age && form.sex

  async function submit(e) {
    e.preventDefault()
    setBusy(true)
    setError('')
    try {
      const first = !me.profile
      const u = await api('/me/profile', { method: 'PUT', body: { ...form, year_level: +form.year_level, age: +form.age } })
      setUser(u)
      go(first ? takeNext() || '/' : '/')
      if (first) celebrate({
        amount: u.balance,
        title: `Welcome to Respondee, ${u.name.split(' ')[0]}!`,
        body: 'Your profile is done, so your feed now shows studies you qualify for. Answer one to earn more tokens.',
        primary: { label: 'See studies for you', href: '#/' },
      })
      else toast('Profile saved')
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  const body = (
    <form className={edit ? 'page' : 'auth-card'} onSubmit={submit}>
      {!edit && <a className="logo" href="#/welcome" style={{ padding: 0 }}>respondee</a>}
      <div>
        <h1>{edit ? 'Your profile' : 'Tell us about you'}</h1>
        <p className="muted">
          {edit ? 'Studies you can join depend on these details.' : 'We use this to show you studies you qualify for. Finish it to get +5 tokens.'}
        </p>
      </div>
      <div className="field">
        <label htmlFor="course">Course</label>
        <select id="course" className="select" value={form.course} onChange={set('course')} required>
          <option value="">Choose your course</option>
          {COURSES.map((c) => <option key={c}>{c}</option>)}
        </select>
      </div>
      <div className="row2">
        <div className="field">
          <label htmlFor="year">Year level</label>
          <select id="year" className="select" value={form.year_level} onChange={set('year_level')} required>
            <option value="">Choose</option>
            {[1, 2, 3, 4, 5].map((y) => <option key={y} value={y}>{y}</option>)}
          </select>
        </div>
        <div className="field">
          <label htmlFor="age">Age</label>
          <input id="age" className="input" inputMode="numeric" value={form.age} onChange={set('age')} required />
        </div>
      </div>
      <fieldset className="field" style={{ border: 0, padding: 0 }}>
        <legend className="label" style={{ marginBottom: 6 }}>Sex</legend>
        <div className="chips">
          {[['F', 'Female'], ['M', 'Male']].map(([v, l]) => (
            <button type="button" key={v} className="toggle-chip" aria-pressed={form.sex === v} onClick={() => setForm({ ...form, sex: v })}>{l}</button>
          ))}
        </div>
      </fieldset>
      <fieldset className="field" style={{ border: 0, padding: 0 }}>
        <legend className="label" style={{ marginBottom: 6 }}>Interests</legend>
        <div className="chips">
          {CATEGORIES.map((c) => (
            <button type="button" key={c} className="toggle-chip" aria-pressed={form.interests.includes(c)} onClick={() => toggle(c)}>{c}</button>
          ))}
        </div>
      </fieldset>
      {error && <p className="error" role="alert">{error}</p>}
      <button className="btn btn-brand btn-block" disabled={!ready || busy} aria-busy={busy}>{edit ? 'Save profile' : 'Finish profile · +5 tokens'}</button>
      {!ready && <p className="hint" style={{ textAlign: 'center' }}>Fill in course, year level, age and sex to continue.</p>}
      {edit && <button type="button" className="btn btn-ghost btn-block" onClick={signOut}>Sign out</button>}
    </form>
  )
  return edit ? body : <div className="center-page">{body}</div>
}
