import { useEffect, useState } from 'react'
import { api } from '../api'
import AuthLayout from '../components/AuthLayout'
import { useApp } from '../app-context'
import GoogleSignIn from '../components/GoogleSignIn'
import PasswordInput from '../components/PasswordInput'
import UniversityBadge from '../components/UniversityBadge'
import { go } from '../router'
import { finishSignIn } from './auth-shared'

export default function SignUp() {
  const { setUser, toast } = useApp()
  const [config, setConfig] = useState(null)
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [uni, setUni] = useState(null) // lookup result for the typed email
  const [req, setReq] = useState({ open: false, name: '', note: '', sent: false, busy: false, error: '' })
  const [pending, setPending] = useState(null) // { email, dev_code? } once a code is sent
  const [code, setCode] = useState('')

  // Recognize the university as the email is typed
  useEffect(() => {
    const e = email.trim()
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e)) { setUni(null); return }
    const t = setTimeout(() => {
      api('/universities/lookup', { method: 'POST', body: { email: e } })
        .then(setUni)
        .catch((err) => setUni({ error: err.message }))
    }, 300)
    return () => clearTimeout(t)
  }, [email])

  async function sendRequest(e) {
    e.preventDefault()
    setReq((r) => ({ ...r, busy: true, error: '' }))
    try {
      await api('/university-requests', { method: 'POST', body: { email: email.trim(), university_name: req.name.trim(), note: req.note.trim() } })
      setReq((r) => ({ ...r, busy: false, sent: true }))
    } catch (err) {
      setReq((r) => ({ ...r, busy: false, error: err.message }))
    }
  }

  useEffect(() => {
    api('/auth/config').then(setConfig).catch(() => setConfig({ google_client_id: null, dev_auth: true }))
  }, [])

  const signedIn = (u) => finishSignIn(setUser, toast, u)

  async function submit(e) {
    e.preventDefault()
    if (password !== confirm) return setError("Passwords don't match")
    setBusy(true)
    setError('')
    try {
      const r = await api('/auth/signup', { method: 'POST', body: { name, email, password } })
      if (r.token) signedIn({ ...r.user, token: r.token })  // no mail server: account opens without a code
      else setPending(r)
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  async function verify(e) {
    e.preventDefault()
    setBusy(true)
    setError('')
    try {
      const r = await api('/auth/verify', { method: 'POST', body: { email: pending.email, code: code.trim() } })
      signedIn({ ...r.user, token: r.token })
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  async function useDemo() {
    await setUser({ id: 'demo-researcher', token: null })
    go('/')
  }

  return (
    <AuthLayout>
      <div className="auth-card">
        <a className="logo" href="#/welcome" style={{ padding: 0 }}>respondee</a>
        <div>
          <h1>Create your account</h1>
          <p className="muted">Use your university email. Finish two short steps after this and your welcome gift is yours.</p>
        </div>

        {pending ? (
          <form onSubmit={verify} noValidate className="auth-form">
            <p>We sent a 6-digit code to <b>{pending.email}</b>. Enter it to confirm this email is yours.</p>
            {pending.dev_code && <p className="hint" role="status">Demo mode: your code is <b className="num">{pending.dev_code}</b></p>}
            <div className="field">
              <label htmlFor="code">Code</label>
              <input id="code" className="input num" inputMode="numeric" autoComplete="one-time-code" maxLength={6}
                value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))} required />
              <p className="hint">It expires in 15 minutes. Check your spam folder if you don't see it.</p>
            </div>
            {error && <p className="error" role="alert">{error}</p>}
            <button className="btn btn-brand btn-block" disabled={busy || code.length !== 6} aria-busy={busy}>Confirm email</button>
            <button type="button" className="btn btn-ghost btn-block" onClick={() => { setPending(null); setCode(''); setError('') }}>Use a different email</button>
          </form>
        ) : (
        <form onSubmit={submit} noValidate className="auth-form">
            <div className="field">
              <label htmlFor="name">Full name</label>
              <input id="name" className="input" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" required />
            </div>
            <div className="field">
              <label htmlFor="email">University email</label>
              <input id="email" type="email" className="input" placeholder="you@g.batstate-u.edu.ph" value={email}
                onChange={(e) => setEmail(e.target.value)} autoComplete="email" required />
              <p className="hint">Use your university email. Other emails can't sign up.</p>
            </div>
            <div className="field">
              <label htmlFor="password">Password</label>
              <PasswordInput id="password" value={password} minLength={8}
                onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" required />
              <p className="hint">At least 8 characters.</p>
            </div>
            <div className="field">
              <label htmlFor="confirm">Confirm password</label>
              <PasswordInput id="confirm" value={confirm}
                onChange={(e) => setConfirm(e.target.value)} autoComplete="new-password" required />
            </div>
            {uni?.recognized && <UniversityBadge name={uni.name} logo={uni.logo} note={uni.official ? 'Official research platform' : 'Your university community'} />}
            {uni?.error && <p className="hint" role="status">{uni.error}</p>}
            {uni && uni.recognized === false && (
              <div className="uni-request" role="region" aria-label="Request your university">
                {req.sent ? (
                  <p className="notice good">Request sent. We'll email {email.trim()} when your university is on Respondee.</p>
                ) : (
                  <>
                    <p><b>Your university isn't on Respondee yet.</b> Tell us which one it is and we'll let you know when it's ready.</p>
                    {!req.open ? (
                      <button type="button" className="btn btn-ghost btn-block" onClick={() => setReq((r) => ({ ...r, open: true }))}>Request your university</button>
                    ) : (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                        <div className="field">
                          <label htmlFor="uname">University name</label>
                          <input id="uname" className="input" value={req.name} maxLength={160} placeholder="e.g. De La Salle University" onChange={(e) => setReq((r) => ({ ...r, name: e.target.value }))} />
                        </div>
                        <div className="field">
                          <label htmlFor="unote">Campus or note <span className="muted">(optional)</span></label>
                          <input id="unote" className="input" value={req.note} maxLength={500} onChange={(e) => setReq((r) => ({ ...r, note: e.target.value }))} />
                        </div>
                        {req.error && <p className="error" role="alert">{req.error}</p>}
                        <button type="button" className="btn btn-dark btn-block" disabled={req.busy || req.name.trim().length < 2} aria-busy={req.busy} onClick={sendRequest}>Send request</button>
                      </div>
                    )}
                  </>
                )}
              </div>
            )}
            {error && <p className="error" role="alert">{error}</p>}
            <button className="btn btn-brand btn-block" disabled={busy || !name.trim() || !email.trim() || password.length < 8 || uni?.recognized === false} aria-busy={busy}>Sign up</button>
          </form>
        )}

        <GoogleSignIn config={config} onSignedIn={signedIn} mode="signup" />

        <p className="auth-foot">Already have an account? <a href="#/login"><b>Log in</b></a></p>
        {config?.dev_auth && <button type="button" className="btn btn-ghost btn-block" onClick={useDemo}>Maiki Kin Tos (Demo Account)</button>}
      </div>
    </AuthLayout>
  )
}
