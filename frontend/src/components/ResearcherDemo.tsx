import { Count, Stage, States, Window, type Act } from '../stageshow/kit'
import './researcher-demo.css'

// "How it works": a researcher says who they need in plain words, AI turns it into
// criteria, they publish, and answers from students who fit start arriving.
// Beats: typing (context) → Interpret with AI (action) → chips land → Publish →
// the responses card rolls to 12 (payoff, held). Plays once in view; the poster is the payoff.

const CRITERIA = ['BSIT', '3rd year', 'Age 19–22', 'Working student']
const TEXT = '3rd-year IT students aged 19 to 22 who work part-time'

type S = { text: string; typing: boolean; ai: 'go' | 'reading' | 'ready'; chips: number; published: boolean; card: boolean; responses: number }

const START: S = { text: '', typing: false, ai: 'go', chips: 0, published: false, card: false, responses: 0 }
const POSTER: S = { text: TEXT, typing: false, ai: 'ready', chips: CRITERIA.length, published: true, card: true, responses: 12 }
const REST = { wide: { x: 500, y: 380 }, compact: { x: 300, y: 470 } }

async function script(a: Act<S>) {
  await a.wait(700)
  await a.click('field')
  await a.set({ typing: true })
  await a.type('text', TEXT, { interval: 38 })
  await a.set({ typing: false })
  await a.wait(250)
  a.mark('ai')
  await a.click('ai')
  await a.set({ ai: 'reading' })
  await a.wait(750)
  await a.set({ ai: 'ready' })
  for (let i = 1; i <= CRITERIA.length; i++) {
    await a.set({ chips: i })
    await a.wait(110)
  }
  await a.wait(650)
  a.mark('publish')
  await a.click('publish')
  await a.set({ published: true })
  await a.wait(450)
  await a.set({ card: true })
  await a.wait(350)
  await a.set({ responses: 12 })
  await a.move(REST)
}

export default function ResearcherDemo() {
  return (
    <Stage<S>
      width={560}
      height={420}
      compact={{ below: 560, width: 350, height: 500 }}
      initial={START}
      poster={POSTER}
      script={script}
      play="once"
      cursor={{ at: REST }}
      className="rq"
    >
      {(s, _rect, layout) => (
        <>
          <Window className="rq-window" style={{ width: layout === 'compact' ? 334 : 470 }}>
            <div className="rq-body">
              <div className="rq-kicker">New questionnaire</div>
              <div className="rq-title">Who can answer</div>
              <div className="rq-field" data-target="field" data-focus={s.typing || undefined}>
                {s.text || <span className="rq-placeholder">Describe your respondents in plain words</span>}
                {s.typing && <span className="rq-caret" />}
              </div>
              <span className="rq-ai" data-target="ai" data-state={s.ai}>
                <States value={s.ai} states={{ go: <>Interpret with AI</>, reading: <>Reading…</>, ready: <>Criteria ready</> }} />
              </span>
              <div className="rq-chips">
                {CRITERIA.map((c, i) => <span key={c} className="rq-chip" data-show={s.chips > i || undefined}>{c}</span>)}
              </div>
              <div className="rq-foot">
                <span className="rq-budget">Budget <b>20 tokens</b></span>
                <span className="rq-publish" data-target="publish" data-done={s.published || undefined}>
                  <States value={s.published ? 'done' : 'go'} states={{ go: <>Publish</>, done: <>Published</> }} />
                </span>
              </div>
            </div>
          </Window>

          <div className="rq-card" data-show={s.card || undefined}>
            <span className="rq-card__label">Responses</span>
            <span className="rq-card__row"><b className="num"><Count value={s.responses} /></b> of 30</span>
            <span className="rq-meter"><i style={{ width: `${(s.responses / 30) * 100}%` }} /></span>
            <span className="rq-card__note">Only students who fit can answer</span>
          </div>
        </>
      )}
    </Stage>
  )
}
