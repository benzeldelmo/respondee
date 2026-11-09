import { Copy, Download, Share } from 'lucide-react'
import QRCode from 'qrcode'
import { useEffect, useState } from 'react'
import { useApp } from '../app-context'
import { inviteLink } from '../router'

// Inline share panel: the invite link, a scannable QR code, and a PNG download.
export default function SharePanel({ study }) {
  const { toast } = useApp()
  const link = inviteLink(study.invite_token)
  const [qr, setQr] = useState('')
  const touch = typeof matchMedia !== 'undefined' && matchMedia('(pointer: coarse)').matches && !!navigator.share

  useEffect(() => {
    QRCode.toDataURL(link, { width: 480, margin: 2, errorCorrectionLevel: 'M', color: { dark: '#0f0d14', light: '#ffffff' } })
      .then(setQr)
      .catch(() => setQr(''))
  }, [link])

  async function copy() {
    try {
      await navigator.clipboard.writeText(link)
      toast('Link copied')
    } catch {
      toast('Copy failed. Select the link and copy it.')
    }
  }

  return (
    <div className="share-panel" onClick={(e) => e.stopPropagation()}>
      <div className="share-qr">
        {qr ? <img src={qr} width={160} height={160} alt="QR code for this study's invite link" /> : <div className="skeleton" style={{ width: 160, height: 160 }} />}
      </div>
      <div className="share-side">
        <p className="label">Invite people to this study</p>
        <p className="hint">Anyone can open the link or scan the code. Only students at your university can answer.</p>
        <label className="sr-only" htmlFor={`link-${study.id}`}>Invite link</label>
        <input id={`link-${study.id}`} className="input share-link" readOnly value={link} onFocus={(e) => e.target.select()} />
        <div className="chips">
          <button className="btn btn-dark btn-sm" onClick={copy}><Copy size={16} aria-hidden="true" /> Copy link</button>
          <a className="btn btn-ghost btn-sm" href={qr || undefined} download="respondee-invite.png" aria-disabled={!qr}>
            <Download size={16} aria-hidden="true" /> Download QR
          </a>
          {touch && (
            <button className="btn btn-ghost btn-sm" onClick={() => navigator.share({ title: study.title, url: link }).catch(() => {})}>
              <Share size={16} aria-hidden="true" /> Share…
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
