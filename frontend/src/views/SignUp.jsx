import { useEffect, useRef, useState } from 'react'
import { api } from '../api'
import { useApp } from '../app-context'
import { go, takeNext } from '../router'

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
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const googleBtn = useRef(null)

  useEffect(() => {
    api('/auth/config').then(setConfig).catch(() => setConfig({ google_client_id: null, dev_auth: true }))
  }, [])

  function signedIn(u) {
    setUser(u)
    if (u.profile) {
      go(takeNext() || '/')
      toast(`Welcome back, ${u.name.split(' ')[0]}`)
    } else go('/onboarding')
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
    setBusy(true)
    setError('')
    try {
      signedIn(await api('/signup', { method: 'POST', body: { name, email } }))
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
          <p className="muted">Use your university Google account. New here? Finish your background questions to get your welcome gift.</p>
        </div>

        {config?.google_client_id && (
          <div className="google-slot" aria-busy={busy}>
            <div ref={googleBtn} />
          </div>
        )}
        {error && <p className="error" role="alert">{error}</p>}

        {config?.dev_auth && (
          <form onSubmit={submit} noValidate style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            {config.google_client_id && <p className="hint" style={{ textAlign: 'center' }}>or, in demo mode</p>}
            <div className="field">
              <label htmlFor="name">Full name</label>
              <input id="name" className="input" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" required />
            </div>
            <div className="field">
              <label htmlFor="email">University email</label>
              <input id="email" type="email" className="input" placeholder="you@g.batstate-u.edu.ph" value={email}
                onChange={(e) => setEmail(e.target.value)} autoComplete="email" required />
              <p className="hint">Demo mode: no password. The same email takes you back to your account.</p>
            </div>
            <button className="btn btn-brand btn-block" disabled={busy || !name.trim() || !email.trim()} aria-busy={busy}>Continue</button>
            <button type="button" className="btn btn-ghost btn-block" onClick={useDemo}>Use demo researcher account</button>
          </form>
        )}
      </div>
    </div>
  )
}
