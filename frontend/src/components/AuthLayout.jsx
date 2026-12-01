import TokenCoin from './TokenCoin'

// Log-in, sign-up and password screens: the form on the right, a violet brand panel on the left
// (laptops only; phones get the form alone).
export default function AuthLayout({ children }) {
  return (
    <div className="auth-split">
      <aside className="auth-brand" aria-hidden="true">
        <div className="l-final__grid" />
        <span className="auth-brand__coin auth-brand__coin--a"><TokenCoin size={84} /></span>
        <span className="auth-brand__coin auth-brand__coin--b"><TokenCoin size={52} /></span>
        <span className="auth-brand__coin auth-brand__coin--c"><TokenCoin size={36} /></span>
        <a className="auth-brand__logo" href="#/welcome" tabIndex={-1}>respondee</a>
        <div className="auth-brand__copy">
          <p className="auth-brand__head">Be part of the answer.</p>
          <p className="auth-brand__sub">Find respondents who fit your questionnaire. Answer questionnaires that fit you, and earn tokens for your time.</p>
        </div>
      </aside>
      <main className="auth-main">{children}</main>
    </div>
  )
}
