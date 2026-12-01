import { ChevronRight, Compass, FlaskConical, Home, PlusSquare, Wallet } from 'lucide-react'
import { useApp } from '../app-context'
import Avatar from './Avatar'
import TokenCoin from './TokenCoin'

// Optical sizes for the phone tab bar: boxy glyphs are drawn smaller so every icon looks the same size
const OPTICAL = { create: 20, wallet: 20, my: 21 }

const NAV = [
  { name: 'feed', href: '#/', label: 'Home', icon: Home },
  { name: 'explore', href: '#/explore', label: 'Explore', icon: Compass },
  { name: 'create', href: '#/create', label: 'Create', icon: PlusSquare, mobileOnly: true },
  { name: 'my', href: '#/my', label: 'My Research', short: 'Research', icon: FlaskConical },
  { name: 'wallet', href: '#/wallet', label: 'Wallet', icon: Wallet },
]


export default function Shell({ route, children }) {
  const { me } = useApp()
  const active = (n) => (route.name === n || (n === 'my' && route.name === 'results') ? 'page' : undefined)
  return (
    <div className="shell">
      <div className="rail-left">
        <nav aria-label="Main">
          <a className="logo" href="#/">respondee</a>
          {NAV.filter((n) => !n.mobileOnly).map(({ name, href, label, icon: Icon }) => (
            <a key={name} className="nav-item" href={href} aria-current={active(name)}>
              <Icon size={24} aria-hidden="true" /> {label}
            </a>
          ))}
          <a className="btn btn-brand" href="#/create" data-spot="new-questionnaire">New questionnaire</a>
          {me && (
            <a className="me-row" href="#/profile" aria-current={active('profile')}>
              <Avatar name={me.name} photo={me.photo} />
              <span style={{ minWidth: 0 }}>
                <b style={{ display: 'block' }}>{me.name}</b>
                <span className="muted" style={{ fontSize: 13 }}>{me.profile?.program || 'Finish your profile'}</span>
              </span>
            </a>
          )}
        </nav>
      </div>

      <header className="topbar">
        <a className="logo" href="#/">respondee</a>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          {me && <a href="#/wallet" className="chip chip-token num" aria-label={`${me.balance} tokens`}>{me.balance} tokens</a>}
          {me && <a href="#/profile" aria-label="Profile"><Avatar name={me.name} photo={me.photo} size="sm" /></a>}
        </div>
      </header>

      <main className="col" id="main">{children}</main>

      <div className="rail-right">
        <aside aria-label="Your tokens">
          {me && (
            <a className="panel balance balance--rail" href="#/wallet">
              <TokenCoin size={64} className="balance__coin" />
              <h2>Your tokens</h2>
              <div className="big num">{me.balance}</div>
              <p>Answer questionnaires or watch a short ad to earn more. Tokens fund your own questionnaires.</p>
              <span className="balance__cta">Open wallet <ChevronRight size={16} aria-hidden="true" /></span>
            </a>
          )}
        </aside>
      </div>

      <nav className="tabbar" aria-label="Main">
        {NAV.map(({ name, href, label, short, icon: Icon }) => (
          <a key={name} href={href} aria-current={active(name)} data-spot={name === 'create' ? 'new-study' : undefined}>
            <span className="tab-ic"><Icon size={OPTICAL[name] || 22} strokeWidth={2} aria-hidden="true" /></span>
            {short || label}
          </a>
        ))}
      </nav>
    </div>
  )
}

