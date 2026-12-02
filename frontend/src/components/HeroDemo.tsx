import { Avatar, Bar, Count, Fly, Phone, Stage, States, type Act, type Rect } from '../stageshow/kit'
import './hero-demo.css'

// Landing hero: a student answers a study from the feed and earns tokens.
// Beats: the post (context) → Participate opens the question sheet → a rating
// and Submit (action) → the slot meter ticks to 25 and +2 flies to the wallet
// (payoff, held). Plays once in view; the poster is the payoff.
// Real strings: name, caption, title, "of 30 answered", "+2 tokens",
// Participate/Answered, the question, Submit, the wallet. Everything else is bars.

type S = {
  sheet: boolean
  pick: number | null
  answered: boolean
  count: number
  fly: null | { from: Rect; to: Rect; go: boolean }
  landed: boolean
  walletIn: boolean
  wallet: number
}

const START: S = { sheet: false, pick: null, answered: false, count: 24, fly: null, landed: false, walletIn: false, wallet: 20 }
const POSTER: S = { sheet: false, pick: 4, answered: true, count: 25, fly: null, landed: true, walletIn: true, wallet: 22 }
const REST = { wide: { x: 360, y: 430 }, compact: { x: 260, y: 470 } }

async function script(a: Act<S>) {
  await a.wait(900)
  a.mark('participate')
  await a.click('participate')
  await a.set({ sheet: true })
  await a.wait(900)
  await a.click('opt-4')
  await a.set({ pick: 4 })
  await a.wait(500)
  a.mark('submit')
  await a.click('submit')
  await a.set({ sheet: false })
  await a.wait(350)
  await a.set({ answered: true, count: 25 })
  await a.wait(500)
  a.mark('pay')
  await a.set({ walletIn: true })
  await a.wait(450)
  await a.set({ fly: { from: a.rect('reward'), to: a.rect('landing'), go: false } })
  await a.wait(260)
  await a.set((st) => ({ fly: { ...st.fly!, go: true } }))
  await a.wait(820)
  await a.set({ fly: null, landed: true, walletIn: true, wallet: 22 })
  await a.move(REST)
}

export default function HeroDemo() {
  return (
    <Stage<S>
      width={500}
      height={460}
      compact={{ below: 480, width: 350, height: 500 }}
      initial={START}
      poster={POSTER}
      script={script}
      play="once"
      cursor={{ at: REST, style: 'touch' }}
      className="rd"
    >
      {(s, rect, layout) => (
        <>
          <Phone width={layout === 'compact' ? 318 : 340} className="rd-phone">
            <div className="rd-screen">
              <div className="rd-top">
                <span className="rd-word">respondee</span>
                <Bar w={28} h={28} r={14} tone={2} />
              </div>
              <div className="rd-tabs">
                <span className="rd-tab" data-on>For you</span>
                <Bar w={52} h={7} tone={2} />
                <Bar w={40} h={7} tone={2} />
              </div>

              <div className="rd-post">
                <Avatar name="Maiki Kin Tos" size={36} />
                <div className="rd-post__body">
                  <div className="rd-post__head">
                    <span className="rd-name">Maiki Kin Tos</span>
                    <Bar w={44} h={6} tone={2} />
                  </div>
                  <div className="rd-caption">Need 6 more IT folks for my research!</div>
                  <div className="rd-card">
                    <Bar w={64} h={14} r={7} tone={1} />
                    <div className="rd-card__title">Social media and study habits</div>
                    <Bar w={150} h={6} tone={2} />
                    <div className="rd-meter"><i style={{ width: `${(s.count / 30) * 100}%` }} /></div>
                    <div className="rd-card__row">
                      <span className="rd-count"><Count value={s.count} /> of 30 answered</span>
                      <span className="rd-reward" data-target="reward" data-gone={s.fly || s.landed ? true : undefined}>+2 tokens</span>
                    </div>
                    <span className="rd-btn" data-target="participate" data-done={s.answered || undefined}>
                      <States value={s.answered ? 'done' : 'go'} states={{ go: <>Participate</>, done: <>Answered</> }} />
                    </span>
                  </div>
                  <div className="rd-actions">
                    <Bar w={30} h={8} tone={2} />
                    <Bar w={30} h={8} tone={2} />
                    <Bar w={44} h={8} tone={2} />
                  </div>
                </div>
              </div>

              <div className="rd-post rd-post--quiet">
                <Avatar size={36} />
                <div className="rd-post__body">
                  <Bar w={110} h={7} tone={2} />
                  <Bar w={200} h={7} tone={2} style={{ marginTop: 10 }} />
                  <div className="rd-card rd-card--ghost" />
                </div>
              </div>

              <div className="rd-scrim" data-show={s.sheet || undefined} />
              <div className="rd-sheet" data-show={s.sheet || undefined}>
                <span className="rd-grab" />
                <div className="rd-q">I check social media while studying.</div>
                <div className="rd-likert">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <span key={n} className="rd-opt" data-target={`opt-${n}`} data-on={s.pick === n || undefined}>{n}</span>
                  ))}
                </div>
                <div className="rd-ends"><span>Disagree</span><span>Agree</span></div>
                <span className="rd-submit" data-target="submit">Submit</span>
              </div>
            </div>
          </Phone>

          <div className="rd-wallet" data-show={s.walletIn || undefined}>
            <span className="rd-wallet__label">Wallet</span>
            <span className="rd-wallet__row">
              <span className="rd-wallet__amt num"><Count value={s.wallet} /></span>
              <span className="rd-wallet__unit">tokens</span>
            </span>
            <span className="rd-reward rd-reward--landed" data-target="landing" data-show={s.landed || undefined}>+2 tokens</span>
          </div>

          {s.fly && (
            <Fly from={s.fly.from} to={s.fly.to} go={s.fly.go} held duration={780}>
              <span className="rd-reward">+2 tokens</span>
            </Fly>
          )}
        </>
      )}
    </Stage>
  )
}
