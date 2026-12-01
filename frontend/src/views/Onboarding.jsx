import { useApp } from '../app-context'
import { Step1Form, Step2Form } from '../components/ProfileForms'
import { go, takeNext } from '../router'
import { tourSeen } from '../components/Spotlight'

// First-run profile: Step 1 (5 required answers) then Step 2 (optional chips).
export default function Onboarding({ step = 1 }) {
  const { me, setUser, celebrate, startTour } = useApp()

  function finish(u) {
    go(takeNext() || '/')
    celebrate({
      amount: u.balance,
      title: `Welcome to Respondee, ${u.name.split(' ')[0]}!`,
      body: 'Your feed now shows questionnaires you qualify for. Answer one to earn more tokens.',
      primary: { label: 'See questionnaires for you', href: '#/' },
      after: tourSeen(u.id) ? undefined : startTour,
    })
  }

  return (
    <div className="center-page">
      <div className="auth-card">
        <a className="logo" href="#/welcome" style={{ padding: 0 }}>respondee</a>
        <div className="steps-bar">
          <div className="meter" aria-hidden="true"><i style={{ width: step === 1 ? '50%' : '100%' }} /></div>
          <span>Step {step} of 2</span>
        </div>
        {step === 1 ? (
          <>
            <div>
              <h1>Tell us about you</h1>
              <p className="muted">A few quick answers so we can show you questionnaires you qualify for. Finish them for your welcome gift.</p>
            </div>
            <Step1Form
              profile={me.profile}
              submitLabel="Continue"
              hint="Answer every question to continue."
              onSaved={(u) => setUser(u)}
            />
          </>
        ) : (
          <>
            <div>
              <h1>Help us match you</h1>
              <p className="muted">This is how questionnaires find you. Pick what fits; only your home city is optional.</p>
            </div>
            <Step2Form
              profile={me.profile}
              submitLabel="Finish"
              onSaved={(u) => { setUser(u); finish(u) }}
            />
          </>
        )}
      </div>
    </div>
  )
}
