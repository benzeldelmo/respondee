import { avatarTint, initials } from '../api'

export default function Avatar({ name, size }) {
  return (
    <div className={`avatar ${size || ''}`} style={{ background: avatarTint(name) }} aria-hidden="true">
      {initials(name)}
    </div>
  )
}
