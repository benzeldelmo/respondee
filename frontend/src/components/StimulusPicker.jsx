import { useState } from 'react'
import { X } from 'lucide-react'

const PHOTO_TYPES = ['image/png', 'image/jpeg', 'image/webp']
const PHOTO_MAX = 400_000
const MODEL_MAX = 5 * 1024 * 1024
export const MAX_PHOTOS = 5

function readAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const r = new FileReader()
    r.onload = () => resolve(r.result)
    r.onerror = () => reject(new Error(`Couldn't read ${file.name}`))
    r.readAsDataURL(file)
  })
}

// Researcher attaches up to 5 photos and one .glb model so respondents can rate the prototype.
// value: [{kind: 'photo' | 'model', name, data_url}]. The server checks the same limits again.
export default function StimulusPicker({ value, onChange }) {
  const [error, setError] = useState('')
  const photos = value.filter((s) => s.kind === 'photo')
  const model = value.find((s) => s.kind === 'model')

  async function add(files, kind) {
    setError('')
    const list = Array.from(files)
    const next = [...value]
    for (const file of list) {
      if (kind === 'photo') {
        if (!PHOTO_TYPES.includes(file.type)) return setError(`${file.name}: use a PNG, JPEG or WebP image`)
        if (file.size > PHOTO_MAX) return setError(`${file.name} is over 400 KB`)
        if (next.filter((s) => s.kind === 'photo').length >= MAX_PHOTOS) return setError(`Up to ${MAX_PHOTOS} photos`)
        next.push({ kind, name: file.name, data_url: await readAsDataUrl(file) })
      } else {
        if (!file.name.toLowerCase().endsWith('.glb')) return setError(`${file.name}: the 3D model must be a .glb file`)
        if (file.size > MODEL_MAX) return setError(`${file.name} is over 5 MB`)
        const without = next.filter((s) => s.kind !== 'model')
        without.push({ kind, name: file.name, data_url: await readAsDataUrl(file) })
        onChange(without)
        return
      }
    }
    onChange(next)
  }

  const remove = (target) => onChange(value.filter((s) => s !== target))

  return (
    <div className="section">
      <h2>Show respondents</h2>
      <p className="hint">Attach photos or a 3D model of what they will rate. Respondents see it before the questions.</p>
      <div className="field">
        <label htmlFor="stim-photos">Photos <span className="hint">(up to {MAX_PHOTOS}, 400 KB each)</span></label>
        <input id="stim-photos" className="input" type="file" accept={PHOTO_TYPES.join(',')} multiple
          disabled={photos.length >= MAX_PHOTOS} onChange={(e) => { add(e.target.files, 'photo'); e.target.value = '' }} />
      </div>
      {photos.length > 0 && (
        <ul className="stimulus-list" aria-label="Attached photos">
          {photos.map((s, i) => (
            <li key={i} className="stimulus-item">
              <img src={s.data_url} alt={s.name} className="stimulus-thumb" />
              <span className="stimulus-name">{s.name}</span>
              <button type="button" className="btn btn-ghost btn-sm" aria-label={`Remove ${s.name}`} onClick={() => remove(s)}><X size={16} aria-hidden="true" /></button>
            </li>
          ))}
        </ul>
      )}
      <div className="field">
        <label htmlFor="stim-model">3D model <span className="hint">(.glb, 5 MB, one file)</span></label>
        <input id="stim-model" className="input" type="file" accept=".glb,model/gltf-binary"
          disabled={!!model} onChange={(e) => { add(e.target.files, 'model'); e.target.value = '' }} />
      </div>
      {model && (
        <ul className="stimulus-list" aria-label="Attached 3D model">
          <li className="stimulus-item">
            <span className="stimulus-name">{model.name}</span>
            <button type="button" className="btn btn-ghost btn-sm" aria-label={`Remove ${model.name}`} onClick={() => remove(model)}><X size={16} aria-hidden="true" /></button>
          </li>
        </ul>
      )}
      {error && <p className="notice bad" role="alert">{error}</p>}
    </div>
  )
}
