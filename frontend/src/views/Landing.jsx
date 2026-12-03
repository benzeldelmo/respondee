import { ArrowDown, Check } from 'lucide-react'
import { useEffect } from 'react'
import { useApp } from '../app-context'
import ResearcherDemo from '../components/ResearcherDemo'
import FinalCta from '../components/FinalCta'
import { ConsentMock, QualityMock, ResultsMock, SummaryMock, VerifyMock } from '../components/LandingMocks'
import { go } from '../router'

const NAV = [['how', 'How It Works'], ['features', 'Features'], ['partner', 'For Universities'], ['about', 'About Us']]
const PILOT = '/contact?topic=University%20pilot'

const HOW = [
  ['Describe who you need', 'Write it in plain words. AI turns it into criteria you confirm.'],
  ['Publish to your university', 'Only verified students who fit see your survey.'],
  ['Collect checked responses', 'Rushed or careless answers are flagged for your review.'],
  ['Read and export results', 'Statistics, a plain-language summary, and CSV or PDF export.'],
]

const SWAP = [
  ['Survey links lost in group chats', 'One research community per university'],
  ['Anyone can answer, even strangers', 'Only verified students of your school'],
  ['Rushed answers slip into your data', 'Every response checked for quality'],
]

const PANELS = [
  ['Only your students can answer', 'Students join with their school email and confirm it with a code. Every result shows how many respondents are verified.', VerifyMock],
  ['Every response is checked', 'Rushed and same-answer responses are flagged, never thrown out on their own. You approve or reject each one.', QualityMock],
  ['Results ready for your paper', 'Counts, percentages and weighted means are computed for you, with a plain-language summary you edit. Export to CSV or a print-ready PDF.', SummaryMock],
  ['Respondents stay in control', 'Each respondent reads a short consent and chooses whether you see their name. Sensitive answers never reach researchers.', ConsentMock],
]

const ALSO = ['AI respondent matching', 'Admin moderation and audit logs', 'One account answers and publishes']

const STEPS = [
  ['Before the semester', 'Free pilot', 'One college uses Respondee free for a semester.'],
  ['Before the semester', 'Community setup', 'Students join with their school email.'],
  ['During the semester', 'Research', 'Students publish, answer and analyze surveys.'],
  ['After the pilot', 'Yearly license', 'Respondee becomes your official research tool.'],
]

function scrollTo(id) {
  document.getElementById(id)?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
}

// Shared by the landing page and the legal and contact pages.
export function LandingNav({ onLanding = false }) {
  const { me } = useApp()
  const section = (id) => (onLanding ? scrollTo(id) : go(id === 'top' ? '/welcome' : `/welcome?s=${id}`))
  return (
    <header className="l-nav">
      <a className="logo" href="#/welcome" onClick={(e) => { if (onLanding) { e.preventDefault(); scrollTo('top') } }}>respondee</a>
      <nav aria-label="Sections" className="l-links">
        {NAV.map(([id, label]) => <button key={id} onClick={() => section(id)}>{label}</button>)}
      </nav>
      <div className="l-cta">
        {me ? (
          <a className="btn btn-dark btn-sm" href="#/">Open app</a>
        ) : (
          <>
            <a className="btn btn-ghost btn-sm" href="#/login">Sign in</a>
            <a className="btn btn-dark btn-sm" href="#/signup">Sign up</a>
          </>
        )}
      </div>
    </header>
  )
}

export function LandingFooter() {
  return (
    <footer className="l-footer">
      <div>
        <span className="logo" style={{ padding: 0 }}>respondee</span>
        <p><strong className="l-footer__tag">Be part of the answer.</strong> Research participation platform for Philippine universities.</p>
      </div>
      <div>
        <h3>Get in touch</h3>
        <a href={`#${PILOT}`}>Request a pilot</a>
        <a href="#/contact">Contact us</a>
      </div>
      <div>
        <h3>Other links</h3>
        <a href="#/welcome?s=about">About Us</a>
        <a href="#/privacy">Privacy Policy</a>
        <a href="#/terms">Terms and Conditions</a>
      </div>
      <p className="l-copy">© 2026 Respondee. All rights reserved.</p>
    </footer>
  )
}

