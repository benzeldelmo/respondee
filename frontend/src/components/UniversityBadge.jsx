import { Landmark } from 'lucide-react'

// A university's name as recognized from the student's email, with its seal when the registry has one.
// The BatStateU seal is for the demo only: it's the university's protected mark.
export default function UniversityBadge({ name, logo, note, compact = false }) {
  return (
    <div className={`uni-badge ${compact ? 'uni-badge--compact' : ''}`}>
      {logo
        ? <img className="uni-badge__logo" src={logo} alt="" width="40" height="40" />
        : <span className="uni-badge__icon" aria-hidden="true"><Landmark size={compact ? 16 : 20} /></span>}
      <span style={{ minWidth: 0 }}>
        <b>{name}</b>
        {note && <span className="hint" style={{ display: 'block' }}>{note}</span>}
      </span>
    </div>
  )
}
