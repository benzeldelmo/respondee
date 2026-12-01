import { useEffect, useState } from 'react'
import { api } from '../api'
import { useApp } from '../app-context'
import StudyPost from '../components/StudyPost'
import { go, setNext } from '../router'

// Public, view-only invitation opened from a share link or QR code.
export default function Invite({ token }) {
  const { me } = useApp()
  const [inv, setInv] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    api(`/public/invites/${token}`).then(setInv).catch((e) => setError(e.message))
  }, [token])

  if (error) {
    return (
      <div className="invite">
        <a className="logo" href="#/welcome" style={{ padding: 0 }}>respondee</a>
        <p className="notice bad">{error}</p>
        <a className="btn btn-ghost" href="#/welcome">See what Respondee is</a>
      </div>
    )
  }
  if (!inv) return <div className="invite"><div className="skeleton" style={{ height: 320 }} /></div>

  const first = inv.author.name.split(' ')[0]
  const study = {
    id: inv.id, title: inv.title, category: inv.category, deadline: inv.deadline, criteria: inv.criteria,
    required_respondents: inv.required_respondents, reward: inv.reward, est_minutes: inv.est_minutes,
    post: { author: inv.author, caption: inv.caption, created_at: Date.now() / 1000, heart_count: 0, hearted: false, comment_count: 0, answered_count: inv.answered_count },
  }
  const closed = inv.status !== 'open' || inv.full
  const sameSchool = me && me.community === inv.community

  function signUp() {
    setNext(`/study/${inv.id}`)
    go('/signup')
  }

  let action
  if (closed) action = <p className="notice warn">This questionnaire is no longer taking responses.</p>
  else if (!me) action = <button className="btn btn-brand btn-block" onClick={signUp}>Sign up to answer and earn +{inv.reward} tokens</button>
  else if (sameSchool) action = <a className="btn btn-brand btn-block" href={`#/study/${inv.id}`}>Answer this questionnaire</a>
  else action = <p className="notice warn">Only students at {inv.community_name} can answer this questionnaire.</p>

  return (
    <main className="invite">
      <a className="logo" href="#/welcome" style={{ padding: 0 }}>respondee</a>
      <div className="invite-head">
        <h1>{first} invited you to answer their questionnaire</h1>
      </div>
      <div className="bleed">
        <StudyPost study={study} preview hideActions />
      </div>
      <section>
        <h2>About this questionnaire</h2>
        <p style={{ marginTop: 6, whiteSpace: 'pre-wrap' }}>{inv.abstract}</p>
      </section>
      {action}
      <p className="invite-note">
        Respondee is where university students answer each other's research and earn tokens. <a href="#/welcome">Learn more</a>
      </p>
    </main>
  )
}
