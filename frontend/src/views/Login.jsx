import { useEffect, useState } from 'react'
import { api } from '../api'
import { useApp } from '../app-context'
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

export default function Login() {
  const { setUser, toast } = useApp()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [config, setConfig] = useState(null)
  const [gsiError, setGsiError] = useState('')

  useEffect(() => {
    api('/auth/config').then(setConfig).catch(() => setConfig({ google_client_id: null, dev_auth: false }))
  }, [])

  // Google sign-in: university accounts only (the server checks the domain)
  useEffect(() => {
    if (!config?.google_client_id) return
    let live = true
    const slot = document.getElementById('login-google')
    loadGsi()
      .then(() => {
        if (!live || !slot) return
        window.google.accounts.id.initialize({
          client_id: config.google_client_id,
          callback: async ({ credential }) => {
            setError('')
            setBusy(true)
            try {
              const r = await api('/auth/google', { method: 'POST', body: { credential } })
              finishSignIn(setUser, toast, { ...r.user, token: r.token })
            } catch (err) {
              setError(err.message)
            } finally {
              setBusy(false)
            }
          },
        })
        window.google.accounts.id.renderButton(slot, { theme: 'outline', size: 'large', text: 'continue_with', shape: 'pill', width: 320 })
      })
      .catch((e) => setGsiError(e.message))
    return () => { live = false }
  }, [config, setUser, toast])

  async function submit(e) {
    e.preventDefault()
    setBusy(true)
    setError('')
    try {
      const r = await api('/auth/login', { method: 'POST', body: { email: email.trim(), password } })
      finishSignIn(setUser, toast, { ...r.user, token: r.token })
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="center-page">
      <div className="auth-card">
        <a className="logo" href="#/welcome" style={{ padding: 0 }}>respondee</a>
        <div>
          <h1>Log in</h1>
          <p className="muted">Use your university email and password, or your university Google account.</p>
        </div>

        {config?.google_client_id && (
          <>
            <div className="google-slot" aria-busy={busy}><div id="login-google" /></div>
            {gsiError && <p className="error" role="alert">{gsiError}</p>}
            <p className="hint" style={{ textAlign: 'center' }}>or, with email and password</p>
          </>
        )}
        {error && <p className="error" role="alert">{error}</p>}

        <form onSubmit={submit} noValidate style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          <div className="field">
            <label htmlFor="login-email">University email</label>
            <input id="login-email" type="email" className="input" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" required />
          </div>
          <div className="field">
            <label htmlFor="login-password">Password</label>
            <input id="login-password" type="password" className="input" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" required />
          </div>
          <button className="btn btn-brand btn-block" disabled={busy || !email.trim() || !password} aria-busy={busy}>Log in</button>
          <p className="hint" style={{ textAlign: 'center' }}><a href="#/forgot">Forgot password?</a></p>
          <p className="hint" style={{ textAlign: 'center' }}>New here? <a href="#/signup">Create an account</a></p>
        </form>
      </div>
    </div>
  )
}
