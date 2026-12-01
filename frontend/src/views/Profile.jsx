import { Landmark, Lock, LogOut } from 'lucide-react'
import { useState } from 'react'
import { useApp } from '../app-context'
import { EmploymentForm, Step1Form, Step2Form } from '../components/ProfileForms'
import Avatar from '../components/Avatar'
import { SENSITIVE_LABEL, WORK_TRAITS, YEARS } from '../data/profile'
import { Account, General, Help, Personalization } from './Settings'

const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`
const YEAR_LABEL = Object.fromEntries(YEARS.map(([v, l]) => [v, v === 6 ? 'Graduate' : `${l} year`]))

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
      <div className="col-head"><div className="col-title"><h1>Profile</h1></div></div>
      <div className="page prof">
        <header className="prof-head">
          <Avatar name={me.name} photo={me.photo} size="xl" />
          <div className="prof-head__text">
            <h2 className="prof-name">{me.name}</h2>
            {me.bio && <p className="prof-bio">{me.bio}</p>}
            <p className="prof-meta">{me.university?.logo ? <img className="prof-meta__logo" src={me.university.logo} alt="" width="18" height="18" /> : <Landmark size={15} aria-hidden="true" />} {me.university?.short || me.community_name} · {p.campus} campus</p>
            <p className="prof-meta">{p.program} · {YEAR_LABEL[p.year_level]}</p>
          </div>
        </header>

        <section className="prof-section">
          <h2>Background</h2>
          <div className="prof-card">
            <Section title="About you" summary={`${p.age} years old · ${p.college}`}>
              <Step1Form profile={p} submitLabel="Save" onSaved={saved('Profile saved')} />
            </Section>
            <Section title="Matching details" summary={p.more_done ? [p.city, plural((p.traits || []).length, 'trait'), plural((p.interests || []).length, 'interest')].filter(Boolean).join(' · ') : 'Not added yet'}>
              <Step2Form profile={p} submitLabel="Save" onSaved={saved('Saved')} />
            </Section>
            {works && (
              <Section title="Work" summary={p.employment ? `${p.employment.type} · ${p.employment.industry}` : 'Some questionnaires look for working students'}>
                <EmploymentForm profile={p} onSaved={saved('Saved')} />
              </Section>
            )}
            <div className="section">
              <h3 className="prof-h3"><Lock size={15} style={{ display: 'inline', verticalAlign: -2 }} aria-hidden="true" /> Private answers</h3>
              <p className="hint">Asked only when a questionnaire needs them. Researchers never see them.</p>
              {me.private_fields.length
                ? <div className="chips" style={{ marginTop: 8 }}>{me.private_fields.map((f) => <span key={f} className="chip chip-sample">{SENSITIVE_LABEL[f]}</span>)}</div>
                : <p className="muted" style={{ marginTop: 4 }}>None yet.</p>}
            </div>
          </div>
        </section>

        <section className="prof-section"><h2>Personalization</h2><div className="prof-card prof-card--pad"><Personalization /></div></section>
        <section className="prof-section"><h2>Appearance</h2><div className="prof-card prof-card--pad"><General /></div></section>
        <section className="prof-section"><h2>Account</h2><div className="prof-card prof-card--pad"><Account /></div></section>
        <section className="prof-section"><h2>Help</h2><div className="prof-card prof-card--pad"><Help /></div></section>

        {me.is_admin && <a className="btn btn-dark btn-block" href="#/admin">Open the admin side</a>}
        <button className="btn btn-danger btn-block" onClick={signOut}><LogOut size={18} aria-hidden="true" /> Log out</button>
      </div>
    </>
  )
}
