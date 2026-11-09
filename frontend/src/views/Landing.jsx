import { ChevronDown } from 'lucide-react'
import { useApp } from '../app-context'
import StudyPost from '../components/StudyPost'
import { go } from '../router'

// Fill these in when the team has them; empty values render as "coming soon".
const CONTACT_EMAIL = ''
const YEAR = 2026

const NAV = [['top', 'Home'], ['about', 'About'], ['how', 'How It Works'], ['faq', 'FAQs']]

const STEPS = [
  ['Create an account', 'Sign up with your BatStateU student email. You start with 15 tokens.'],
  ['Complete your background profile', 'Course, year level, age and interests. This is what matching uses, and it earns you 5 more tokens.'],
  ['Discover studies through AI matching', 'Your feed shows only studies you qualify for, ranked by your interests.'],
  ['Participate and earn tokens', 'Answer a study and the reward lands in your wallet right away.'],
  ['Publish your own research', 'Use your tokens as the budget for your own study and reach the right respondents.'],
]

const FEATURES = [
  ['AI-based respondent matching', 'Describe who you need in plain words, like "3rd-year IT students aged 19–22". AI turns it into criteria you check, and the system only shows your study to students who meet them.'],
  ['Research study discovery', 'A social feed of open studies you qualify for, with what each one pays, how long it takes, and how many slots are left.'],
  ['Questionnaire publishing', 'Build your questionnaire inside Respondee: multiple choice, Likert scales and short answers. No outside form links.'],
  ['Token-based incentives', 'Your budget is held when you publish and paid to respondents as valid answers arrive. Unused tokens come back when you close the study.'],
  ['AI-assisted response analysis', 'Counts, percentages and weighted means are computed for you. AI then explains them in plain language, clearly labeled and kept apart from the numbers.'],
]

const WHY = [
  ['Find qualified respondents more easily', 'No more begging in group chats. Your study goes straight to students who fit.'],
  ['Discover relevant research opportunities', 'See studies that match your course and interests, and get paid for your time.'],
  ['Simplify respondent recruitment', 'Eligibility, rewards and suspicious-answer checks are handled for you.'],
  ['Manage responses in one platform', 'Publish, collect, review flags and read results without leaving Respondee.'],
]

const FAQS = [
  ['What is Respondee?', 'A research platform for BatStateU students. Researchers publish questionnaires, Respondee matches them with eligible students, and respondents earn tokens for valid answers.'],
  ['Who can use Respondee?', 'Any student with a BatStateU email (@g.batstate-u.edu.ph). One account lets you both answer and publish studies.'],
  ['Is Respondee free?', 'Yes. Joining and answering are free. Publishing a study uses tokens, which you earn by answering. Tokens have no cash value and cannot be transferred.'],
  ['How does AI matching work?', 'When you publish, AI reads your eligibility description and turns it into criteria such as course, year level and age range. You confirm them, then the system checks every student\'s profile against them. Only eligible students see your study.'],
  ['How do I earn tokens?', 'You get 15 tokens when you sign up and 5 more when you finish your profile. After that, every valid response you submit pays the reward shown on the study.'],
  ['How can I publish my research?', 'Tap New study, write your post and abstract, describe who can answer, build your questions and set a token budget of at least 2 tokens per respondent.'],
  ['Can I both answer and publish research?', 'Yes. Every account does both. Many students answer studies to earn the tokens for their own thesis.'],
  ['Are my personal information and responses protected?', 'Researchers see your answers and the background details used for matching, but not your name. You agree to each study before you start, and nothing is sent until you submit.'],
  ['Does Respondee interpret research results?', 'It helps. Statistics are computed by the system, not by AI. AI then writes a plain-language summary and a draft Summary of Findings, labeled as AI-generated, for you to check and edit.'],
]

const EXAMPLE = {
  id: 'example', title: 'Social media use and study habits of IT students', category: 'technology', deadline: '2026-11-20',
  criteria: { courses: ['BS Information Technology'], year_levels: [3], age_min: 19, age_max: 22, sex: [] },
  required_respondents: 30, reward: 2, est_minutes: 2,
  post: { author: { name: 'Mika Reyes', course: 'BS Information Technology' }, caption: 'Need 6 more 3rd-year IT folks for my thesis! Takes about 2 minutes.', created_at: Date.now() / 1000, heart_count: 18, hearted: false, comment_count: 4, answered_count: 24 },
}

function scrollTo(id) {
  document.getElementById(id)?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
}

export default function Landing() {
  const { me } = useApp()
  const start = () => go(me ? '/' : '/signup')

  return (
    <div className="landing" id="top">
      <header className="l-nav">
        <a className="logo" href="#/welcome" onClick={(e) => { e.preventDefault(); scrollTo('top') }}>respondee</a>
        <nav aria-label="Sections" className="l-links">
          {NAV.map(([id, label]) => <button key={id} onClick={() => scrollTo(id)}>{label}</button>)}
        </nav>
        <div className="l-cta">
          {!me && <a className="btn btn-ghost btn-sm" href="#/signup">Log In</a>}
          <button className="btn btn-dark btn-sm" onClick={start}>{me ? 'Open app' : 'Get Started'}</button>
        </div>
      </header>

      <section className="l-hero">
        <div className="l-hero-copy">
          <h1>Find the Right Respondents. <span>Make Research Matter.</span></h1>
          <p>Respondee is where BatStateU students publish their research, get matched with qualified respondents, and pay them in tokens for every genuine answer.</p>
          <div className="l-actions">
            <button className="btn btn-brand" onClick={start}>Get Started</button>
            <button className="btn btn-ghost" onClick={() => scrollTo('how')}>Explore How It Works <ChevronDown size={18} aria-hidden="true" /></button>
          </div>
          <p className="hint">Free with your @g.batstate-u.edu.ph email · 15 tokens to start</p>
        </div>
        <div className="l-hero-demo" aria-label="Example study post">
          <span className="chip chip-sample l-example">Example</span>
          <StudyPost study={EXAMPLE} preview action={<span className="btn btn-dark btn-sm">Participate</span>} />
        </div>
      </section>

      <section className="l-section" id="about">
        <h2 className="l-h2">About Respondee</h2>
        <div className="l-about">
          <div>
            <h3>What it is</h3>
            <p>A social research platform for Batangas State University. Studies appear in a feed like posts, and every student can both answer and publish.</p>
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
            <p>Better theses and class research at BatStateU, in support of SDG 4: Quality Education. AI assists each step, but people make every decision.</p>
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

      <footer className="l-footer">
        <div>
          <span className="logo" style={{ padding: 0 }}>respondee</span>
          <p>Be part of the answer. A research platform for Batangas State University students, built for the AIdeathon.</p>
        </div>
        <div>
          <h3>Quick links</h3>
          {NAV.map(([id, label]) => <button key={id} onClick={() => scrollTo(id)}>{label}</button>)}
          <a href="#/signup">Get Started</a>
        </div>
        <div>
          <h3>Contact</h3>
          {CONTACT_EMAIL ? <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a> : <span className="muted">Coming soon</span>}
          <h3 style={{ marginTop: 16 }}>Legal</h3>
          <span className="muted">Privacy Policy (coming soon)</span>
          <span className="muted">Terms and Conditions (coming soon)</span>
        </div>
        <p className="l-copy">© {YEAR} Respondee. Tokens have no cash value.</p>
      </footer>
    </div>
  )
}
