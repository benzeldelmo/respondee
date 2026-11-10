import { ChevronDown } from 'lucide-react'
import { useEffect } from 'react'
import { useApp } from '../app-context'
import HeroDemo from '../components/HeroDemo'
import { go } from '../router'

const NAV = [['top', 'Home'], ['about', 'About'], ['how', 'How It Works'], ['faq', 'FAQs']]

const STEPS = [
  ['Create an account', 'Sign in with your university account. Finish your background questions and get your welcome gift: 50 tokens for the first 10 students, 20 after that.'],
  ['Complete your background profile', 'Five quick answers: age, sex, city, program and year level. This unlocks your welcome gift.'],
  ['Discover studies through AI matching', 'Your feed shows only studies you qualify for, ranked by your interests.'],
  ['Participate and earn tokens', 'Answer a study and the reward lands in your wallet right away.'],
  ['Publish your own research', 'Use your tokens as the budget for your own study and reach the right respondents.'],
]

const FEATURES = [
  ['AI-based respondent matching', 'Describe who you need in plain words, like "3rd-year working IT students aged 19–22". AI turns it into criteria you check, and only students who meet them see your study.'],
  ['Research study discovery', 'A feed of open studies you qualify for, with what each one pays, how long it takes, and how many slots are left.'],
  ['Questionnaire publishing', 'Build your questionnaire inside Respondee: multiple choice, Likert scales and short answers. Share it with a link or a QR code.'],
  ['Token-based incentives', 'Your budget is held when you publish and paid to respondents as valid answers arrive. Unused tokens come back when you close the study.'],
  ['AI-assisted response analysis', 'Counts, percentages and weighted means are computed for you. AI then explains them in plain language, clearly labeled and kept apart from the numbers.'],
]

const WHY = [
  ['Find qualified respondents more easily', 'No more begging in group chats. Your study goes straight to students who fit.'],
  ['Discover relevant research opportunities', 'See studies that match your program and interests, and get paid for your time.'],
  ['Simplify respondent recruitment', 'Eligibility, rewards and suspicious-answer checks are handled for you.'],
  ['Manage responses in one platform', 'Publish, collect, review flags and read results without leaving Respondee.'],
]

const FAQS = [
  ['What is Respondee?', 'A research platform for university students. Researchers publish questionnaires, Respondee matches them with eligible students, and respondents earn tokens for valid answers.'],
  ['Who can use Respondee?', 'University students with a school email. We are starting with BatStateU, and more universities are coming soon. One account lets you both answer and publish studies.'],
  ['Can students from other schools see my study?', 'No. Each university is its own community, set by your school email. You only see and answer studies from your own schoolmates. Anyone can open a study\'s share link to read about it, but only students at your university can answer.'],
  ['Is Respondee free?', 'Yes. Joining and answering are free. Publishing a study uses tokens, which you earn by answering.'],
  ['How does AI matching work?', 'When you publish, AI reads your description of who can answer and turns it into criteria such as program, year level, age and student type. You confirm them, then the system checks each profile against them. AI suggests; it never decides on its own.'],
  ['How do I earn tokens?', 'When you finish your background questions you get a welcome gift: 50 tokens for the first 10 students, 20 for everyone after. After that, every valid response you submit pays the reward shown on the study.'],
  ['How can I publish my research?', 'Tap New study, write your post and abstract, describe who can answer, build your questions and set a token budget of at least 2 tokens per respondent.'],
  ['Can I both answer and publish research?', 'Yes. Every account does both. Many students answer studies to earn the tokens for their own thesis.'],
  ['Are my personal information and responses protected?', 'Researchers see your answers and whether you match their criteria, not your name. Sensitive questions are only asked when a study needs them, and researchers never see those answers. Read our Privacy Policy for the details.'],
  ['Does Respondee interpret research results?', 'It helps. Statistics are computed by the system, not by AI. AI then writes a plain-language summary and a draft Summary of Findings, labeled as AI-generated, for you to check and edit.'],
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
        {!me && <a className="btn btn-ghost btn-sm" href="#/signup">Log In</a>}
        <a className="btn btn-dark btn-sm" href={me ? '#/' : '#/signup'}>{me ? 'Open app' : 'Get Started'}</a>
      </div>
    </header>
  )
}

