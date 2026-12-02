import { ChevronRight, CircleHelp, FileText, Mail, Shield, TriangleAlert, Compass } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { api, download } from '../api'
import { useApp } from '../app-context'
import Avatar from '../components/Avatar'
import { go } from '../router'


function Switch({ label, hint, checked, onChange, disabled }) {
  return (
    <div className="set-row">
      <div>
        <div className="set-label">{label}</div>
        {hint && <p className="set-hint">{hint}</p>}
      </div>
      <button type="button" role="switch" aria-checked={checked} aria-label={label} className="switch" disabled={disabled} onClick={() => onChange(!checked)}>
        <span />
      </button>
    </div>
  )
}

export function General() {
  const { me, setUser, toast } = useApp()
  const [busy, setBusy] = useState(false)
  const s = me.settings
  async function save(patch) {
    setBusy(true)
    try { setUser(await api('/me/settings', { method: 'PUT', body: patch })) } catch (e) { toast(e.message) } finally { setBusy(false) }
  }
  return (
    <>
      <div className="set-row">
        <div>
          <div className="set-label" id="theme-label">Theme</div>
          <p className="set-hint">System follows your device.</p>
        </div>
        <div className="segmented" role="radiogroup" aria-labelledby="theme-label">
          {[['system', 'System'], ['light', 'Light'], ['dark', 'Dark']].map(([v, l]) => (
            <button key={v} type="button" role="radio" aria-checked={s.theme === v} disabled={busy} onClick={() => save({ theme: v })}>{l}</button>
          ))}
        </div>
      </div>
      <Switch label="Celebrations" hint="Show a celebration when you earn tokens. When off, you get a short message instead."
        checked={s.celebrations} disabled={busy} onChange={(v) => save({ celebrations: v })} />
      <Switch label="Reduce motion" hint="Turn off animations across the app."
        checked={s.reduce_motion} disabled={busy} onChange={(v) => save({ reduce_motion: v })} />
    </>
  )
}

// Center-crops and shrinks a picked image to 256 px, so uploads stay small.
function toAvatarDataUrl(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      const side = Math.min(img.width, img.height)
      const c = Object.assign(document.createElement('canvas'), { width: 256, height: 256 })
      c.getContext('2d').drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, 256, 256)
      URL.revokeObjectURL(url)
      resolve(c.toDataURL('image/jpeg', 0.86))
    }
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error("That file isn't an image we can read")) }
    img.src = url
  })
}

export function Personalization() {
  const { me, setUser, toast } = useApp()
  const [name, setName] = useState(me.name)
  const [bio, setBio] = useState(me.bio || '')
  const [busy, setBusy] = useState('')
  const file = useRef(null)
  const dirty = name.trim() !== me.name || bio.trim() !== (me.bio || '')

  async function pick(e) {
    const f = e.target.files?.[0]
    e.target.value = ''
    if (!f) return
    setBusy('photo')
    try {
      const data_url = await toAvatarDataUrl(f)
      setUser(await api('/me/photo', { method: 'PUT', body: { data_url } }))
      toast('Photo updated')
    } catch (err) { toast(err.message) } finally { setBusy('') }
  }
  async function removePhoto() {
    setBusy('remove')
    try { setUser(await api('/me/photo', { method: 'DELETE' })); toast('Photo removed') } catch (e) { toast(e.message) } finally { setBusy('') }
  }
  async function saveAccount(e) {
    e.preventDefault()
    setBusy('save')
    try { setUser(await api('/me/account', { method: 'PUT', body: { name: name.trim(), bio: bio.trim() } })); toast('Saved') } catch (err) { toast(err.message) } finally { setBusy('') }
  }

  return (
    <>
      <div className="set-row">
        <div className="set-photo">
          <Avatar name={me.name} photo={me.photo} size="lg" />
          <div>
            <div className="set-label">Profile photo</div>
            <p className="set-hint">Shown on your questionnaires and comments.</p>
          </div>
        </div>
        <div className="set-actions">
          <input ref={file} type="file" accept="image/png,image/jpeg,image/webp" hidden onChange={pick} />
          {me.photo && <button type="button" className="btn btn-ghost btn-sm" aria-busy={busy === 'remove'} disabled={!!busy} onClick={removePhoto}>Remove</button>}
          <button type="button" className="btn btn-dark btn-sm" aria-busy={busy === 'photo'} disabled={!!busy} onClick={() => file.current.click()}>{me.photo ? 'Change' : 'Upload'}</button>
        </div>
      </div>
      <form className="set-form" onSubmit={saveAccount}>
        <label className="field">
          <span>Display name</span>
          <input className="input" value={name} maxLength={80} required onChange={(e) => setName(e.target.value)} />
        </label>
        <label className="field">
          <span>About you <span className="muted">(optional)</span></span>
          <textarea className="textarea" value={bio} maxLength={160} rows={3} placeholder="For example: 4th-year BSIT, researching study habits" onChange={(e) => setBio(e.target.value)} />
          <span className="set-hint num" style={{ textAlign: 'right' }}>{bio.length}/160</span>
        </label>
        <button className="btn btn-brand btn-sm" style={{ alignSelf: 'flex-end' }} aria-busy={busy === 'save'} disabled={!dirty || !name.trim() || !!busy}>Save changes</button>
      </form>
    </>
  )
}

