import { useState } from 'react'
import { api } from '../api'
import AuthLayout from '../components/AuthLayout'

// Demo: no email is sent. The reset link appears on screen (RESPONDEE_DEV_AUTH=1) and in the server log.
export default function Forgot() {
  const [email, setEmail] = useState('')
  const [busy, setBusy] = useState(false)
  const [sent, setSent] = useState(null)
  const [error, setError] = useState('')

  async function submit(e) {
    e.preventDefault()
    setBusy(true)
    setError('')
    try {
      setSent(await api('/auth/forgot', { method: 'POST', body: { email: email.trim() } }))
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
          <h1>Forgot password</h1>
          <p className="muted">Enter your university email. If an account exists, we'll send a reset link.</p>
        </div>
        {sent ? (
          <div className="notice good" role="status">
            <p>{sent.message}</p>
            {sent.reset_link && <p className="hint"><a href={sent.reset_link}>Open the reset link</a></p>}
          </div>
        ) : (
          <form onSubmit={submit} noValidate style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            <div className="field">
              <label htmlFor="forgot-email">University email</label>
              <input id="forgot-email" type="email" className="input" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" required />
            </div>
            {error && <p className="error" role="alert">{error}</p>}
            <button className="btn btn-brand btn-block" disabled={busy || !email.trim()} aria-busy={busy}>Send reset link</button>
          </form>
        )}
        <p className="hint" style={{ textAlign: 'center' }}><a href="#/login">Back to log in</a></p>
      </div>
    </AuthLayout>
  )
}
