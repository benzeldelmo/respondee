import { ChevronDown } from 'lucide-react'
import { useEffect } from 'react'
import { useApp } from '../app-context'
import HeroDemo from '../components/HeroDemo'
import ResearcherDemo from '../components/ResearcherDemo'
import FinalCta from '../components/FinalCta'
import TokenCoin from '../components/TokenCoin'
import TokenPlay from '../components/TokenPlay'
import { go } from '../router'

const NAV = [['top', 'Home'], ['about', 'About'], ['how', 'How It Works'], ['faq', 'FAQs']]

const STEPS = [
  ['Create an account', 'Sign up with your university email or Google account. Respondee is for university students 18 and over.'],
  ['Tell us about you', 'Your campus, college, program and year level, then what you\'re interested in. Finish both steps for your welcome gift: 50 tokens for the first 10 students, 20 after that.'],
  ['Questionnaires matched to you', 'Your feed shows only questionnaires you qualify for, ranked by your interests.'],
  ['Answer and earn tokens', 'Read a short consent, choose to answer anonymously or with your name, and the reward lands in your wallet when you finish.'],
  ['Publish your own research', 'Use your tokens as rewards for your own questionnaire and reach the right respondents.'],
]

const FEATURES = [
  ['AI-based respondent matching', 'Describe who you need in plain words, like "3rd-year working IT students aged 19–22". AI turns it into criteria you check, and only students who meet them see your questionnaire.'],
  ['Questionnaires that fit you', 'A feed of open questionnaires you qualify for, with the tokens you can earn, how long it takes, and how many slots are left.'],
  ['Questionnaire builder', 'Twelve question types, from multiple choice and Likert scales to grids, dates and ratings. Import questions from a PDF, attach photos or a 3D model for people to rate, and share it with a link or a QR code.'],
  ['Consent and privacy built in', 'Every respondent reads a short consent before answering and chooses whether the researcher sees their name. Anonymous or not, each one signed up with a school email, and results show how many confirmed it.'],
  ['Token-based incentives', 'Your tokens are set aside when you publish and go to respondents as rewards for accepted answers. Unused tokens come back when you close the questionnaire.'],
  ['AI-assisted response analysis', 'Counts, percentages and weighted means are computed for you. AI then explains them in plain language, clearly labeled and kept apart from the numbers.'],
]

const WHY = [
  ['Find qualified respondents faster', 'Post once. Your questionnaire reaches the students who fit it, not a group chat full of strangers.'],
  ['Answer questionnaires that fit you', 'See questionnaires that match your program and interests, and earn tokens for your time.'],
  ['Simplify respondent recruitment', 'Who can answer, rewards and checks for rushed answers are handled for you.'],
  ['Manage responses in one platform', 'Publish, collect, review flags and read results without leaving Respondee.'],
]