function LinkRow({ href, icon: Icon, label, hint }) {
  return (
    <a className="set-row set-link" href={href}>
      <span className="set-photo">
        <span className="set-ic"><Icon size={18} aria-hidden="true" /></span>
        <span>
          <span className="set-label">{label}</span>
          {hint && <span className="set-hint" style={{ display: 'block' }}>{hint}</span>}
        </span>
      </span>
      <ChevronRight size={18} aria-hidden="true" className="muted" />
    </a>
  )
}

export function Account() {
  const { me, toast, signOut } = useApp()
  const google = !!localStorage.getItem('session')
  const [busy, setBusy] = useState('')

  async function downloadData() {
    setBusy('download')
    try { await download('/me/data', 'respondee-my-data.json') } catch (e) { toast(e.message) } finally { setBusy('') }
  }
  async function deleteAccount() {
    if (!window.confirm('Delete your account? Your profile, private answers, comments, tokens and closed questionnaires are deleted. Answers you submitted stay in researchers\' results without your name. This can\'t be undone.')) return
    setBusy('delete')
    try {
      await api('/me/delete', { method: 'POST', body: { confirm: true } })
      toast('Your account was deleted')
      signOut()
    } catch (e) { toast(e.message); setBusy('') }
  }
  return (
    <>
      <div className="set-row"><div className="set-label">Email</div><span className="set-value">{me.email}</span></div>
      <div className="set-row"><div className="set-label">University</div><span className="set-value">{me.university?.name || me.community_name}{me.university?.official && ' · Official research platform'}</span></div>
      <div className="set-row"><div className="set-label">Sign-in</div><span className="set-value">{google ? 'Google' : 'Email and password'}</span></div>
      <LinkRow href="#/wallet" icon={Shield} label="Tokens" hint={`${me.balance} tokens in your wallet`} />
      <div className="set-row">
        <div>
          <div className="set-label">Your data</div>
          <p className="set-hint">Download everything Respondee keeps about you, as a JSON file.</p>
        </div>
        <button type="button" className="btn btn-ghost btn-sm" aria-busy={busy === 'download'} disabled={!!busy} onClick={downloadData}>Download</button>
      </div>
      <div className="set-row">
        <div>
          <div className="set-label">Delete account</div>
          <p className="set-hint">Close your open questionnaires first.</p>
        </div>
        <button type="button" className="btn btn-danger btn-sm" aria-busy={busy === 'delete'} disabled={!!busy} onClick={deleteAccount}>Delete</button>
      </div>
    </>
  )
}

export function Help() {
  return (
    <>
      <LinkRow href="#/?tour=1" icon={Compass} label="How to publish a questionnaire" hint="Shows where to start a new questionnaire" />
      <LinkRow href="#/welcome?s=faq" icon={CircleHelp} label="Help center" hint="Answers to common questions" />
      <LinkRow href="#/contact" icon={Mail} label="Contact support" />
      <LinkRow href="#/contact?topic=Report a problem" icon={TriangleAlert} label="Report a problem" />
      <LinkRow href="#/privacy" icon={Shield} label="Privacy Policy" />
      <LinkRow href="#/terms" icon={FileText} label="Terms and Conditions" />
    </>
  )
}

// Settings live in the profile now; old links land there.
export default function Settings() {
  useEffect(() => { go('/profile') }, [])
  return null
}
