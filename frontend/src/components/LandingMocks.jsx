import { BadgeCheck, Download, FileText } from 'lucide-react'

// Static pictures of real Respondee screens for the landing page. Every one is labeled Example.

function Example() {
  return <span className="chip chip-sample">Example</span>
}

const BARS = [['Strongly agree', 35], ['Agree', 40], ['Neutral', 15], ['Disagree', 10]]

export function ResultsMock() {
  return (
    <div className="l-mock l-mock--hero" role="img" aria-label="Example results: 18 of 20 respondents are verified BatStateU students, with a Likert chart and a weighted mean of 4.00">
      <div className="l-mock__top"><span className="chip chip-cat">Official research platform</span><Example /></div>
      <h3>Study habits of working students</h3>
      <p className="l-mock__meta">Results · 20 responses</p>
      <p className="l-mock__verified"><BadgeCheck size={18} aria-hidden="true" /><span><b className="num">18 of 20</b> respondents are verified BatStateU students.</span></p>
      <p className="l-mock__q">I manage my time well during exam weeks.</p>
      <div className="l-mock__bars">
        {BARS.map(([label, pct]) => (
          <div className="bar-row" key={label}><span>{label}</span><span className="bar"><i style={{ width: `${pct}%` }} /></span><span className="num">{pct}%</span></div>
        ))}
      </div>
      <div className="l-mock__foot">
        <span>Weighted mean <b className="num">4.00</b> · Agree</span>
        <span className="chip chip-flag">2 flagged</span>
      </div>
    </div>
  )
}

export function VerifyMock() {
  return (
    <div className="l-mock" role="img" aria-label="Example: a student signs up with a BatStateU school email and confirms it with a 6-digit code">
      <div className="l-mock__top"><b>Join BatStateU</b><Example /></div>
      <p className="l-mock__label">School email</p>
      <p className="l-mock__field">ana.cruz@g.batstate-u.edu.ph</p>
      <p className="l-mock__label">Code we emailed you</p>
      <div className="l-mock__code">{'482915'.split('').map((d, i) => <span key={i} className="num">{d}</span>)}</div>
      <p className="l-mock__verified"><BadgeCheck size={18} aria-hidden="true" /><span>Verified BatStateU student</span></p>
    </div>
  )
}

const ROWS = [
  ['Respondent 14', '6 min', null],
  ['Respondent 15', '41 sec', 'Too fast'],
  ['Respondent 16', '4 min', 'Same answer throughout'],
]

export function QualityMock() {
  return (
    <div className="l-mock" role="img" aria-label="Example: three responses; two are flagged, too fast and same answer throughout, waiting for the researcher to approve or reject">
      <div className="l-mock__top"><b>Responses</b><Example /></div>
      <ul className="l-mock__rows">
        {ROWS.map(([who, time, flag]) => (
          <li key={who}>
            <span><b>{who}</b><span className="l-mock__meta"> · {time}</span></span>
            {flag ? <span className="chip chip-flag">{flag}</span> : <span className="chip chip-ok">Valid</span>}
            {flag && <span className="l-mock__acts"><span className="btn btn-ghost btn-sm">Approve</span><span className="btn btn-ghost btn-sm">Reject</span></span>}
          </li>
        ))}
      </ul>
    </div>
  )
}

export function SummaryMock() {
  return (
    <div className="l-mock" role="img" aria-label="Example: an AI-generated interpretation of the results, with CSV and PDF export buttons">
      <div className="l-mock__top"><span className="chip chip-cat">AI-generated interpretation</span><Example /></div>
      <p className="l-mock__summary">Most respondents (75%) agree they manage their time well during exam weeks. The weighted mean of 4.00 falls in the <b>Agree</b> range.</p>
      <div className="l-mock__exports">
        <span className="btn btn-ghost btn-sm"><Download size={16} aria-hidden="true" /> CSV</span>
        <span className="btn btn-ghost btn-sm"><FileText size={16} aria-hidden="true" /> PDF report</span>
      </div>
    </div>
  )
}

export function ConsentMock() {
  return (
    <div className="l-mock" role="img" aria-label="Example: a consent screen where the respondent chooses not to show their name, then agrees to start">
      <div className="l-mock__top"><b>Before you answer</b><Example /></div>
      <ul className="l-mock__list">
        <li>About 5 minutes, 12 questions.</li>
        <li>You can stop at any time.</li>
        <li>Your email is never shown.</li>
      </ul>
      <p className="l-mock__toggle"><span>Show my name to the researcher</span><span className="l-mock__switch" aria-hidden="true" /></p>
      <span className="btn btn-brand btn-sm l-mock__go">I agree, start</span>
    </div>
  )
}