const FAQS = [
  ['What is Respondee?', 'A research platform for university students. Researchers publish questionnaires, Respondee shows them only to students who fit, and respondents earn tokens for accepted answers.'],
  ['Who can use Respondee?', 'University students 18 and over, undergraduate and graduate, with a school email from a university on Respondee. Other universities can ask to join. Each university is its own community, and one account lets you both answer and publish.'],
  ['Can students from other schools see my questionnaire?', 'No. Each university is its own community, set by your school email. You only see and answer questionnaires from your own schoolmates. Anyone can open a questionnaire\'s share link to read about it, but only students at your university can answer.'],
  ['Is Respondee free?', 'Yes. Joining and answering are free. Publishing a questionnaire uses tokens, which you earn by answering.'],
  ['How does AI matching work?', 'When you publish, AI reads your description of who can answer and turns it into criteria such as program, year level, age and student type. You confirm them, then the system checks each profile against them. AI suggests; it never decides on its own.'],
  ['How do I earn tokens?', 'When you finish your background questions you get a welcome gift: 50 tokens for the first 10 students, 20 for everyone after. After that, every accepted response earns the reward shown on the questionnaire. You can also watch short sponsored ads in your wallet: 1 token each, up to 5 a day.'],
  ['How can I publish my research?', 'Tap New questionnaire, write your post and abstract, describe who can answer, build your questions and set a token budget of at least 2 tokens per respondent.'],
  ['Can I both answer and publish research?', 'Yes. Every account does both. Many students answer questionnaires to earn the tokens for their own research.'],
  ['Are my personal information and responses protected?', 'You choose, for each questionnaire, whether the researcher sees your name. Your email is never shown. Photos and 3D models are shown only to people taking part. Sensitive questions are asked only when a questionnaire needs them, and researchers never see those answers. Read our Privacy Policy for the details.'],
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
        <p>Research that finds its people. Answer your schoolmates' questionnaires, earn tokens, and publish your own.</p>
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
          <h1>Stuck finding people for your research?</h1>
          <p>Respondee puts your questionnaire in front of the students who fit it, and rewards them with tokens for their time. Need answers yourself? Answer a few questionnaires and earn tokens too.</p>
          <div className="l-actions">
            <button className="btn btn-brand" onClick={start}>Get Started</button>
            <button className="btn btn-ghost" onClick={() => scrollTo('how')}>Explore How It Works <ChevronDown size={18} aria-hidden="true" /></button>
          </div>
        </div>
        <div className="l-hero-demo" role="img" aria-label="Example: a student answers a questionnaire from the feed and earns 2 tokens">
          <span className="chip chip-sample l-example">Example</span>
          <HeroDemo />
        </div>
      </section>

      <section className="l-section" id="about">
        <h2 className="l-h2">About Respondee</h2>
        <div className="l-about">
          <div>
            <h3>What it is</h3>
            <p>A social research platform for university students. Questionnaires appear in a feed like posts, and every student can both answer and publish.</p>
          </div>
          <div>
            <h3>Why we built it</h3>
            <p>Student researchers have no central place to find respondents. Recruiting through group chats and personal networks is slow, and the pressure to hit a quota tempts people to fill gaps with fake or unqualified answers.</p>
          </div>
          <div>
            <h3>What it solves</h3>
            <p>Questionnaires reach only students who qualify, every answer is checked for signs of rushing or copying, and respondents are fairly rewarded, so researchers get data they can trust.</p>
          </div>
          <div>
            <h3>Its purpose</h3>
            <p>Better research papers and class projects, in support of SDG 4: Quality Education. AI assists each step, but people make every decision.</p>
          </div>
        </div>
      </section>

      <section className="l-section" id="how">
        <h2 className="l-h2">How It Works</h2>
        <div className="l-how">
          <ol className="l-steps">
            {STEPS.map(([t, d], i) => (
              <li key={t}><span className="l-num num">{i + 1}</span><h3>{t}</h3><p>{d}</p></li>
            ))}
          </ol>
          <div className="l-how-demo" role="img" aria-label="Example: a researcher describes who can answer, AI turns it into criteria, they publish, and responses start arriving">
            <span className="chip chip-sample l-example">Example</span>
            <ResearcherDemo />
          </div>
        </div>
      </section>

      <section className="l-section" id="tokens">
        <div className="l-tokens">
          <div>
            <h2 className="l-h2 l-tokens__title"><TokenCoin size={56} className="l-tokens__coin" /> Tokens keep research fair.</h2>
            <dl className="l-tokens__list">
              <div><dt>Earn</dt><dd>Answer a questionnaire you qualify for and its reward lands in your wallet right away. New students get a welcome gift: 50 tokens for the first 10, then 20. A short sponsored ad adds 1 token, up to 5 a day.</dd></div>
              <div><dt>Set aside</dt><dd>When you publish, your tokens are set aside up front. Every token goes to the students who answer, so nobody works for free.</dd></div>
              <div><dt>Spend</dt><dd>Use what you earned as the budget for your own questionnaire. Close it early and unused tokens come back.</dd></div>
            </dl>
            <p className="hint">Tokens stay inside Respondee. They have no cash value and can't be transferred.</p>
          </div>
          <TokenPlay />
        </div>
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

      <FinalCta onStart={start} />

      <LandingFooter />
    </div>
  )
}
