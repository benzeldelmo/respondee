import { useEffect, useRef, useState } from 'react'
import { api } from '../api'
import { useApp } from '../app-context'
import UniversityBadge from '../components/UniversityBadge'
import { go } from '../router'
import { finishSignIn } from './auth-shared'

const GSI_SRC = 'https://accounts.google.com/gsi/client'

function loadGsi() {
  if (window.google?.accounts?.id) return Promise.resolve()
  return new Promise((resolve, reject) => {
    const s = document.createElement('script')
    s.src = GSI_SRC
    s.async = true
    s.onload = resolve
    s.onerror = () => reject(new Error('Could not load Google sign-in. Check your connection.'))
    document.head.appendChild(s)
  })
}

export default function SignUp() {
  const { setUser, toast } = useApp()
  const [config, setConfig] = useState(null)
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const googleBtn = useRef(null)
  const [uni, setUni] = useState(null) // lookup result for the typed email
  const [req, setReq] = useState({ open: false, name: '', note: '', sent: false, busy: false, error: '' })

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

  function signedIn(u) {
    finishSignIn(setUser, toast, u)
  }

  useEffect(() => {
    if (!config?.google_client_id || !googleBtn.current) return
    let live = true
    loadGsi()
      .then(() => {
        if (!live) return
        window.google.accounts.id.initialize({
          client_id: config.google_client_id,
          callback: async ({ credential }) => {
            setError('')
            setBusy(true)
            try {
              const r = await api('/auth/google', { method: 'POST', body: { credential } })
              signedIn({ ...r.user, token: r.token })
            } catch (err) {
              setError(err.message)
            } finally {
              setBusy(false)
            }
          },
        })
        window.google.accounts.id.renderButton(googleBtn.current, { theme: 'outline', size: 'large', text: 'continue_with', shape: 'pill', width: 320 })
      })
      .catch((e) => setError(e.message))
    return () => { live = false }
  }, [config]) // eslint-disable-line react-hooks/exhaustive-deps

  async function submit(e) {
    e.preventDefault()
    if (password !== confirm) return setError("Passwords don't match")
    setBusy(true)
    setError('')
    try {
      const r = await api('/auth/signup', { method: 'POST', body: { name, email, password } })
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
    <div className="center-page">
      <div className="auth-card">
        <a className="logo" href="#/welcome" style={{ padding: 0 }}>respondee</a>
        <div>
          <h1>Sign up or log in</h1>
          <p className="muted">Use your university email and a password, or your university Google account. New here? Finish your background questions to get your welcome gift.</p>
        </div>

        {config?.google_client_id && (
          <div className="google-slot" aria-busy={busy}>
            <div ref={googleBtn} />
          </div>
        )}
        {error && <p className="error" role="alert">{error}</p>}

        {(
          <form onSubmit={submit} noValidate style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            {config?.google_client_id && <p className="hint" style={{ textAlign: 'center' }}>or, with email and password</p>}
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
              <input id="password" type="password" className="input" value={password} minLength={8}
                onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" required />
              <p className="hint">At least 8 characters.</p>
            </div>
            <div className="field">
              <label htmlFor="confirm">Confirm password</label>
              <input id="confirm" type="password" className="input" value={confirm}
                onChange={(e) => setConfirm(e.target.value)} autoComplete="new-password" required />
            </div>
            {uni?.recognized && <UniversityBadge name={uni.name} logo={uni.logo} note="Your university community" />}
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
            <button className="btn btn-brand btn-block" disabled={busy || !name.trim() || !email.trim() || password.length < 8 || uni?.recognized === false} aria-busy={busy}>Create account</button>
            <p className="hint" style={{ textAlign: 'center' }}>Already have an account? <a href="#/login">Log in</a></p>
            {config?.dev_auth && <button type="button" className="btn btn-ghost btn-block" onClick={useDemo}>Use demo researcher account</button>}
          </form>
        )}
      </div>
    </div>
  )
}
