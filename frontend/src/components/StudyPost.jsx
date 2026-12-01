import { Heart, MessageCircle, Share } from 'lucide-react'
import { useState } from 'react'
import { api, timeAgo } from '../api'
import { useApp } from '../app-context'
import { go } from '../router'
import Avatar from './Avatar'
import ReportButton from './ReportButton'
import ShareSheet from './ShareSheet'

export function eligibilityLine(c = {}) {
  const parts = []
  if (c.year_levels?.length) parts.push(`${c.year_levels.map(ordinal).join(' / ')}-year`)
  if (c.courses?.length) parts.push(c.courses.join(', '))
  if (c.age_min != null || c.age_max != null) parts.push(`ages ${c.age_min ?? '?'}–${c.age_max ?? '?'}`)
  if (c.sex?.length === 1) parts.push(c.sex[0] === 'F' ? 'female' : 'male')
  if (c.levels?.length === 1) parts.push(c.levels[0].toLowerCase())
  if (c.programs?.length) parts.push(c.programs.length > 2 ? `${c.programs.length} fields` : c.programs.join(' / '))
  if (c.traits_any?.length) parts.push(c.traits_any.map((t) => t.toLowerCase()).join(' or '))
  if (c.employed === true) parts.push('currently employed')
  if (c.employed === false) parts.push('not employed')
  if (c.public_only) parts.push('public universities')
  return parts.length ? parts.join(' · ') : 'any student'
}

function ordinal(n) {
  return n === 1 ? '1st' : n === 2 ? '2nd' : n === 3 ? '3rd' : `${n}th`
}

export function deadlineLabel(d) {
  return new Date(d + 'T00:00').toLocaleDateString('en-PH', { month: 'short', day: 'numeric' })
}

export default function StudyPost({ study, action, preview = false, hideActions = false, onChange }) {
  const { toast, me } = useApp()
  const p = study.post
  const [heart, setHeart] = useState({ on: p.hearted, n: p.heart_count })
  const [sharing, setSharing] = useState(false)
  const answered = Math.min(p.answered_count, study.required_respondents)
  const pct = study.required_respondents ? (answered / study.required_respondents) * 100 : 0
  const minutes = study.est_minutes ?? 1
  const open = () => !preview && go(`/study/${study.id}`)

  async function toggleHeart() {
    if (preview) return
    const next = { on: !heart.on, n: heart.n + (heart.on ? -1 : 1) }
    setHeart(next)
    try {
      const r = await api(`/studies/${study.id}/heart`, { method: 'POST' })
      setHeart({ on: r.hearted, n: r.heart_count })
      onChange?.()
    } catch {
      setHeart(heart)
      toast('Could not save your heart. Try again.')
    }
  }

  return (
    <article className="post">
      <Avatar name={p.author.name} photo={p.author.photo} />
      <div style={{ minWidth: 0 }}>
        <div className="post-head">
          <b>{p.author.name}</b>
          <span className="muted">· {p.author.program}</span>
          <span className="muted" style={{ flex: 'none' }}>· {preview ? 'now' : timeAgo(p.created_at)}</span>
        </div>
        {p.caption && <p className="caption">{p.caption}</p>}
        <div className={`study-card ${preview ? '' : 'clickable'}`} onClick={open}>
          <span className="chip chip-cat">{study.category || 'Category'}</span>
          <h3>
            {preview ? study.title || 'Your questionnaire title' : (
              <a href={`#/study/${study.id}`} onClick={(e) => e.stopPropagation()} style={{ color: 'inherit', textDecoration: 'none' }}>{study.title}</a>
            )}
          </h3>
          <p className="elig">For {eligibilityLine(study.criteria)} · closes {study.deadline ? deadlineLabel(study.deadline) : '—'}</p>
          <div className="meter" role="progressbar" aria-valuemin={0} aria-valuemax={study.required_respondents} aria-valuenow={answered} aria-label="Responses so far">
            <i style={{ width: `${pct}%` }} />
          </div>
          <div className="card-row">
            <span className="num">{answered} of {study.required_respondents} answered</span>
            <span className="chip chip-token num">+{study.reward || 0} tokens</span>
            <span className="num">{minutes} min</span>
            <span className="spacer" />
            {action}
          </div>
        </div>
        {!hideActions && <div className="actions">
          <button className={`icon-btn ${heart.on ? 'on' : ''}`} onClick={toggleHeart} aria-pressed={heart.on} aria-label={`Heart, ${heart.n}`}>
            <Heart size={20} aria-hidden="true" /> <span className="num">{heart.n}</span>
          </button>
          <a className="icon-btn" href={preview ? undefined : `#/study/${study.id}`} aria-label={`Comments, ${p.comment_count}`}>
            <MessageCircle size={20} aria-hidden="true" /> <span className="num">{p.comment_count}</span>
          </a>
          <button className={`icon-btn ${sharing ? 'is-open' : ''}`} onClick={() => !preview && setSharing(true)} aria-haspopup="dialog" aria-label="Share">
            <Share size={20} aria-hidden="true" /> Share
          </button>
          {!preview && me && study.owner_id !== me.id && <><span className="spacer" /><ReportButton kind="study" targetId={study.id} /></>}
        </div>}
        {sharing && study.invite_token && <ShareSheet study={study} onClose={() => setSharing(false)} />}
      </div>
    </article>
  )
}
