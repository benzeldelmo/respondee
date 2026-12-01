import { useEffect, useState } from 'react'
import { api } from '../api'
import AuthLayout from '../components/AuthLayout'
import { useApp } from '../app-context'
import GoogleSignIn from '../components/GoogleSignIn'
import PasswordInput from '../components/PasswordInput'
import { finishSignIn } from './auth-shared'

export default function Login() {
  const { setUser, toast } = useApp()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [config, setConfig] = useState(null)

  useEffect(() => {
    api('/auth/config').then(setConfig).catch(() => setConfig({ google_client_id: null, dev_auth: false }))
  }, [])

  const signedIn = (u) => finishSignIn(setUser, toast, u)

  async function submit(e) {
    e.preventDefault()
    setBusy(true)
    setError('')
    try {
      const r = await api('/auth/login', { method: 'POST', body: { email: email.trim(), password } })
      signedIn({ ...r.user, token: r.token })
    } catch (err) {
      setError(err.message)
      setBusy(false)
    }
  }

  return (
    <AuthLayout>
      <div className="auth-card">
        <a className="logo" href="#/welcome" style={{ padding: 0 }}>respondee</a>
        <div>
          <h1>Log in</h1>
          <p className="muted">Welcome back. Use your university email.</p>
        </div>

        <form onSubmit={submit} noValidate className="auth-form">
          <div className="field">
            <label htmlFor="login-email">Email</label>
            <input id="login-email" type="email" className="input" placeholder="you@g.batstate-u.edu.ph" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" required />
          </div>
          <div className="field">
            <label htmlFor="login-password">Password</label>
            <PasswordInput id="login-password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" required />
          </div>
          <div className="auth-links">
            <a href="#/forgot">Forgot password?</a>
            <span className="muted">New here? <a href="#/signup">Create an account</a></span>
          </div>
          {error && <p className="error" role="alert">{error}</p>}
          <button className="btn btn-brand btn-block" disabled={busy || !email.trim() || !password} aria-busy={busy}>Log in</button>
        </form>

        <GoogleSignIn config={config} onSignedIn={signedIn} mode="login" />
      </div>
    </AuthLayout>
  )
}
