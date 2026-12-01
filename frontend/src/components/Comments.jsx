import { SendHorizontal } from 'lucide-react'
import { useEffect, useState } from 'react'
import { api, timeAgo } from '../api'
import Avatar from './Avatar'
import ReportButton from './ReportButton'

export default function Comments({ studyId }) {
  const [items, setItems] = useState(null)
  const [text, setText] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    api(`/studies/${studyId}/comments`).then(setItems).catch(() => setItems([]))
  }, [studyId])

  async function send(e) {
    e.preventDefault()
    if (!text.trim()) return
    setBusy(true)
    setError('')
    try {
      const c = await api(`/studies/${studyId}/comments`, { method: 'POST', body: { text } })
      setItems([...(items || []), c])
      setText('')
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="comments" aria-label="Comments">
      <h2>Comments</h2>
      {items === null && <div className="skeleton" style={{ height: 48, marginTop: 12 }} />}
      {items?.length === 0 && <p className="muted" style={{ padding: '12px 0' }}>No comments yet. Say hi to the researcher.</p>}
      {items?.map((c) => (
        <div className="comment" key={c.id}>
          <Avatar name={c.author.name} photo={c.author.photo} size="sm" />
          <div>
            <div className="comment__head"><b>{c.author.name}</b> <span className="muted">· {timeAgo(c.created_at)}</span><ReportButton kind="comment" targetId={c.id} compact /></div>
            <p style={{ overflowWrap: 'anywhere' }}>{c.text}</p>
          </div>
        </div>
      ))}
      <form className="composer" onSubmit={send}>
        <label htmlFor="comment" className="sr-only">Write a comment</label>
        <input id="comment" className="input" placeholder="Write a comment" value={text} maxLength={500} onChange={(e) => setText(e.target.value)} />
        <button className="btn btn-dark" disabled={busy || !text.trim()} aria-busy={busy} aria-label="Send comment"><SendHorizontal size={18} aria-hidden="true" /></button>
      </form>
      {error && <p className="error" role="alert">{error}</p>}
    </section>
  )
}
