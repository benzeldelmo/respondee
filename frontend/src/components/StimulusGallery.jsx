import { useEffect, useState } from 'react'

// Photos as thumbnails with a lightbox; the 3D model in an orbit viewer, loaded only when shown.
export default function StimulusGallery({ items }) {
  const [open, setOpen] = useState(null)
  const [ready, setReady] = useState(false)
  const photos = (items || []).filter((s) => s.kind === 'photo')
  const model = (items || []).find((s) => s.kind === 'model')

  useEffect(() => {
    if (!model) return
    import('@google/model-viewer').then(() => setReady(true))
  }, [model])

  useEffect(() => {
    if (!open) return
    const onKey = (e) => { if (e.key === 'Escape') setOpen(null) }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])

  if (!photos.length && !model) return null

  return (
    <section className="section stimulus-gallery" aria-label="What you are rating">
      <h2>What you are rating</h2>
      {photos.length > 0 && (
        <div className="stimulus-grid">
          {photos.map((s, i) => (
            <button type="button" key={i} className="stimulus-open" onClick={() => setOpen(s)} aria-label={`Open ${s.name}`}>
              <img src={s.data_url} alt={s.name} className="stimulus-thumb" />
            </button>
          ))}
        </div>
      )}
      {model && (
        <div className="stimulus-viewer">
          {ready
            ? <model-viewer src={model.data_url} alt={model.name} camera-controls="" style={{ width: '100%', height: 360 }} />
            : <p className="hint">Loading 3D model…</p>}
          <p className="hint">{model.name} · drag to rotate</p>
        </div>
      )}
      {open && (
        <div className="stimulus-lightbox" role="dialog" aria-modal="true" aria-label={open.name} onClick={() => setOpen(null)}>
          <img src={open.data_url} alt={open.name} />
        </div>
      )}
    </section>
  )
}
