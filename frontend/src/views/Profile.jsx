import { Lock } from 'lucide-react'
import { useState } from 'react'
import { useApp } from '../app-context'
import { EmploymentForm, Step1Form, Step2Form } from '../components/ProfileForms'
import { SENSITIVE_LABEL, WORK_TRAITS } from '../data/profile'

function Section({ title, summary, children, open: start = false }) {
  const [open, setOpen] = useState(start)
  return (
    <section className="section">
      <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 12 }}>
        <div>
          <h2>{title}</h2>
          {summary && <p className="hint" style={{ marginTop: 2 }}>{summary}</p>}
        </div>
        <button className="btn btn-ghost btn-sm" onClick={() => setOpen(!open)} aria-expanded={open}>{open ? 'Close' : 'Edit'}</button>
      </div>
      {open && children}
    </section>
  )
}

export default function Profile() {
  const { me, setUser, toast, signOut } = useApp()
  const p = me.profile
  const saved = (msg) => (u) => { setUser(u); toast(msg) }
  const works = (p.traits || []).some((t) => WORK_TRAITS.includes(t)) || p.employment

  return (
    <>
      <div className="col-head"><div className="col-title"><h1>Your profile</h1></div></div>
      <div className="page">
        <div>
          <p className="label">{me.name}</p>
          <p className="hint">{me.email} · {me.community_name}</p>
        </div>

        <section>
          <h2>How we match you</h2>
          <p className="hint" style={{ margin: '2px 0 10px' }}>Worked out from your answers. Studies use these to decide who can answer.</p>
          <div className="chips">{me.tags.map((t) => <span key={t} className="chip chip-cat">{t}</span>)}</div>
        </section>

        <Section title="About you" summary={`${p.age} · ${p.city}, ${p.province} · ${p.program}`}>
          <Step1Form profile={p} submitLabel="Save" onSaved={saved('Profile saved')} />
        </Section>

        <Section title="Matching details" summary={p.more_done ? `${(p.traits || []).length} traits · ${(p.interests || []).length} interests` : 'Not added yet: +5 tokens when you do'}>
          <Step2Form profile={p} submitLabel={p.more_done ? 'Save' : 'Save · +5 tokens'} onSaved={saved(p.more_done ? 'Saved' : '+5 tokens for your matching details')} />
        </Section>

        {works && (
          <Section title="Work" summary={p.employment ? `${p.employment.type} · ${p.employment.industry}` : 'Some studies look for working students'}>
            <EmploymentForm profile={p} onSaved={saved('Saved')} />
          </Section>
        )}

        <section className="section">
          <h2><Lock size={16} style={{ display: 'inline', verticalAlign: -2 }} aria-hidden="true" /> Private answers</h2>
          <p className="hint">Asked only when a study needs them. Your private answers are never shown to researchers.</p>
          {me.private_fields.length
            ? <div className="chips">{me.private_fields.map((f) => <span key={f} className="chip chip-sample">{SENSITIVE_LABEL[f]}</span>)}</div>
            : <p className="muted">None yet.</p>}
        </section>

        <button className="btn btn-ghost" style={{ alignSelf: 'flex-start' }} onClick={signOut}>Sign out</button>
      </div>
    </>
  )
}
