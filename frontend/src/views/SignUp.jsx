import { useState } from 'react'
import { api } from '../api'
import { useApp } from '../app-context'
import { go } from '../router'

export default function SignUp() {
  const { setUser, toast } = useApp()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(e) {
    e.preventDefault()
    setBusy(true)
    setError('')
    try {
      const u = await api('/signup', { method: 'POST', body: { name, email } })
      setUser(u)
      if (u.profile) {
        go('/')
        toast(`Welcome back, ${u.name.split(' ')[0]}`)
      } else go('/onboarding')
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  async function useDemo() {
    await setUser({ id: 'demo-researcher' })
    go('/')
  }

  return (
    <div className="center-page">
      <form className="auth-card" onSubmit={submit} noValidate>
        <a className="logo" href="#/welcome" style={{ padding: 0 }}>respondee</a>
        <div>
          <h1>Sign up or log in</h1>
          <p className="muted">Use your BatStateU student email. New here? You get 15 tokens to start. Been here before? The same email takes you back to your account.</p>
        </div>
        <div className="field">
          <label htmlFor="name">Full name</label>
          <input id="name" className="input" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" required />
        </div>
        <div className="field">
          <label htmlFor="email">BatStateU email</label>
          <input id="email" type="email" className="input" placeholder="you@g.batstate-u.edu.ph" value={email}
            onChange={(e) => setEmail(e.target.value)} autoComplete="email" aria-invalid={!!error} aria-describedby="email-err" required />
          {error && <p className="error" id="email-err" role="alert">{error}</p>}
        </div>
        <button className="btn btn-brand btn-block" disabled={busy || !name.trim() || !email.trim()} aria-busy={busy}>Continue</button>
        <button type="button" className="btn btn-ghost btn-block" onClick={useDemo}>Use demo researcher account</button>
      </form>
    </div>
  )
}
