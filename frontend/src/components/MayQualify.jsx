import { ListChecks } from 'lucide-react'
import { useEffect, useState } from 'react'
import { api } from '../api'
import { useApp } from '../app-context'
import { EmploymentForm, PrivateQuestion, Step2Form } from './ProfileForms'

// "N more studies may fit you": asks only the questions those studies need.
export default function MayQualify({ onAnswered }) {
  const { me, setUser, toast } = useApp()
  const [data, setData] = useState(null)
  const [open, setOpen] = useState(false)

  const load = () => api('/me/may-qualify').then(setData).catch(() => setData(null))
  useEffect(() => { load() }, [])

  if (!data || data.count === 0) return null
  const n = data.count
  const q = data.groups.length

  async function answered(u, msg) {
    setUser(u)
    if (msg) toast(msg)
    const next = await api('/me/may-qualify')
    setData(next)
    onAnswered?.()
    if (next.count === 0) setOpen(false)
  }

  const studyFor = (group) => data.studies.find((s) => s.missing.includes(group))

  return (
    <section className="may-qualify" aria-live="polite">
      <div className="may-qualify__head">
        <ListChecks size={18} aria-hidden="true" />
        <div style={{ flex: 1 }}>
          <p className="label">{n === 1 ? '1 more study may fit you' : `${n} more studies may fit you`}</p>
          <p className="hint">{q === 1 ? 'Answer 1 quick question to find out.' : `Answer ${q} quick questions to find out.`}</p>
        </div>
        <button className="btn btn-dark btn-sm" onClick={() => setOpen(!open)} aria-expanded={open}>{open ? 'Close' : 'Answer'}</button>
      </div>
      {open && (
        <div className="may-qualify__body">
          {data.groups.map((g) => (
            <div key={g} className="may-qualify__q">
              {g === 'more' && <Step2Form profile={me.profile} only={['traits', 'languages']} submitLabel="Save · +5 tokens" onSaved={(u) => answered(u, '+5 tokens for your matching details')} />}
              {g === 'employment' && <EmploymentForm profile={me.profile} onSaved={(u) => answered(u)} />}
              {g.startsWith('private:') && <PrivateQuestion field={g.slice(8)} study={studyFor(g)} onSaved={(u) => answered(u)} />}
            </div>
          ))}
        </div>
      )}
    </section>
  )
}
