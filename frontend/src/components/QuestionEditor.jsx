import { ArrowDown, ArrowUp, Copy, Trash2 } from 'lucide-react'
import { CHOICE, GRID, QTYPE, QTYPES, draftError, newQuestion } from '../data/questionTypes'

// One question card in the study builder.
export default function QuestionEditor({ q, i, count, onChange, onRemove, onMove, onDuplicate }) {
  const t = QTYPE[q.type]
  const Icon = t.icon
  const lines = (xs) => xs.join('\n')
  const fromLines = (s) => s.split('\n')
  const err = draftError(q)

  function changeType(type) {
    // Keep the wording; carry options over between choice-like types
    const next = newQuestion(type)
    const keepOptions = (CHOICE.includes(type) || GRID.includes(type)) && q.options.some((o) => o.trim())
    onChange({ ...next, text: q.text, description: q.description, required: q.required, ...(keepOptions ? { options: q.options } : {}) })
  }

  return (
    <div className="qedit">
      <div className="qedit__head">
        <span className="qedit__n num">{i + 1}</span>
        <label className="qedit__type">
          <Icon size={16} aria-hidden="true" />
          <span className="sr-only">Question type</span>
          <select className="select select--bare" value={q.type} onChange={(e) => changeType(e.target.value)}>
            {QTYPES.map((x) => <option key={x.type} value={x.type}>{x.label}</option>)}
          </select>
        </label>
        <span className="qedit__tools">
          <button type="button" className="icon-btn" disabled={i === 0} aria-label={`Move question ${i + 1} up`} onClick={() => onMove(-1)}><ArrowUp size={17} aria-hidden="true" /></button>
          <button type="button" className="icon-btn" disabled={i === count - 1} aria-label={`Move question ${i + 1} down`} onClick={() => onMove(1)}><ArrowDown size={17} aria-hidden="true" /></button>
          <button type="button" className="icon-btn" aria-label={`Duplicate question ${i + 1}`} onClick={onDuplicate}><Copy size={17} aria-hidden="true" /></button>
          <button type="button" className="icon-btn" aria-label={`Remove question ${i + 1}`} onClick={onRemove}><Trash2 size={17} aria-hidden="true" /></button>
        </span>
      </div>

      <label className="sr-only" htmlFor={`qt${i}`}>Question {i + 1}</label>
      <input id={`qt${i}`} className="input qedit__text" placeholder="Question" value={q.text} maxLength={300} onChange={(e) => onChange({ ...q, text: e.target.value })} />
      <label className="sr-only" htmlFor={`qd${i}`}>Description</label>
      <input id={`qd${i}`} className="input qedit__desc" placeholder="Description (optional)" value={q.description} maxLength={500} onChange={(e) => onChange({ ...q, description: e.target.value })} />

      {CHOICE.includes(q.type) && (
        <div className="field">
          <label className="label" htmlFor={`qo${i}`}>Options <span className="muted">(one per line)</span></label>
          <textarea id={`qo${i}`} className="textarea" rows={Math.max(3, q.options.length)} value={lines(q.options)} onChange={(e) => onChange({ ...q, options: fromLines(e.target.value) })} />
          {q.type === 'mc' && (
            <label className="radio"><input type="checkbox" checked={q.allow_other} onChange={(e) => onChange({ ...q, allow_other: e.target.checked })} /> Add an "Other" option people can type into</label>
          )}
        </div>
      )}

      {GRID.includes(q.type) && (
        <div className="row2">
          <div className="field"><label className="label" htmlFor={`qr${i}`}>Rows <span className="muted">(one per line)</span></label>
            <textarea id={`qr${i}`} className="textarea" rows={3} value={lines(q.rows)} onChange={(e) => onChange({ ...q, rows: fromLines(e.target.value) })} /></div>
          <div className="field"><label className="label" htmlFor={`qc${i}`}>Columns <span className="muted">(one per line)</span></label>
            <textarea id={`qc${i}`} className="textarea" rows={3} value={lines(q.options)} onChange={(e) => onChange({ ...q, options: fromLines(e.target.value) })} /></div>
        </div>
      )}

      {q.type === 'scale' && (
        <div className="qedit__scale">
          <label className="field"><span className="label">From</span>
            <select className="select" value={q.scale_min} onChange={(e) => onChange({ ...q, scale_min: +e.target.value })}>{[0, 1].map((v) => <option key={v}>{v}</option>)}</select></label>
          <label className="field"><span className="label">To</span>
            <select className="select" value={q.scale_max} onChange={(e) => onChange({ ...q, scale_max: +e.target.value })}>{[2, 3, 4, 5, 6, 7, 8, 9, 10].map((v) => <option key={v}>{v}</option>)}</select></label>
          <label className="field"><span className="label">Label at {q.scale_min}</span>
            <input className="input" value={q.min_label} maxLength={40} placeholder="e.g. Not at all" onChange={(e) => onChange({ ...q, min_label: e.target.value })} /></label>
          <label className="field"><span className="label">Label at {q.scale_max}</span>
            <input className="input" value={q.max_label} maxLength={40} placeholder="e.g. Very much" onChange={(e) => onChange({ ...q, max_label: e.target.value })} /></label>
        </div>
      )}

      <div className="qedit__foot">
        <span className={err && q.text.trim() ? 'error' : 'hint'}>{err || (q.type === 'likert' ? 'Strongly disagree (1) to Strongly agree (5)' : q.type === 'rating' ? '1 to 5 stars' : '')}</span>
        <label className="qedit__req">
          Required
          <button type="button" role="switch" aria-checked={q.required} aria-label="Required" className="switch" onClick={() => onChange({ ...q, required: !q.required })}><span /></button>
        </label>
      </div>
    </div>
  )
}
