import { ClipboardPaste, FileUp } from 'lucide-react'
import { useRef, useState } from 'react'
import { upload } from '../api'

// Import a questionnaire with AI: upload a PDF or paste the questions. The result is a draft
// the researcher reviews and edits; nothing is published until they choose to.
export default function QuestionImport({ onDraft }) {
  const file = useRef(null)
  const [mode, setMode] = useState('pdf')
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function send(form) {
    setBusy(true)
    setError('')
    try {
      onDraft(await upload('/ai/import-questions', form))
      setText('')
    } catch (e) {
      setError(e.message)
    } finally {
      setBusy(false)
    }
  }

  function pickPdf(e) {
    const f = e.target.files?.[0]
    e.target.value = ''
    if (!f) return
    if (f.size > 5 * 1024 * 1024) return setError('That PDF is over 5 MB')
    const form = new FormData()
    form.append('file', f)
    send(form)
  }

  function sendText() {
    const form = new FormData()
    form.append('text', text)
    send(form)
  }

  return (
    <div className="qimport">
      <div className="qimport__head">
        <b>Already have a questionnaire?</b>
        <span className="hint">AI turns it into questions here. You check and edit them before publishing.</span>
      </div>
      <div className="segmented" role="radiogroup" aria-label="Import from">
        <button type="button" role="radio" aria-checked={mode === 'pdf'} onClick={() => setMode('pdf')}>PDF file</button>
        <button type="button" role="radio" aria-checked={mode === 'text'} onClick={() => setMode('text')}>Paste text</button>
      </div>
      {mode === 'pdf' ? (
        <>
          <input ref={file} type="file" accept="application/pdf" hidden onChange={pickPdf} />
          <button type="button" className="btn btn-ghost" disabled={busy} aria-busy={busy} onClick={() => file.current.click()}>
            <FileUp size={18} aria-hidden="true" /> {busy ? 'Reading your PDF…' : 'Upload a PDF (up to 5 MB)'}
          </button>
        </>
      ) : (
        <>
          <textarea className="textarea" rows={5} maxLength={20000} value={text} placeholder={'1. How many hours do you sleep?\n   a) Under 4  b) 4–6  c) Over 6\n2. I feel rested. (Strongly disagree … Strongly agree)'} onChange={(e) => setText(e.target.value)} aria-label="Questionnaire text" />
          <button type="button" className="btn btn-ghost" disabled={busy || !text.trim()} aria-busy={busy} onClick={sendText}>
            <ClipboardPaste size={18} aria-hidden="true" /> {busy ? 'Reading…' : 'Turn into questions'}
          </button>
        </>
      )}
      {error && <p className="error" role="alert">{error}</p>}
    </div>
  )
}
