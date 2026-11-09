import { ArrowLeft, CheckCircle2, Clock } from 'lucide-react'
import { useEffect, useState } from 'react'
import { api } from '../api'
import { useApp } from '../app-context'
import Comments from '../components/Comments'
import { EmploymentForm, PrivateQuestion, Step2Form } from '../components/ProfileForms'
import StudyPost from '../components/StudyPost'

export default function StudyPage({ id }) {
  const { me, refreshMe, celebrate, setUser } = useApp()
  const [study, setStudy] = useState(null)
  const [error, setError] = useState('')
  const [stage, setStage] = useState('intro') // intro | answering | done
  const [consent, setConsent] = useState(false)
  const [answers, setAnswers] = useState({})
  const [result, setResult] = useState(null)
  const [submitError, setSubmitError] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    setStudy(null)
    setStage('intro')
    api(`/studies/${id}`).then(setStudy).catch((e) => setError(e.message))
  }, [id])

  async function answeredMissing(u) {
    setUser(u)
    setStudy(await api(`/studies/${id}`))
  }

  async function start() {
    setBusy(true)
    try {
      await api(`/studies/${id}/start`, { method: 'POST' })
      setStage('answering')
    } catch (e) {
      setSubmitError(e.message)
    } finally {
      setBusy(false)
    }
  }

  async function submit(e) {
    e.preventDefault()
    setBusy(true)
    setSubmitError('')
    try {
      const r = await api(`/studies/${id}/responses`, { method: 'POST', body: { answers } })
      setResult(r)
      setStage('done')
      await refreshMe()
      if (r.status === 'valid') celebrate({
        amount: r.reward,
        title: `Thank you, ${me.name.split(' ')[0]}!`,
        body: `Your answers to "${study.title}" are in, and the tokens are already in your wallet.`,
        primary: { label: 'Find another study', href: '#/' },
      })
      window.scrollTo({ top: 0 })
    } catch (err) {
      setSubmitError(err.message)
    } finally {
      setBusy(false)
    }
  }

  const header = (
    <div className="col-head">
      <div className="col-title">
        <button className="icon-btn" onClick={() => history.back()} aria-label="Back"><ArrowLeft size={20} aria-hidden="true" /></button>
        <h1>Study</h1>
      </div>
    </div>
  )

  if (error) return <>{header}<p className="notice bad" style={{ margin: 16 }}>{error}</p></>
  if (!study) return <>{header}<div className="skeleton" style={{ height: 320, margin: 16 }} /></>

  const own = study.owner_id === me.id
  const isAnswered = (q) => {
    const v = answers[q.id]
    return q.type === 'text' ? typeof v === 'string' && !!v.trim() : v !== undefined
  }
  const answeredCount = study.questions.filter(isAnswered).length
  const answeredAll = answeredCount === study.questions.length
  const closed = study.status !== 'open' || study.post.answered_count >= study.required_respondents
  const action = own
    ? <a className="btn btn-dark btn-sm" href={`#/results/${study.id}`}>View results</a>
    : null

  return (
    <>
      {header}
      <StudyPost study={study} action={action} />
      <div className="page">
        <section>
          <h2>About this study</h2>
          <p style={{ marginTop: 6, whiteSpace: 'pre-wrap' }}>{study.abstract}</p>
        </section>

        {!own && stage === 'intro' && (
          <section className="section">
            {study.post.you_answered ? (
              <p className="notice good"><CheckCircle2 size={16} style={{ display: 'inline', verticalAlign: -3 }} aria-hidden="true" /> You already answered this study. Thank you!</p>
            ) : study.eligibility?.status === 'no' ? (
              <p className="notice warn">This study is looking for students with a different profile, so you can't answer it. Find studies that fit you in your feed.</p>
            ) : study.eligibility?.status === 'maybe' ? (
              <>
                <h2>A few questions first</h2>
                <p className="muted">This study needs a bit more about you to check that you qualify.</p>
                {study.eligibility.missing.map((g) => (
                  <div key={g} className="panel">
                    {g === 'more' && <Step2Form profile={me.profile} only={['traits', 'languages']} submitLabel="Save" onSaved={answeredMissing} />}
                    {g === 'employment' && <EmploymentForm profile={me.profile} onSaved={answeredMissing} />}
                    {g.startsWith('private:') && <PrivateQuestion field={g.slice(8)} study={study} onSaved={answeredMissing} />}
                  </div>
                ))}
              </>
            ) : closed ? (
              <p className="notice warn">This study is no longer taking responses.</p>
            ) : (
              <>
                <h2>Before you start</h2>
                <p className="muted">
                  {study.questions.length} questions, about {study.est_minutes} min. Answer honestly and take your time:
                  very fast or same-answer responses are sent to the researcher for review before you're paid.
                </p>
                <label className="check">
                  <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
                  <span>I agree to take part. My answers are used only for this study and shown to the researcher without my name.</span>
                </label>
                <button className="btn btn-brand btn-block" disabled={!consent || busy} aria-busy={busy} onClick={start}>
                  Start · earn {study.reward} tokens
                </button>
                {!consent && <p className="hint" style={{ textAlign: 'center' }}>Tick the box above to start.</p>}
              </>
            )}
            {submitError && <p className="error" role="alert">{submitError}</p>}
          </section>
        )}

        {stage === 'answering' && (
          <form className="section" onSubmit={submit} style={{ gap: 28 }}>
            <div className="q-progress" aria-live="polite">
              <div className="meter" aria-hidden="true"><i style={{ width: `${(answeredCount / study.questions.length) * 100}%` }} /></div>
              <span className="num">{answeredCount} of {study.questions.length} answered</span>
            </div>
            {study.questions.map((q, i) => (
              <Question key={q.id} n={i + 1} q={q} value={answers[q.id]} onChange={(v) => setAnswers({ ...answers, [q.id]: v })} />
            ))}
            {submitError && <p className="error" role="alert">{submitError}</p>}
            <button className="btn btn-brand btn-block" disabled={!answeredAll || busy} aria-busy={busy}>Submit answers</button>
            {!answeredAll && <p className="hint" style={{ textAlign: 'center' }}>{study.questions.length - answeredCount === 1 ? '1 question left' : `${study.questions.length - answeredCount} questions left`}</p>}
          </form>
        )}

        {stage === 'done' && result && (
          <section className="section">
            {result.status === 'valid' ? (
              <p className="notice good"><b>+{result.reward} tokens</b> are in your wallet. Thanks for helping a fellow student!</p>
            ) : (
              <p className="notice warn"><Clock size={16} style={{ display: 'inline', verticalAlign: -3 }} aria-hidden="true" /> Thanks! Your reward is pending researcher review.</p>
            )}
            <a className="btn btn-ghost" href="#/">Find more studies</a>
          </section>
        )}

        <div className="section"><Comments studyId={study.id} /></div>
      </div>
    </>
  )
}

function Question({ n, q, value, onChange }) {
  const name = `q-${q.id}`
  return (
    <fieldset className="question" style={{ border: 0, padding: 0 }}>
      <legend className="qtext" style={{ marginBottom: 10 }}>{n}. {q.text}</legend>
      {q.type === 'mc' && q.options.map((o) => (
        <label key={o} className="radio">
          <input type="radio" name={name} checked={value === o} onChange={() => onChange(o)} /> {o}
        </label>
      ))}
      {q.type === 'likert' && (
        <>
          <div className="likert">
            {[1, 2, 3, 4, 5].map((v) => (
              <button type="button" key={v} aria-pressed={value === v} aria-label={`${v} of 5`} onClick={() => onChange(v)}>{v}</button>
            ))}
          </div>
          <div className="likert-ends"><span>Strongly disagree</span><span>Strongly agree</span></div>
        </>
      )}
      {q.type === 'text' && (
        <textarea className="textarea" value={value || ''} maxLength={2000} onChange={(e) => onChange(e.target.value)} aria-label={q.text} />
      )}
    </fieldset>
  )
}
