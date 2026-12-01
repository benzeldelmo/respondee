import { Eye, EyeOff } from 'lucide-react'
import { useState } from 'react'

// Password field with a show/hide toggle. Props pass through to the <input>.
export default function PasswordInput(props) {
  const [shown, setShown] = useState(false)
  return (
    <div className="pw-wrap">
      <input {...props} type={shown ? 'text' : 'password'} className="input pw-input" />
      <button type="button" className="pw-toggle" aria-label={shown ? 'Hide password' : 'Show password'} aria-pressed={shown}
        onClick={() => setShown(!shown)}>
        {shown ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
      </button>
    </div>
  )
}
