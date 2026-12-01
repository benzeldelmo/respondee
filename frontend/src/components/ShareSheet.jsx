import { Copy, Download, Share, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useApp } from '../app-context'
import { inviteLink } from '../router'
import { drawSharePoster } from './sharePoster'

// Share pop-up: branded 3:4 QR poster, native share, copy link, download.
export default function ShareSheet({ study, onClose }) {
  const { toast } = useApp()
  const link = inviteLink(study.invite_token)
  const [poster, setPoster] = useState('')
  const closeBtn = useRef(null)
  const canShare = typeof navigator !== 'undefined' && !!navigator.share

  useEffect(() => {
    drawSharePoster({ link, title: study.title, reward: study.reward }).then(setPoster).catch(() => setPoster(''))
  }, [link, study.title, study.reward])

  useEffect(() => {
    closeBtn.current?.focus()
    const esc = (e) => e.key === 'Escape' && onClose()
    addEventListener('keydown', esc)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { removeEventListener('keydown', esc); document.body.style.overflow = prev }
  }, [onClose])

  async function copy() {
    try {
      await navigator.clipboard.writeText(link)
      toast('Link copied')
    } catch {
      toast('Copy failed. Select the link and copy it.')
    }
  }

  async function share() {
    try {
      const blob = poster ? await (await fetch(poster)).blob() : null
      const file = blob ? new File([blob], 'respondee-invite.png', { type: 'image/png' }) : null
      const data = { title: study.title, text: `Answer "${study.title}" on Respondee`, url: link }
      if (file && navigator.canShare?.({ files: [file] })) await navigator.share({ ...data, files: [file] })
      else await navigator.share(data)
    } catch { /* share sheet dismissed */ }
  }

  return (
    <div className="sheet-backdrop" onClick={(e) => { e.stopPropagation(); if (e.target === e.currentTarget) onClose() }}>
      <div className="sheet" role="dialog" aria-modal="true" aria-labelledby="share-title" onClick={(e) => e.stopPropagation()}>
        <div className="sheet-head">
          <h2 id="share-title">Share this questionnaire</h2>
          <button ref={closeBtn} className="icon-btn" onClick={onClose} aria-label="Close"><X size={20} aria-hidden="true" /></button>
        </div>
        <div className="poster">
          {poster
            ? <img src={poster} alt={`Invite poster with a QR code for "${study.title}"`} />
            : <div className="skeleton" style={{ width: '100%', height: '100%' }} />}
        </div>
        <p className="hint" style={{ textAlign: 'center' }}>Anyone can scan or open the link. Only students at your university can answer.</p>
        <div className="sheet-actions">
          {canShare && <button className="btn btn-brand" onClick={share}><Share size={18} aria-hidden="true" /> Share…</button>}
          <button className={`btn ${canShare ? 'btn-ghost' : 'btn-brand'}`} onClick={copy}><Copy size={18} aria-hidden="true" /> Copy link</button>
          <a className="btn btn-ghost" href={poster || undefined} download="respondee-invite.png" aria-disabled={!poster}><Download size={18} aria-hidden="true" /> Download</a>
        </div>
      </div>
    </div>
  )
}
