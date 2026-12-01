import { Box, ImagePlus, X } from 'lucide-react'
import { useState } from 'react'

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

// Optional: up to 5 photos (shown 3:4, like the respondent's carousel) and one .glb model.
// Empty tiles say what goes there; respondents only see them after they agree to take part.
// value: [{kind: 'photo' | 'model', name, data_url}]. The server checks the same limits again.
export default function StimulusPicker({ value, onChange }) {
  const [error, setError] = useState('')
  const photos = value.filter((s) => s.kind === 'photo')
  const model = value.find((s) => s.kind === 'model')

  async function addPhotos(files) {
    setError('')
    const next = [...value]
    for (const file of Array.from(files)) {
      if (!PHOTO_TYPES.includes(file.type)) return setError(`${file.name}: use a PNG, JPEG or WebP image`)
      if (file.size > PHOTO_MAX) return setError(`${file.name} is over 400 KB`)
      if (next.filter((s) => s.kind === 'photo').length >= MAX_PHOTOS) return setError(`Up to ${MAX_PHOTOS} photos`)
      next.push({ kind: 'photo', name: file.name, data_url: await readAsDataUrl(file) })
    }
    onChange(next)
  }

  async function addModel(file) {
    setError('')
    if (!file) return
    if (!file.name.toLowerCase().endsWith('.glb')) return setError(`${file.name}: the 3D model must be a .glb file`)
    if (file.size > MODEL_MAX) return setError(`${file.name} is over 5 MB`)
    onChange([...value.filter((s) => s.kind !== 'model'), { kind: 'model', name: file.name, data_url: await readAsDataUrl(file) }])
  }

  const remove = (target) => onChange(value.filter((s) => s !== target))

  return (
    <div className="section">
      <h2>Show what they'll rate <span className="hint">(optional)</span></h2>
      <div className="stim-tiles">
        {photos.map((s, i) => (
          <div key={i} className="stim-tile stim-tile--photo">
            <img src={s.data_url} alt={s.name} />
            <button type="button" className="stim-remove" aria-label={`Remove ${s.name}`} onClick={() => remove(s)}><X size={16} /></button>
          </div>
        ))}
        {photos.length < MAX_PHOTOS && (
          <label className="stim-tile stim-tile--add">
            <input type="file" className="sr-only" accept={PHOTO_TYPES.join(',')} multiple onChange={(e) => { addPhotos(e.target.files); e.target.value = '' }} />
            <ImagePlus size={22} aria-hidden="true" />
            <span>Add photo</span>
            <small>{photos.length}/{MAX_PHOTOS} · 400 KB</small>
          </label>
        )}
      </div>
      {model ? (
        <div className="stim-model">
          <Box size={22} aria-hidden="true" />
          <span className="stim-model__name">{model.name}</span>
          <button type="button" className="stim-remove stim-remove--inline" aria-label={`Remove ${model.name}`} onClick={() => remove(model)}><X size={16} /></button>
        </div>
      ) : (
        <label className="stim-model stim-model--add">
          <input type="file" className="sr-only" accept=".glb,model/gltf-binary" onChange={(e) => { addModel(e.target.files[0]); e.target.value = '' }} />
          <Box size={22} aria-hidden="true" />
          <span>Add a 3D model <small>.glb, up to 5 MB</small></span>
        </label>
      )}
      {error && <p className="notice bad" role="alert">{error}</p>}
    </div>
  )
}