export function LandingFooter() {
  return (
    <footer className="l-footer">
      <div>
        <span className="logo" style={{ padding: 0 }}>respondee</span>
        <p>Research that finds its people. Answer your schoolmates' studies, earn tokens, and publish your own.</p>
      </div>
      <div>
        <h3>Product</h3>
        <a href="#/welcome">Home</a>
        <a href="#/welcome?s=how">How It Works</a>
        <a href="#/welcome?s=faq">FAQs</a>
        <a href="#/signup">Get Started</a>
      </div>
      <div>
        <h3>Company</h3>
        <a href="#/welcome?s=about">About</a>
        <a href="#/contact">Contact</a>
        <h3 style={{ marginTop: 16 }}>Legal</h3>
        <a href="#/privacy">Privacy Policy</a>
        <a href="#/terms">Terms and Conditions</a>
      </div>
      <p className="l-copy">© 2026 Respondee Labs</p>
    </footer>
  )
}

export default function Landing({ section }) {
  const { me } = useApp()
  const start = () => go(me ? '/' : '/signup')

  useEffect(() => {
    if (section) setTimeout(() => scrollTo(section), 50)
  }, [section])

  return (
    <div className="landing" id="top">
      <LandingNav onLanding />

      <section className="l-hero">
        <div className="l-hero-copy">
          <h1>Be Part of the Answer.</h1>
          <p>Discover research, answer questionnaires, and earn tokens. Have your own research? Share it with other students!</p>
          <div className="l-actions">
            <button className="btn btn-brand" onClick={start}>Get Started</button>
            <button className="btn btn-ghost" onClick={() => scrollTo('how')}>Explore How It Works <ChevronDown size={18} aria-hidden="true" /></button>
          </div>
          <p className="hint">Now open for BatStateU students. More universities soon.</p>
        </div>
        <div className="l-hero-demo" role="img" aria-label="Example: a student answers a study from the feed and earns 2 tokens">
          <span className="chip chip-sample l-example">Example</span>
          <HeroDemo />
        </div>
      </section>

      <section className="l-section" id="about">
        <h2 className="l-h2">About Respondee</h2>
        <div className="l-about">
          <div>
            <h3>What it is</h3>
            <p>A social research platform for university students. Studies appear in a feed like posts, and every student can both answer and publish.</p>
          </div>
          <div>
            <h3>Why we built it</h3>
            <p>Student researchers have no central place to find respondents. Recruiting through group chats and personal networks is slow, and the pressure to hit a quota tempts people to fill gaps with fake or unqualified answers.</p>
          </div>
          <div>
            <h3>What it solves</h3>
            <p>Studies reach only students who qualify, every answer is checked for signs of rushing or copying, and respondents are fairly rewarded, so researchers get data they can trust.</p>
          </div>
          <div>
            <h3>Its purpose</h3>
            <p>Better theses and class research, in support of SDG 4: Quality Education. AI assists each step, but people make every decision.</p>
          </div>
        </div>
      </section>

      <section className="l-section" id="how">
        <h2 className="l-h2">How It Works</h2>
        <ol className="l-steps">
          {STEPS.map(([t, d], i) => (
            <li key={t}><span className="l-num num">{i + 1}</span><h3>{t}</h3><p>{d}</p></li>
          ))}
        </ol>
      </section>

      <section className="l-section">
        <h2 className="l-h2">Core Features</h2>
        <dl className="l-features">
          {FEATURES.map(([t, d]) => (
            <div key={t}><dt>{t}</dt><dd>{d}</dd></div>
          ))}
        </dl>
      </section>

      <section className="l-section l-why">
        <h2 className="l-h2">Why Respondee?</h2>
        <div className="l-why-grid">
          {WHY.map(([t, d]) => <div key={t}><h3>{t}</h3><p>{d}</p></div>)}
        </div>
      </section>

      <section className="l-section" id="faq">
        <h2 className="l-h2">Frequently Asked Questions</h2>
        <div className="l-faq">
          {FAQS.map(([q, a]) => (
            <details key={q}>
              <summary>{q}<ChevronDown size={20} aria-hidden="true" /></summary>
              <p>{a}</p>
            </details>
          ))}
        </div>
      </section>

      <section className="l-final">
        <h2>Your Research Starts Here.</h2>
        <p>Join Respondee, answer a few studies, and publish your own with the right respondents behind it.</p>
        <button className="btn l-final-btn" onClick={start}>Get Started</button>
      </section>

      <LandingFooter />
    </div>
  )
}
