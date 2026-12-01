import { avatarTint, initials } from '../api'

// A photo when the person added one, otherwise their initials on a tint.
export default function Avatar({ name, photo, size }) {
  if (photo) return <img className={`avatar ${size || ''}`} src={photo} alt="" aria-hidden="true" />
  return (
    <div className={`avatar ${size || ''}`} style={{ background: avatarTint(name) }} aria-hidden="true">
      {initials(name)}
    </div>
  )
}
