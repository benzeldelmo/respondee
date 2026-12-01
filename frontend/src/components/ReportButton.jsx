import { Flag } from 'lucide-react'
import { useState } from 'react'
import { api } from '../api'
import { useApp } from '../app-context'

const REASONS = [['spam', 'Spam'], ['inappropriate', 'Inappropriate'], ['misleading', 'Misleading'], ['other', 'Something else']]

// Lets a student flag a study or a comment for an admin to review.
export default function ReportButton({ kind, targetId, compact = false }) {
  const { toast } = useApp()
  const [open, setOpen] = useState(false)
  const [reason, setReason] = useState('')
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const label = kind === 'study' ? 'Report this questionnaire' : 'Report this comment'

  async function send(e) {
    e.preventDefault()
    setBusy(true)
    setError('')
    try {
      await api('/reports', { method: 'POST', body: { kind, target_id: targetId, reason, note: note.trim() } })
      setOpen(false)
      toast('Thanks. An admin will review it.')
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <button type="button" className={`icon-btn ${compact ? 'icon-btn--quiet' : ''}`} aria-label={label} title={label} onClick={() => setOpen(true)}>
        <Flag size={compact ? 14 : 18} aria-hidden="true" />{!compact && <span className="sr-only">{label}</span>}
      </button>
      {open && (
        <div className="adm-backdrop" onClick={(e) => e.target === e.currentTarget && setOpen(false)}>
          <form className="adm-dialog" role="dialog" aria-modal="true" aria-labelledby="report-title" onSubmit={send}>
            <h2 id="report-title">{label}</h2>
            <p className="muted">An admin reviews every report. The researcher isn't told who reported.</p>
            <div className="chips" role="radiogroup" aria-label="Reason">
              {REASONS.map(([v, l]) => <button type="button" key={v} role="radio" aria-checked={reason === v} className="toggle-chip" aria-pressed={reason === v} onClick={() => setReason(v)}>{l}</button>)}
            </div>
            <label className="field">
              <span className="label">Anything to add? <span className="muted">(optional)</span></span>
              <textarea className="textarea" rows={3} maxLength={500} value={note} onChange={(e) => setNote(e.target.value)} />
            </label>
            {error && <p className="error" role="alert">{error}</p>}
            <div className="adm-dialog__actions">
              <button type="button" className="btn btn-ghost" onClick={() => setOpen(false)}>Cancel</button>
              <button className="btn btn-dark" disabled={!reason || busy} aria-busy={busy}>Send report</button>
            </div>
          </form>
        </div>
      )}
    </>
  )
}
