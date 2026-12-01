import { useState } from 'react'
import { api } from '../api'
import AuthLayout from '../components/AuthLayout'
import { useApp } from '../app-context'
import { finishSignIn } from './auth-shared'
import PasswordInput from '../components/PasswordInput'

export default function Reset({ token }) {
  const { setUser, toast } = useApp()
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function submit(e) {
    e.preventDefault()
    if (password !== confirm) return setError("Passwords don't match")
    setBusy(true)
    setError('')
    try {
      const r = await api('/auth/reset', { method: 'POST', body: { token, password } })
      finishSignIn(setUser, toast, { ...r.user, token: r.token })
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <AuthLayout>
      <div className="auth-card">
        <a className="logo" href="#/welcome" style={{ padding: 0 }}>respondee</a>
        <div>
          <h1>Set a new password</h1>
          <p className="muted">Links work once and expire after 30 minutes.</p>
        </div>
        {!token ? (
          <p className="error" role="alert">This reset link is missing its code. <a href="#/forgot">Request a new one</a>.</p>
        ) : (
          <form onSubmit={submit} noValidate style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            <div className="field">
              <label htmlFor="new-password">New password</label>
              <PasswordInput id="new-password" value={password} minLength={8} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" required />
              <p className="hint">At least 8 characters.</p>
            </div>
            <div className="field">
              <label htmlFor="new-confirm">Confirm new password</label>
              <PasswordInput id="new-confirm" value={confirm} onChange={(e) => setConfirm(e.target.value)} autoComplete="new-password" required />
            </div>
            {error && <p className="error" role="alert">{error} {error.includes('invalid') && <a href="#/forgot">Request a new link</a>}</p>}
            <button className="btn btn-brand btn-block" disabled={busy || password.length < 8} aria-busy={busy}>Save password and log in</button>
          </form>
        )}
      </div>
    </AuthLayout>
  )
}
