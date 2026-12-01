import { ChevronLeft, ChevronRight, X } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'

// Photos swipe like a post carousel (3:4, dots, a counter); tap one for the full view, which swipes too.
// The 3D model sits under them in an orbit viewer, loaded only when a study has one.

function Track({ photos, index, onIndex, fit, onOpen, label }) {
  const track = useRef(null)
  const go = useCallback((i) => {
    const el = track.current
    if (!el) return
    const n = Math.max(0, Math.min(photos.length - 1, i))
    el.scrollTo({ left: n * el.clientWidth, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
  }, [photos.length])

  // land on the requested slide when opened at one
  useEffect(() => {
    const el = track.current
    if (el && Math.round(el.scrollLeft / el.clientWidth) !== index) el.scrollTo({ left: index * el.clientWidth })
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const onScroll = () => {
    const el = track.current
    if (el) onIndex(Math.round(el.scrollLeft / el.clientWidth))
  }

  return (
    <div className={`carousel carousel--${fit}`} role="region" aria-roledescription="carousel" aria-label={label}
      onKeyDown={(e) => { if (e.key === 'ArrowRight') go(index + 1); if (e.key === 'ArrowLeft') go(index - 1) }}>
      <div className="carousel-track" ref={track} onScroll={onScroll} tabIndex={0}>
        {photos.map((s, i) => (
          <div key={s.id || i} className="carousel-slide" role="group" aria-roledescription="slide" aria-label={`${i + 1} of ${photos.length}`}>
            {onOpen
              ? <button type="button" className="carousel-open" onClick={() => onOpen(i)} aria-label={`View ${s.name} full size`}><img src={s.data_url} alt={s.name} draggable="false" /></button>
              : <img src={s.data_url} alt={s.name} draggable="false" />}
          </div>
        ))}
      </div>
      {photos.length > 1 && (
        <>
          <span className="carousel-count num" aria-hidden="true">{index + 1}/{photos.length}</span>
          {index > 0 && <button type="button" className="carousel-arrow carousel-arrow--prev" onClick={() => go(index - 1)} aria-label="Previous photo"><ChevronLeft size={20} /></button>}
          {index < photos.length - 1 && <button type="button" className="carousel-arrow carousel-arrow--next" onClick={() => go(index + 1)} aria-label="Next photo"><ChevronRight size={20} /></button>}
        </>
      )}
    </div>
  )
}

function Dots({ count, index }) {
  if (count < 2) return null
  return (
    <div className="carousel-dots" aria-hidden="true">
      {Array.from({ length: count }, (_, i) => <i key={i} data-on={i === index || undefined} />)}
    </div>
  )
}

export default function StimulusGallery({ items }) {
  const [index, setIndex] = useState(0)
  const [full, setFull] = useState(null) // index shown in the full view, or null
  const [ready, setReady] = useState(false)
  const photos = (items || []).filter((s) => s.kind === 'photo')
  const model = (items || []).find((s) => s.kind === 'model')

  useEffect(() => {
    if (!model) return
    import('@google/model-viewer').then(() => setReady(true))
  }, [model])

  useEffect(() => {
    if (full === null) return
    const onKey = (e) => { if (e.key === 'Escape') setFull(null) }
    addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => { removeEventListener('keydown', onKey); document.body.style.overflow = '' }
  }, [full])

  if (!photos.length && !model) return null

  return (
    <section className="section stimulus-gallery" aria-label="What you are rating">
      <h2>What you are rating</h2>
      {photos.length > 0 && (
        <div className="carousel-wrap">
          <Track photos={photos} index={index} onIndex={setIndex} fit="cover" onOpen={setFull} label="Photos" />
          <Dots count={photos.length} index={index} />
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
      {full !== null && (
        <div className="photo-full" role="dialog" aria-modal="true" aria-label="Photos, full view">
          <button type="button" className="photo-full__close" onClick={() => setFull(null)} aria-label="Close"><X size={22} /></button>
          <Track photos={photos} index={full} onIndex={setFull} fit="contain" label="Photos, full view" />
          <Dots count={photos.length} index={full} />
        </div>
      )}
    </section>
  )
}
