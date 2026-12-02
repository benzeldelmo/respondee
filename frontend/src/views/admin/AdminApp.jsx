import { Building2, ClipboardList, Flag, Inbox, LayoutDashboard, LogOut, Megaphone, ScrollText, Search, ShieldCheck, Users } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { api, timeAgo } from '../../api'
import { useApp } from '../../app-context'
import Avatar from '../../components/Avatar'

// The admin side: one layout, a section list, and screens that each load their own data.
// Every action that changes something asks for a reason, which goes into the audit log.

const SECTIONS = [
  ['overview', 'Overview', LayoutDashboard],
  ['requests', 'University requests', Building2],
  ['universities', 'Universities', ShieldCheck],
  ['users', 'Users', Users],
  ['studies', 'Questionnaires', ClipboardList],
  ['reports', 'Reports', Flag],
  ['messages', 'Messages', Inbox],
  ['ads', 'Ads', Megaphone],
  ['audit', 'Audit log', ScrollText],
]

const fmt = (t) => new Date(t * 1000).toLocaleString('en-PH', { dateStyle: 'medium', timeStyle: 'short' })

function useLoad(path) {
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const load = useCallback(() => api(path).then((d) => { setData(d); setError('') }).catch((e) => setError(e.message)), [path])
  useEffect(() => { load() }, [load])
  return { data, error, reload: load }
}

function Loading({ error }) {
  return error ? <p className="notice bad">{error}</p> : <div className="skeleton" style={{ height: 220 }} />
}

