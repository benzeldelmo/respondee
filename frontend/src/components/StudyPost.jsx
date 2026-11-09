import { Heart, MessageCircle, Share } from 'lucide-react'
import { useState } from 'react'
import { api, timeAgo } from '../api'
import { useApp } from '../app-context'
import { go, studyLink } from '../router'
import Avatar from './Avatar'

export function eligibilityLine(c = {}) {
  const parts = []
  if (c.year_levels?.length) parts.push(`${c.year_levels.map(ordinal).join(' / ')}-year`)
  if (c.courses?.length) parts.push(c.courses.join(', '))
  if (c.age_min != null || c.age_max != null) parts.push(`ages ${c.age_min ?? '?'}–${c.age_max ?? '?'}`)
  if (c.sex?.length === 1) parts.push(c.sex[0] === 'F' ? 'female' : 'male')
  return parts.length ? parts.join(' · ') : 'any BatStateU student'
}

function ordinal(n) {
  return n === 1 ? '1st' : n === 2 ? '2nd' : n === 3 ? '3rd' : `${n}th`
}

export function deadlineLabel(d) {
  return new Date(d + 'T00:00').toLocaleDateString('en-PH', { month: 'short', day: 'numeric' })
}

export default function StudyPost({ study, action, preview = false, onChange }) {
  const { toast } = useApp()
  const p = study.post
  const [heart, setHeart] = useState({ on: p.hearted, n: p.heart_count })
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

  async function share() {
    if (preview) return
    const url = studyLink(study.id)
    try {
      // share sheet on phones; desktop gets a copied link
      if (navigator.share && matchMedia('(pointer: coarse)').matches) await navigator.share({ title: study.title, url })
      else {
        await navigator.clipboard.writeText(url)
        toast('Link copied')
      }
    } catch { /* share sheet dismissed */ }
  }

  return (
    <article className="post">
      <Avatar name={p.author.name} />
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
            {preview ? study.title || 'Your study title' : (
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
        <div className="actions">
          <button className={`icon-btn ${heart.on ? 'on' : ''}`} onClick={toggleHeart} aria-pressed={heart.on} aria-label={`Heart, ${heart.n}`}>
            <Heart size={20} aria-hidden="true" /> <span className="num">{heart.n}</span>
          </button>
          <a className="icon-btn" href={preview ? undefined : `#/study/${study.id}`} aria-label={`Comments, ${p.comment_count}`}>
            <MessageCircle size={20} aria-hidden="true" /> <span className="num">{p.comment_count}</span>
          </a>
          <button className="icon-btn" onClick={share} aria-label="Share">
            <Share size={20} aria-hidden="true" /> Share
          </button>
        </div>
      </div>
    </article>
  )
}
