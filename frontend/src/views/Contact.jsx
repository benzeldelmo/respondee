import { CheckCircle2 } from 'lucide-react'
import { useState } from 'react'
import { api } from '../api'
import { useApp } from '../app-context'
import { LandingFooter, LandingNav } from './Landing'

const TOPICS = ['General', 'University pilot', 'Research help', 'Report a problem', 'Privacy request']

export default function Contact({ topic }) {
  const { me } = useApp()
  const [f, setF] = useState({
    name: me?.name || '', email: me?.email || '', topic: TOPICS.includes(topic) ? topic : 'General', message: '',
  })
  const [errors, setErrors] = useState({})
  const [busy, setBusy] = useState(false)
  const [sent, setSent] = useState(false)
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })

  function validate() {
    const e = {}
    if (!f.name.trim()) e.name = 'Enter your name.'
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(f.email.trim())) e.email = 'Enter an email we can reply to.'
    if (f.message.trim().length < 10) e.message = 'Tell us a bit more (at least 10 characters).'
    if (f.message.length > 2000) e.message = 'Keep it under 2,000 characters.'
    setErrors(e)
    return !Object.keys(e).length
  }

  async function submit(ev) {
    ev.preventDefault()
    if (!validate()) return
    setBusy(true)
    try {
      await api('/contact', { method: 'POST', body: { ...f, name: f.name.trim(), email: f.email.trim(), message: f.message.trim() } })
      setSent(true)
    } catch (err) {
      setErrors({ form: err.message })
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="landing">
      <LandingNav />
      <main className="legal">
        <h1>Contact us</h1>
        <p className="legal-intro">Questions, a university pilot, research help, a problem to report, or a privacy request: send it here and Respondee Labs will reply by email.</p>
        {sent ? (
          <p className="notice good" role="status"><CheckCircle2 size={16} style={{ display: 'inline', verticalAlign: -3 }} aria-hidden="true" /> Thanks, we'll get back to you by email.</p>
        ) : (
          <form className="contact-form" onSubmit={submit} noValidate>
            <div className="row2">
              <div className="field">
                <label htmlFor="c-name">Name</label>
                <input id="c-name" className="input" value={f.name} onChange={set('name')} autoComplete="name" aria-invalid={!!errors.name} />
                {errors.name && <p className="error">{errors.name}</p>}
              </div>
              <div className="field">
                <label htmlFor="c-email">Email</label>
                <input id="c-email" type="email" className="input" value={f.email} onChange={set('email')} autoComplete="email" aria-invalid={!!errors.email} />
                {errors.email && <p className="error">{errors.email}</p>}
              </div>
            </div>
            <div className="field">
              <label htmlFor="c-topic">Topic</label>
              <select id="c-topic" className="select" value={f.topic} onChange={set('topic')}>
                {TOPICS.map((t) => <option key={t}>{t}</option>)}
              </select>
            </div>
            <div className="field">
              <label htmlFor="c-msg">Message</label>
              <textarea id="c-msg" className="textarea" style={{ minHeight: 160 }} value={f.message} onChange={set('message')} maxLength={2000} aria-invalid={!!errors.message} />
              {errors.message && <p className="error">{errors.message}</p>}
            </div>
            {errors.form && <p className="notice bad" role="alert">{errors.form}</p>}
            <button className="btn btn-brand" disabled={busy} aria-busy={busy} style={{ alignSelf: 'flex-start' }}>Send message</button>
          </form>
        )}
      </main>
      <LandingFooter />
    </div>
  )
}