export default function Landing({ section }) {
  const pilot = () => go(PILOT)
  const demo = () => scrollTo('demo')

  useEffect(() => {
    if (section) setTimeout(() => scrollTo(section), 50)
  }, [section])

  return (
    <div className="landing" id="top">
      <LandingNav onLanding />

      <section className="l-hero">
        <h1 className="l-enter">Your university's research participation platform.</h1>
        <div className="l-hero-copy l-enter">
          <p>Connecting student researchers with the right respondents: verified students of your own university.</p>
          <div className="l-actions">
            <button className="btn btn-brand" onClick={pilot}>Request a pilot</button>
            <button className="btn btn-ghost" onClick={demo}>Try the demo</button>
          </div>
          <p className="l-fact"><Check size={16} aria-hidden="true" />Free one-semester pilot for one college</p>
          <div className="l-incubator">
            <img src="/logos/cti.webp" alt="BatStateU Center for Technopreneurship and Innovation" width="61" height="50" />
            <span>Technology Business Incubator<br /><b>Batangas State University – CTI</b></span>
          </div>
        </div>
        <div className="l-hero-card l-enter l-enter--late"><ResultsMock /></div>
      </section>

      <section className="l-section l-about" id="about">
        <div className="l-about__intro">
          <h2 className="l-h2">Research you can <span>trust</span>, built for Philippine universities.</h2>
          <p>Every final project needs respondents. Respondee gives each university its own research community, where only its verified students publish, answer and analyze surveys in one place.</p>
        </div>
        <ul className="l-swap">
          {SWAP.map(([before, after]) => (
            <li key={after}>
              <s>{before}</s>
              <ArrowDown size={18} aria-hidden="true" />
              <b>{after}</b>
            </li>
          ))}
        </ul>
      </section>

      <section className="l-section" id="how">
        <header className="l-head">
          <h2 className="l-h2">How it works</h2>
          <p>From a plain-language request to results you can cite.</p>
        </header>
        <div className="l-how">
          <ol className="l-steps">
            {HOW.map(([t, d], i) => (
              <li key={t}><span className="l-num num">{i + 1}</span><div><h3>{t}</h3><p>{d}</p></div></li>
            ))}
          </ol>
          <div className="l-how-demo" id="demo" role="img" aria-label="Example: a researcher describes who can answer, AI turns it into criteria, they publish, and responses start arriving">
            <span className="chip chip-sample l-example">Example</span>
            <ResearcherDemo />
          </div>
        </div>
      </section>

      <section className="l-section" id="features">
        <header className="l-head">
          <h2 className="l-h2">Features</h2>
          <p>Everything a research project needs, from recruitment to results.</p>
        </header>
        <div className="l-panels">
          {PANELS.map(([t, d, Mock], i) => (
            <div key={t} className={`l-panel${i % 2 ? ' l-panel--flip' : ''}${i === 2 ? ' l-panel--band' : ''}`}>
              <div className="l-panel__text"><h3>{t}</h3><p>{d}</p></div>
              <Mock />
            </div>
          ))}
        </div>
        <ul className="l-also">{ALSO.map((t) => <li key={t}><Check size={16} aria-hidden="true" />{t}</li>)}</ul>
      </section>

      <section className="l-section" id="partner">
        <header className="l-head">
          <h2 className="l-h2">How our partnership works</h2>
          <p>Start free with one college, then make it official.</p>
        </header>
        <ol className="l-partner">
          {STEPS.map(([when, title, body]) => (
            <li key={title}>
              <span className="l-partner__dot" aria-hidden="true" />
              <p className="l-partner__when">{when}</p>
              <h3>{title}</h3>
              <p>{body}</p>
            </li>
          ))}
        </ol>
        <div className="l-partner__bar">
          <p>Licensed universities get the official platform mark and a verified respondent count on every result.</p>
          <button className="btn btn-brand" onClick={pilot}>Request a pilot</button>
        </div>
      </section>

      <FinalCta onPilot={pilot} onDemo={demo} />

      <LandingFooter />
    </div>
  )
}