// A dialog that asks for a reason before an admin action runs.
function ReasonDialog({ dialog, onClose }) {
  const { toast } = useApp()
  const [reason, setReason] = useState('')
  const [extra, setExtra] = useState(dialog.fields ? Object.fromEntries(dialog.fields.map((f) => [f.name, f.initial ?? ''])) : {})
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const needsReason = dialog.reason !== false
  const ready = (!needsReason || reason.trim()) && (dialog.fields || []).every((f) => f.optional || String(extra[f.name]).trim())

  async function run(e) {
    e.preventDefault()
    setBusy(true)
    setError('')
    try {
      await dialog.run({ ...(needsReason ? { reason: reason.trim() } : {}), ...extra })
      toast(dialog.done || 'Done')
      onClose(true)
    } catch (err) {
      setError(err.message)
      setBusy(false)
    }
  }

  return (
    <div className="adm-backdrop" onClick={(e) => e.target === e.currentTarget && onClose(false)}>
      <form className="adm-dialog" role="dialog" aria-modal="true" aria-labelledby="adm-dialog-title" onSubmit={run}>
        <h2 id="adm-dialog-title">{dialog.title}</h2>
        {dialog.body && <p className="muted">{dialog.body}</p>}
        {(dialog.fields || []).map((f) => (
          <label key={f.name} className="field">
            <span className="label">{f.label}</span>
            {f.type === 'select' ? (
              <select className="select" value={extra[f.name]} onChange={(e) => setExtra((x) => ({ ...x, [f.name]: e.target.value }))}>
                {f.options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
              </select>
            ) : (
              <input className="input" type={f.type || 'text'} value={extra[f.name]} onChange={(e) => setExtra((x) => ({ ...x, [f.name]: f.type === 'number' ? e.target.value : e.target.value }))} />
            )}
          </label>
        ))}
        {needsReason && (
          <label className="field">
            <span className="label">Reason <span className="muted">(saved in the audit log)</span></span>
            <textarea className="textarea" rows={3} value={reason} maxLength={500} autoFocus onChange={(e) => setReason(e.target.value)} />
          </label>
        )}
        {error && <p className="error" role="alert">{error}</p>}
        <div className="adm-dialog__actions">
          <button type="button" className="btn btn-ghost" onClick={() => onClose(false)}>Cancel</button>
          <button className={`btn ${dialog.danger ? 'btn-danger-solid' : 'btn-dark'}`} disabled={!ready || busy} aria-busy={busy}>{dialog.confirm || 'Confirm'}</button>
        </div>
      </form>
    </div>
  )
}

function Stat({ label, value, href, tone }) {
  const inner = <><span className={`adm-stat__value num ${tone || ''}`}>{value}</span><span className="adm-stat__label">{label}</span></>
  return href ? <a className="adm-stat" href={href}>{inner}</a> : <div className="adm-stat">{inner}</div>
}

const ACTION_LABEL = {
  approve_university: 'Approved university', reject_university: 'Rejected university request', suspend_user: 'Suspended user',
  restore_user: 'Restored user', adjust_tokens: 'Adjusted tokens', hide_study: 'Hid questionnaire', unhide_study: 'Unhid questionnaire',
  close_study: 'Closed questionnaire', report_dismiss: 'Dismissed report', report_hide_study: 'Hid reported questionnaire',
  report_delete_comment: 'Deleted reported comment', resolve_message: 'Resolved message', create_ad: 'Created ad', update_ad: 'Updated ad',
}

function AuditRows({ rows }) {
  if (!rows.length) return <p className="empty">No admin actions yet.</p>
  return (
    <ul className="adm-list">
      {rows.map((e, i) => (
        <li key={i} className="adm-row">
          <div className="adm-row__main">
            <b>{ACTION_LABEL[e.action] || e.action}</b>
            <span className="muted">{e.target}{e.reason ? ` · ${e.reason}` : ''}</span>
          </div>
          <span className="muted adm-row__meta">{e.admin_name} · {timeAgo(e.at)}</span>
        </li>
      ))}
    </ul>
  )
}

function Overview() {
  const { data, error } = useLoad('/admin/overview')
  if (!data) return <Loading error={error} />
  const c = data.counts
  return (
    <>
      <div className="adm-stats">
        <Stat label="Pending university requests" value={c.pending_requests} href="#/admin/requests" tone={c.pending_requests ? 'warn' : ''} />
        <Stat label="Open reports" value={c.open_reports} href="#/admin/reports" tone={c.open_reports ? 'warn' : ''} />
        <Stat label="Unread messages" value={c.unread_messages} href="#/admin/messages" tone={c.unread_messages ? 'warn' : ''} />
        <Stat label="Users" value={c.users} href="#/admin/users" />
        <Stat label="Suspended" value={c.suspended} href="#/admin/users" />
        <Stat label="Open questionnaires" value={c.studies_open} href="#/admin/studies" />
        <Stat label="Closed questionnaires" value={c.studies_closed} href="#/admin/studies" />
        <Stat label="Hidden questionnaires" value={c.studies_hidden} href="#/admin/studies" />
        <Stat label="Responses" value={c.responses} />
        <Stat label="Flagged, waiting on researchers" value={c.flagged_waiting} />
        <Stat label="Tokens in wallets" value={c.tokens_in_wallets} />
        <Stat label="Ad tokens earned today" value={c.ad_tokens_today} href="#/admin/ads" />
      </div>
      <h2 className="adm-h2">Recent admin actions</h2>
      <AuditRows rows={data.recent_actions} />
    </>
  )
}

function Requests({ ask }) {
  const { data, error, reload } = useLoad('/admin/university-requests')
  if (!data) return <Loading error={error} />
  if (!data.length) return <p className="empty">No university requests yet.</p>
  return (
    <ul className="adm-list">
      {data.map((r) => (
        <li key={r.id} className="adm-row">
          <div className="adm-row__main">
            <b>{r.university_name}</b>
            <span className="muted">{r.domain} · from {r.email} · {timeAgo(r.created_at)}</span>
            {r.note && <span>{r.note}</span>}
            {r.reason && <span className="muted">Reason: {r.reason}</span>}
          </div>
          {r.status === 'pending' ? (
            <div className="adm-row__actions">
              <button className="btn btn-ghost btn-sm" onClick={() => ask({
                title: `Reject ${r.university_name}?`, body: `${r.domain} students still won't be able to sign up.`, confirm: 'Reject', danger: true,
                done: 'Request rejected', run: (b) => api(`/admin/university-requests/${r.id}/reject`, { method: 'POST', body: b }),
              }, reload)}>Reject</button>
              <button className="btn btn-dark btn-sm" onClick={() => ask({
                title: `Approve ${r.domain}?`, body: 'Students with this email domain can sign up right away, as their own community.', confirm: 'Approve', reason: false,
                fields: [
                  { name: 'name', label: 'Full name', initial: r.university_name },
                  { name: 'short', label: 'Short name', initial: '' },
                  { name: 'public', label: 'Type', type: 'select', initial: 'false', options: [['false', 'Private university'], ['true', 'Public university']] },
                ],
                done: 'University approved',
                run: (b) => api(`/admin/university-requests/${r.id}/approve`, { method: 'POST', body: { name: b.name, short: b.short, public: b.public === 'true' } }),
              }, reload)}>Approve</button>
            </div>
          ) : <span className={`chip ${r.status === 'approved' ? 'chip-ok' : 'chip-sample'}`}>{r.status === 'approved' ? 'Approved' : 'Rejected'}</span>}
        </li>
      ))}
    </ul>
  )
}

const TIERS = ['pilot', 'campus', 'university', 'system']

function LicenseForm({ u, onSaved }) {
  const { toast } = useApp()
  const [tier, setTier] = useState(u.license?.tier || 'pilot')
  const [until, setUntil] = useState(u.license?.until || '')
  const [busy, setBusy] = useState(false)
  async function run(method, body) {
    setBusy(true)
    try { await api(`/admin/universities/${u.domain}/license`, { method, body }); toast(method === 'PUT' ? 'License saved' : 'License removed'); onSaved() }
    catch (e) { toast(e.message) } finally { setBusy(false) }
  }
  return (
    <span className="set-actions">
      <select className="input" aria-label={`License tier for ${u.short}`} value={tier} onChange={(e) => setTier(e.target.value)}>
        {TIERS.map((t) => <option key={t} value={t}>{t}</option>)}
      </select>
      <input className="input" type="date" aria-label={`License valid until, ${u.short}`} value={until} onChange={(e) => setUntil(e.target.value)} />
      <button type="button" className="btn btn-dark btn-sm" disabled={busy || !until} onClick={() => run('PUT', { tier, until })}>Save</button>
      {u.license && <button type="button" className="btn btn-ghost btn-sm" disabled={busy} onClick={() => run('DELETE')}>Remove</button>}
    </span>
  )
}

function Universities() {
  const { data, error, reload } = useLoad('/admin/universities')
  if (!data) return <Loading error={error} />
  return (
    <ul className="adm-list">
      {data.map((u) => (
        <li key={u.domain} className="adm-row">
          <div className="adm-row__main">
            <b>{u.name}</b>
            <span className="muted">{u.domain} · {u.public ? 'Public' : u.public === false ? 'Private' : 'Type not set'} · {u.campuses ? `${u.campuses} campuses in the catalog` : 'No campus catalog: students type their campus and program'}</span>
          </div>
          <span className="adm-row__meta"><b className="num">{u.students}</b> <span className="muted">students</span>{u.approved_by_admin && <span className="chip chip-cat" style={{ marginLeft: 8 }}>Added by admin</span>}
            <span className={`chip ${u.license?.active ? 'chip-cat' : 'chip-sample'}`} style={{ marginLeft: 8 }}>{u.license ? `${u.license.tier} until ${u.license.until}${u.license.active ? '' : ' (expired)'}` : 'No license'}</span></span>
          <LicenseForm u={u} onSaved={reload} />
        </li>
      ))}
    </ul>
  )
}

function UserDetail({ id, ask, onChange }) {
  const { data, error, reload } = useLoad(`/admin/users/${id}`)
  if (!data) return <Loading error={error} />
  const u = data.user
  const done = () => { reload(); onChange() }
  return (
    <div className="adm-detail">
      <div className="adm-detail__head">
        <Avatar name={u.name} photo={u.photo} size="lg" />
        <div>
          <b>{u.name}</b> {u.suspended && <span className="chip chip-flag">Suspended</span>} {u.is_admin && <span className="chip chip-cat">Admin</span>}
          <p className="muted">{u.email} · {u.university?.short || u.community_name}</p>
          <p className="muted"><b className="num">{u.balance}</b> tokens · {data.studies.length} {data.studies.length === 1 ? 'study' : 'studies'} · {data.responses} {data.responses === 1 ? 'response' : 'responses'}</p>
        </div>
      </div>
      {!u.is_admin && (
        <div className="adm-row__actions">
          <button className="btn btn-ghost btn-sm" onClick={() => ask({
            title: `Adjust ${u.name}'s tokens`, body: `Balance now: ${u.balance}. Use a negative number to remove tokens.`, confirm: 'Adjust',
            fields: [{ name: 'amount', label: 'Tokens to add or remove', type: 'number', initial: '' }], done: 'Tokens adjusted',
            run: (b) => api(`/admin/users/${u.id}/tokens`, { method: 'POST', body: { amount: Number(b.amount), reason: b.reason } }),
          }, done)}>Adjust tokens</button>
          {u.suspended
            ? <button className="btn btn-dark btn-sm" onClick={() => ask({ title: `Restore ${u.name}?`, body: 'They can sign in and use Respondee again.', confirm: 'Restore', done: 'Account restored', run: (b) => api(`/admin/users/${u.id}/restore`, { method: 'POST', body: b }) }, done)}>Restore</button>
            : <button className="btn btn-danger btn-sm" onClick={() => ask({ title: `Suspend ${u.name}?`, body: "They're signed out now and can't sign back in until restored.", confirm: 'Suspend', danger: true, done: 'Account suspended', run: (b) => api(`/admin/users/${u.id}/suspend`, { method: 'POST', body: b }) }, done)}>Suspend</button>}
        </div>
      )}
      {data.studies.length > 0 && (
        <>
          <h3 className="adm-h3">Questionnaires</h3>
          <ul className="adm-mini">{data.studies.map((s) => <li key={s.id}>{s.title} <span className="muted">· {s.status}{s.hidden ? ' · hidden' : ''}</span></li>)}</ul>
        </>
      )}
      <h3 className="adm-h3">Recent tokens</h3>
      {data.transactions.length ? (
        <ul className="adm-mini">{data.transactions.slice(0, 10).map((t, i) => <li key={i}><span className={`num ${t.amount > 0 ? 'plus' : 'minus'}`}>{t.amount > 0 ? '+' : '−'}{Math.abs(t.amount)}</span> {t.note}</li>)}</ul>
      ) : <p className="muted">No token activity.</p>}
      <p className="hint">Sensitive answers are never shown here.</p>
    </div>
  )
}

function UsersSection({ ask }) {
  const [q, setQ] = useState('')
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(null)
  useEffect(() => { const t = setTimeout(() => setQuery(q), 250); return () => clearTimeout(t) }, [q])
  const { data, error, reload } = useLoad(`/admin/users?q=${encodeURIComponent(query)}`)
  return (
    <>
      <label className="adm-search">
        <Search size={18} aria-hidden="true" />
        <input className="input" placeholder="Search by name or email" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search users" />
      </label>
      {!data ? <Loading error={error} /> : !data.length ? <p className="empty">No users match.</p> : (
        <ul className="adm-list">
          {data.map((u) => (
            <li key={u.id} className={`adm-row adm-row--stack ${open === u.id ? 'is-open' : ''}`}>
              <button className="adm-row__btn" aria-expanded={open === u.id} onClick={() => setOpen(open === u.id ? null : u.id)}>
                <Avatar name={u.name} photo={u.photo} size="sm" />
                <span className="adm-row__main">
                  <b>{u.name} {u.suspended && <span className="chip chip-flag">Suspended</span>} {u.is_admin && <span className="chip chip-cat">Admin</span>}</b>
                  <span className="muted">{u.email}</span>
                </span>
                <span className="adm-row__meta num">{u.balance} tokens</span>
              </button>
              {open === u.id && <UserDetail id={u.id} ask={ask} onChange={reload} />}
            </li>
          ))}
        </ul>
      )}
    </>
  )
}

function Studies({ ask }) {
  const [status, setStatus] = useState('')
  const { data, error, reload } = useLoad(`/admin/studies${status ? `?status=${status}` : ''}`)
  return (
    <>
      <div className="segmented" role="radiogroup" aria-label="Filter questionnaires" style={{ marginBottom: 14 }}>
        {[['', 'All'], ['open', 'Open'], ['closed', 'Closed'], ['hidden', 'Hidden']].map(([v, l]) => (
          <button key={v} role="radio" aria-checked={status === v} onClick={() => setStatus(v)}>{l}</button>
        ))}
      </div>
      {!data ? <Loading error={error} /> : !data.length ? <p className="empty">No questionnaires here.</p> : (
        <ul className="adm-list">
          {data.map((s) => (
            <li key={s.id} className="adm-row">
              <div className="adm-row__main">
                <b>{s.title} {s.hidden && <span className="chip chip-flag">Hidden</span>} {s.status === 'closed' && <span className="chip chip-sample">Closed</span>}</b>
                <span className="muted">{s.owner} · {s.community} · {s.responses}/{s.required} responses · {timeAgo(s.created_at)}</span>
              </div>
              <div className="adm-row__actions">
                {s.hidden
                  ? <button className="btn btn-ghost btn-sm" onClick={() => ask({ title: 'Show this questionnaire again?', confirm: 'Unhide', done: 'Questionnaire visible again', run: (b) => api(`/admin/studies/${s.id}/unhide`, { method: 'POST', body: b }) }, reload)}>Unhide</button>
                  : <button className="btn btn-ghost btn-sm" onClick={() => ask({ title: 'Hide this questionnaire from feeds?', body: 'Students stop seeing it; the researcher still does.', confirm: 'Hide', danger: true, done: 'Questionnaire hidden', run: (b) => api(`/admin/studies/${s.id}/hide`, { method: 'POST', body: b }) }, reload)}>Hide</button>}
                {s.status === 'open' && <button className="btn btn-danger btn-sm" onClick={() => ask({ title: 'Close this questionnaire?', body: 'No more answers. Unused tokens go back to the researcher.', confirm: 'Close questionnaire', danger: true, done: 'Questionnaire closed', run: (b) => api(`/admin/studies/${s.id}/close`, { method: 'POST', body: b }) }, reload)}>Close</button>}
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  )
}

const REASON_LABEL = { spam: 'Spam', inappropriate: 'Inappropriate', misleading: 'Misleading', other: 'Other' }

function Reports({ ask }) {
  const { data, error, reload } = useLoad('/admin/reports')
  if (!data) return <Loading error={error} />
  if (!data.length) return <p className="empty">No reports. Students can report a questionnaire or a comment.</p>
  return (
    <ul className="adm-list">
      {data.map((r) => (
        <li key={r.id} className="adm-row">
          <div className="adm-row__main">
            <b><span className="chip chip-flag">{REASON_LABEL[r.reason]}</span> {r.kind === 'study' ? 'Questionnaire' : 'Comment'}: {r.target_title}</b>
            <span className="muted">Reported by {r.reporter_name} · {timeAgo(r.created_at)}</span>
            {r.note && <span>“{r.note}”</span>}
          </div>
          {r.status === 'open' ? (
            <div className="adm-row__actions">
              <button className="btn btn-ghost btn-sm" onClick={() => ask({ title: 'Dismiss this report?', confirm: 'Dismiss', done: 'Report dismissed', run: (b) => api(`/admin/reports/${r.id}/resolve`, { method: 'POST', body: { ...b, action: 'dismiss' } }) }, reload)}>Dismiss</button>
              {r.kind === 'study'
                ? <button className="btn btn-danger btn-sm" onClick={() => ask({ title: 'Hide the reported questionnaire?', confirm: 'Hide questionnaire', danger: true, done: 'Questionnaire hidden', run: (b) => api(`/admin/reports/${r.id}/resolve`, { method: 'POST', body: { ...b, action: 'hide_study' } }) }, reload)}>Hide questionnaire</button>
                : <button className="btn btn-danger btn-sm" onClick={() => ask({ title: 'Delete the reported comment?', confirm: 'Delete comment', danger: true, done: 'Comment deleted', run: (b) => api(`/admin/reports/${r.id}/resolve`, { method: 'POST', body: { ...b, action: 'delete_comment' } }) }, reload)}>Delete comment</button>}
            </div>
          ) : <span className="chip chip-sample">{r.status === 'actioned' ? 'Action taken' : 'Dismissed'}</span>}
        </li>
      ))}
    </ul>
  )
}

function Messages({ ask }) {
  const { data, error, reload } = useLoad('/admin/messages')
  if (!data) return <Loading error={error} />
  if (!data.length) return <p className="empty">No messages yet.</p>
  return (
    <ul className="adm-list">
      {data.map((m) => (
        <li key={m.id} className={`adm-row ${m.resolved ? 'is-done' : ''}`}>
          <div className="adm-row__main">
            <b>{m.topic} · {m.name}</b>
            <span className="muted"><a href={`mailto:${m.email}`}>{m.email}</a> · {fmt(m.created_at)}</span>
            <span>{m.message}</span>
          </div>
          {m.resolved ? <span className="chip chip-ok">Resolved</span>
            : <button className="btn btn-ghost btn-sm" onClick={() => ask({ title: 'Mark as resolved?', confirm: 'Resolve', done: 'Marked resolved', run: (b) => api(`/admin/messages/${m.id}/resolve`, { method: 'POST', body: b }) }, reload)}>Resolve</button>}
        </li>
      ))}
    </ul>
  )
}

function Ads({ ask }) {
  const { data, error, reload } = useLoad('/admin/ads')
  const adFields = (a = {}) => [
    { name: 'sponsor', label: 'Sponsor', initial: a.sponsor || '' },
    { name: 'title', label: 'Headline', initial: a.title || '' },
    { name: 'body', label: 'Text (up to 280 characters)', initial: a.body || '' },
  ]
  return (
    <>
      <button className="btn btn-dark btn-sm" style={{ marginBottom: 14 }} onClick={() => ask({ title: 'New ad', confirm: 'Create ad', reason: false, fields: adFields(), done: 'Ad created', run: (b) => api('/admin/ads', { method: 'POST', body: b }) }, reload)}>New ad</button>
      {!data ? <Loading error={error} /> : (
        <ul className="adm-list">
          {data.map((a) => (
            <li key={a.id} className={`adm-row ${a.active ? '' : 'is-done'}`}>
              <div className="adm-row__main">
                <b>{a.title} {!a.active && <span className="chip chip-sample">Off</span>}</b>
                <span className="muted">{a.sponsor} · {a.claims} rewarded views</span>
                <span>{a.body}</span>
              </div>
              <div className="adm-row__actions">
                <button className="btn btn-ghost btn-sm" onClick={() => ask({ title: 'Edit ad', confirm: 'Save', reason: false, fields: adFields(a), done: 'Ad saved', run: (b) => api(`/admin/ads/${a.id}`, { method: 'PUT', body: b }) }, reload)}>Edit</button>
                <button className="btn btn-ghost btn-sm" onClick={() => ask({ title: a.active ? 'Turn this ad off?' : 'Turn this ad on?', confirm: a.active ? 'Turn off' : 'Turn on', reason: false, done: a.active ? 'Ad turned off' : 'Ad turned on', run: () => api(`/admin/ads/${a.id}`, { method: 'PUT', body: { active: !a.active } }) }, reload)}>{a.active ? 'Turn off' : 'Turn on'}</button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  )
}

function Audit() {
  const { data, error } = useLoad('/admin/audit')
  if (!data) return <Loading error={error} />
  return <AuditRows rows={data} />
}

const SCREENS = { overview: Overview, requests: Requests, universities: Universities, users: UsersSection, studies: Studies, reports: Reports, messages: Messages, ads: Ads, audit: Audit }

export default function AdminApp({ section = 'overview' }) {
  const { me, signOut } = useApp()
  const [dialog, setDialog] = useState(null) // { dialog, after }
  const key = SCREENS[section] ? section : 'overview'
  const Screen = SCREENS[key]
  const [title] = SECTIONS.find((s) => s[0] === key).slice(1)
  const ask = (d, after) => setDialog({ dialog: d, after })

  return (
    <div className="adm">
      <header className="adm-top">
        <a className="logo" href="#/admin">respondee</a>
        <span className="chip chip-cat">Admin</span>
        <span className="adm-top__me muted">{me.name}</span>
        {me.profile && <a className="btn btn-ghost btn-sm" href="#/">Open the app</a>}
        <button className="btn btn-ghost btn-sm" onClick={signOut}><LogOut size={16} aria-hidden="true" /> Log out</button>
      </header>
      <div className="adm-body">
        <nav className="adm-nav" aria-label="Admin sections">
          {SECTIONS.map(([id, label, Icon]) => (
            <a key={id} href={`#/admin/${id}`} aria-current={key === id ? 'page' : undefined}><Icon size={18} aria-hidden="true" /> {label}</a>
          ))}
        </nav>
        <main className="adm-main" id="main">
          <h1>{title}</h1>
          <Screen key={key} ask={ask} />
        </main>
      </div>
      {dialog && <ReasonDialog key={dialog.dialog.title} dialog={dialog.dialog} onClose={(changed) => { const after = dialog.after; setDialog(null); if (changed && after) after() }} />}
    </div>
  )
}
