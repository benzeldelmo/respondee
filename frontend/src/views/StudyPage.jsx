import { ArrowLeft, CheckCircle2, Clock, ShieldCheck } from 'lucide-react'
import { useEffect, useState } from 'react'
import { api } from '../api'
import { useApp } from '../app-context'
import QuestionInput from '../components/QuestionInput'
import StimulusGallery from '../components/StimulusGallery'
import { isAnswered, isBlank } from '../data/questionTypes'
import Comments from '../components/Comments'
import { EmploymentForm, PrivateQuestion } from '../components/ProfileForms'
import StudyPost from '../components/StudyPost'

export default function StudyPage({ id }) {
  const { me, refreshMe, celebrate, setUser } = useApp()
  const [study, setStudy] = useState(null)
  const [error, setError] = useState('')
  const [stage, setStage] = useState('intro') // intro | answering | done
  const [consent, setConsent] = useState(false)
  const [shareName, setShareName] = useState(false)
  const [aiOk, setAiOk] = useState(false)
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
      const r = await api(`/studies/${id}/start`, { method: 'POST', body: { consent: true, share_name: shareName, ai_ok: aiOk } })
      setStudy((s) => ({ ...s, stimuli: r.stimuli }))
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
      // Trim text and leave out skipped optional questions
      const clean = Object.fromEntries(Object.entries(answers)
        .map(([k, v]) => [k, typeof v === 'string' ? v.trim() : v])
        .filter(([, v]) => !isBlank(v)))
      const r = await api(`/studies/${id}/responses`, { method: 'POST', body: { answers: clean } })
      setResult(r)
      setStage('done')
      await refreshMe()
      if (r.status === 'valid') celebrate({
        amount: r.reward,
        title: `Thank you, ${me.name.split(' ')[0]}!`,
        body: `Your answers to "${study.title}" are in, and the tokens are already in your wallet.`,
        primary: { label: 'Find another questionnaire', href: '#/' },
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
        <h1>Questionnaire</h1>
      </div>
    </div>
  )

  if (error) return <>{header}<p className="notice bad" style={{ margin: 16 }}>{error}</p></>
  if (!study) return <>{header}<div className="skeleton" style={{ height: 320, margin: 16 }} /></>

  const own = study.owner_id === me.id
  const answeredCount = study.questions.filter((q) => isAnswered(q, answers[q.id])).length
  const answeredAll = study.questions.every((q) => !q.required || isAnswered(q, answers[q.id]))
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
          <h2>About this questionnaire</h2>
          <p style={{ marginTop: 6, whiteSpace: 'pre-wrap' }}>{study.abstract}</p>
        </section>

        {!own && stage === 'intro' && (
          <section className="section">
            {study.post.you_answered ? (
              <p className="notice good"><CheckCircle2 size={16} style={{ display: 'inline', verticalAlign: -3 }} aria-hidden="true" /> You already answered this questionnaire. Thank you!</p>
            ) : study.eligibility?.status === 'no' ? (
              <p className="notice warn">This questionnaire is looking for students with a different profile, so you can't answer it. Find questionnaires that fit you in your feed.</p>
            ) : study.eligibility?.status === 'maybe' ? (
              <>
                <h2>A few questions first</h2>
                <p className="muted">This questionnaire needs a bit more about you to check that you qualify.</p>
                {study.eligibility.missing.map((g) => (
                  <div key={g} className="panel">
                    {g === 'employment' && <EmploymentForm profile={me.profile} onSaved={answeredMissing} />}
                    {g.startsWith('private:') && <PrivateQuestion field={g.slice(8)} study={study} onSaved={answeredMissing} />}
                  </div>
                ))}
              </>
            ) : closed ? (
              <p className="notice warn">This questionnaire is no longer taking responses.</p>
            ) : (
              <>
                <h2>Before you start</h2>
                <p className="consent-meta num">
                  <span><Clock size={16} aria-hidden="true" /> About {study.est_minutes} min</span>
                  <span>{study.questions.length} questions</span>
                  <span className="chip chip-token">+{study.reward} tokens</span>
                </p>
                <p className="consent-lead">
                  Taking part is up to you, and you can stop any time before you submit. You choose below whether the researcher sees your name.
                  {study.stimulus_count > 0 && <> You'll see {study.stimulus_count === 1 ? 'the attachment' : `${study.stimulus_count} attachments`} to rate after you start.</>}
                </p>
                <details className="consent-more">
                  <summary>Read the full consent</summary>
                  <ul>
                    <li><b>Who's asking:</b> {study.post?.author?.name || 'The researcher'}, for “{study.title}”.</li>
                    <li><b>Voluntary:</b> nothing is saved until you submit, and leaving costs you nothing.</li>
                    <li><b>Your data:</b> your email is never shown. Your name is shown only if you choose. Your answers are used only for this questionnaire, under the Data Privacy Act of 2012.</li>
                    <li><b>AI:</b> the researcher can ask Google Gemini to summarise the results. It gets the totals. It gets your written answers only if you tick the box below, with emails, phone numbers and ID numbers removed, and never your name or email.</li>
                    <li><b>Rewards:</b> very fast or same-answer responses are checked by the researcher before you get your tokens.</li>
                    <li><b>Questions:</b> ask the researcher in the comments, read the <a href="#/privacy">Privacy Policy</a>, or <a href="#/contact">contact Respondee</a>.</li>
                  </ul>
                </details>
                <fieldset className="identity-pick">
                  <legend>How should the researcher see you?</legend>
                  <label className={`identity-opt${!shareName ? ' is-on' : ''}`}>
                    <input type="radio" name="identity" checked={!shareName} onChange={() => setShareName(false)} />
                    <span><b>Anonymous</b><small>They see your answers, not your name.</small></span>
                  </label>
                  <label className={`identity-opt${shareName ? ' is-on' : ''}`}>
                    <input type="radio" name="identity" checked={shareName} onChange={() => setShareName(true)} />
                    <span><b>Show my name</b><small>They see {me.name} next to your answers.</small></span>
                  </label>
                  <p className="identity-note"><ShieldCheck size={16} aria-hidden="true" /> Either way, Respondee confirms you're a real student from a verified university account.</p>
                </fieldset>
                <label className="check consent-check">
                  <input type="checkbox" checked={aiOk} onChange={(e) => setAiOk(e.target.checked)} />
                  <span>Optional: let AI (Google Gemini) read my written answers, without my name, to help summarise the results.</span>
                </label>
                <label className="check consent-check">
                  <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
                  <span>I agree to take part.</span>
                </label>
                <button className="btn btn-brand btn-block" disabled={!consent || busy} aria-busy={busy} onClick={start}>
                  Start · earn {study.reward} tokens
                </button>
                {!consent && <p className="hint" style={{ textAlign: 'center' }}>Tick the box to start.</p>}
              </>
            )}
            {submitError && <p className="error" role="alert">{submitError}</p>}
          </section>
        )}

        {(own || stage === 'answering') && <StimulusGallery items={study.stimuli} />}

        {stage === 'answering' && (
          <form className="section" onSubmit={submit} style={{ gap: 28 }}>
            <div className="q-progress" aria-live="polite">
              <div className="meter" aria-hidden="true"><i style={{ width: `${(answeredCount / study.questions.length) * 100}%` }} /></div>
              <span className="num">{answeredCount} of {study.questions.length} answered</span>
            </div>
            {study.questions.map((q, i) => (
              <QuestionInput key={q.id} n={i + 1} q={q} value={answers[q.id]} onChange={(v) => setAnswers({ ...answers, [q.id]: v })} />
            ))}
            {submitError && <p className="error" role="alert">{submitError}</p>}
            <button className="btn btn-brand btn-block" disabled={!answeredAll || busy} aria-busy={busy}>Submit answers</button>
            {!answeredAll && (() => { const left = study.questions.filter((q) => q.required && !isAnswered(q, answers[q.id])).length; return <p className="hint" style={{ textAlign: 'center' }}>{left === 1 ? '1 required question left' : `${left} required questions left`}</p> })()}
          </form>
        )}

        {stage === 'done' && result && (
          <section className="section">
            {result.status === 'valid' ? (
              <p className="notice good"><b>+{result.reward} tokens</b> are in your wallet. Thanks for helping a fellow student!</p>
            ) : (
              <p className="notice warn"><Clock size={16} style={{ display: 'inline', verticalAlign: -3 }} aria-hidden="true" /> Thanks! Your reward is pending researcher review.</p>
            )}
            <a className="btn btn-ghost" href="#/">Find more questionnaires</a>
          </section>
        )}

        <div className="section"><Comments studyId={study.id} /></div>
      </div>
    </>
  )
}
