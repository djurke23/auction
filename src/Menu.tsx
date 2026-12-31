import { useEffect, useState } from 'react'
import {
  BookOpen,
  Gift,
  Swords,
  Award,
  Box,
  ChevronLeft,
  ChevronRight,
  ChevronsRight,
  Info,
  Maximize,
  Minimize,
  Play,
  Settings,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react'
import { PlayerBar, type useAccount } from './Account'
import { Art, Equipment } from './Equipment'
import { money, tools } from './game'
import { audio } from './audio'

export type Panel =
  | 'Arena'
  | 'Reward vault'
  | 'Account'
  | 'Leaderboard'
  | 'Bidder Club'
  | 'Multiplayer'
  | 'How to play'
  | 'Settings'
  | 'About'
  | '3D Collection'
  | 'Leave auction?'

function Title() {
  return (
    <h1 className="wordmark" aria-label="Silent Auction">
      <svg viewBox="0 0 520 288" aria-hidden="true">
        <defs>
          <linearGradient id="ivory" x2="0" y2="1">
            <stop stopColor="#fffcf1" />
            <stop offset=".7" stopColor="#fff2da" />
            <stop offset="1" stopColor="#bdb1a2" />
          </linearGradient>
          <linearGradient id="gilt" x2=".15" y2="1">
            <stop stopColor="#fff18f" />
            <stop offset=".45" stopColor="#ffbf35" />
            <stop offset="1" stopColor="#e5660b" />
          </linearGradient>
          <pattern id="scratches" width="103" height="79" patternUnits="userSpaceOnUse">
            {Array.from({ length: 86 }, (_, i) => (
              <path
                key={i}
                fill="#180b04"
                opacity={(i % 5) * 0.13}
                d={`M${(i * i * 17) % 103} ${(i * 37) % 79}l${i % 7 === 1 ? 8 : 2} -1 -2 ${i % 3}Z`}
              />
            ))}
          </pattern>
        </defs>
        <g
          transform="translate(39,15) skewX(-9) rotate(-3 240 140)"
          fontFamily="Barlow Condensed"
          fontSize="176"
          fontWeight="900"
          letterSpacing="-3"
        >
          {['SILENT', 'AUCTION'].map((t, i) => (
            <g key={t} transform={`translate(${i ? 0 : 34},${i ? 250 : 119})`}>
              {[
                '#080810',
                i ? '#773509' : '#766558',
                i ? 'url(#gilt)' : 'url(#ivory)',
                'url(#scratches)',
              ].map((fill, j) => (
                <text
                  key={j}
                  textLength={i ? 482 : 412}
                  lengthAdjust="spacingAndGlyphs"
                  fill={fill}
                  stroke={j ? 'none' : '#090a0d'}
                  strokeWidth={14}
                  strokeLinejoin="round"
                  y={[8, 5, 0, 0][j]}
                >
                  {t}
                </text>
              ))}
            </g>
          ))}
        </g>
      </svg>
    </h1>
  )
}

export function Menu({
  mode,
  account,
  alerts,
  blocked,
  play,
  show,
  muted,
  toggle,
}: {
  account: ReturnType<typeof useAccount>
  mode: string
  alerts: number
  blocked: boolean
  play: () => void
  show: (m: Panel) => void
  muted: boolean
  toggle: () => void
}) {
  const [full, setFull] = useState(!!document.fullscreenElement)
  useEffect(() => {
    const change = () => setFull(!!document.fullscreenElement)
    document.addEventListener('fullscreenchange', change)
    return () => document.removeEventListener('fullscreenchange', change)
  }, [])
  return (
    <section className="lobby">
      <div className="cover-art" />
      <div className="cover-sparks" aria-hidden="true">
        {Array.from({ length: 46 }, (_, i) => (
          <i
            key={i}
            style={{
              left: ((i * 71) % 100) + '%',
              bottom: ((i * 31) % 53) + '%',
              animationDelay: -(i % 10) * 0.7 + 's',
              animationDuration: 5 + (i % 7) + 's',
            }}
          />
        ))}
      </div>
      <PlayerBar account={account} show={show} />
      <div className="lobby-utilities">
        <button className="icon" aria-label={muted ? 'Unmute' : 'Mute'} onClick={toggle}>
          {muted ? <VolumeX /> : <Volume2 />}
        </button>
        {document.fullscreenEnabled && (
          <button
            className="icon"
            aria-label={full ? 'Exit fullscreen' : 'Fullscreen'}
            onClick={() =>
              void (full ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(
                () => {},
              )
            }
          >
            {full ? <Minimize /> : <Maximize />}
          </button>
        )}
      </div>
      <div className="lobby-content">
        <Title />
        <div className="lobby-rule">
          <span />
          <i />
          <span />
        </div>
        <div className="lobby-options">
          <button className="primary launch" disabled={blocked} onClick={play}>
            <Play fill="currentColor" />
            {blocked ? 'Connecting…' : 'Play'}
            <ChevronsRight />
          </button>
          <button className="option friends" disabled={blocked} onClick={() => show('Multiplayer')}>
            <Users /> Multiplayer <span>2–4</span>
            <ChevronRight />
          </button>
          {import.meta.env.VITE_TABLE_API && (
            <div className="lobby-pair vault-links">
              <button className="option" onClick={() => show('Reward vault')}>
                <Gift />
                Vault & shop
              </button>
              <button className="option" onClick={() => show('Arena')}>
                <Swords />
                Arena {alerts > 0 && <strong>({alerts})</strong>}
              </button>
            </div>
          )}
          <button className="option club-link" onClick={() => show('Bidder Club')}>
            <Award />
            Bidder Club{' '}
            <small>
              {mode !== 'Classic'
                ? mode
                : account.profile
                  ? account.profile.coins + ' coins · ' + account.profile.xp + ' XP'
                  : 'Modes · Skins · XP'}
            </small>
          </button>
          <div className="lobby-pair guide-row">
            <button className="option guide" onClick={() => show('How to play')}>
              <BookOpen />
              How to play
              <ChevronRight />
            </button>
            <button className="option collection" onClick={() => show('3D Collection')}>
              <Box />
              3D Collection
              <ChevronRight />
            </button>
          </div>
          <div className="lobby-pair">
            <button className="option" onClick={() => show('Settings')}>
              <Settings />
              Settings
            </button>
            <button className="option" onClick={() => show('About')}>
              <Info />
              About
            </button>
          </div>
        </div>
      </div>
    </section>
  )
}

const lessons = ['Read the room', 'Inspect the crate', 'Make an offer', 'Count your profit']
export function Tutorial({ finish, menu }: { finish: () => void; menu: boolean }) {
  const [step, setStep] = useState(0),
    [selected, select] = useState(0),
    [price, bid] = useState(100)
  return (
    <div className="tutorial">
      <div className="steps">
        {lessons.map((name, i) => (
          <button
            key={i}
            onClick={() => setStep(i)}
            aria-label={name}
            aria-current={i === step ? 'step' : undefined}
          />
        ))}
      </div>
      <div key={step} className="lesson">
        <h4>
          {step + 1} / 4 · {lessons[step]}
        </h4>
        {step === 0 && (
          <>
            <div className="lesson-art">
              <Art index={1} />
              <span>?</span>
              <Art index={3} />
            </div>
            <p>You and three rivals start with $1,000 each. Finish five rounds with the highest net worth.</p>
            <p>
              Each bidder gets one clue. A ticking sound could be a watch or a bomb. Vex plays aggressively,
              Mira looks for bargains and Gus gambles. All three can bluff.
            </p>
          </>
        )}
        {step === 1 && (
          <>
            <p>
              Drag the crate to rotate it. Choose one tool before or during bidding. Try all three here for
              free.
            </p>
            <div className="demo-tools">
              {tools.map((tool, i) => (
                <button
                  key={tool}
                  aria-pressed={selected === i}
                  onClick={() => {
                    select(i)
                    audio.play(i === 2 ? 'tick' : 'scan')
                  }}
                >
                  <Equipment tool={tool} />
                  {tool}
                </button>
              ))}
            </div>
            <p>
              {
                [
                  'Flashlight gives you a one-second peek at the upper left of the item.',
                  'X-Ray Strip locks the view and exposes a horizontal slice until the reveal.',
                  'Stethoscope amplifies the sound and tells you if the crate is heavy, light or vibrating.',
                ][selected]
              }
            </p>
          </>
        )}
        {step === 2 && (
          <>
            <p>
              Open at $100. Each raise adds up to 1.2 seconds to the 10-second clock. The highest bidder buys
              the crate.
            </p>
            <div className="practice">
              <small>Practice bid</small>
              <strong>{money(price)}</strong>
              <button onClick={() => bid(price === 1000 ? 100 : Math.min(1000, price + 100))}>
                {price === 1000 ? 'Reset' : '+$100'}
              </button>
            </div>
            <p>
              All in offers your whole balance. Pass ends your bidding for the round. Once you lead, your bid
              stands.
            </p>
          </>
        )}
        {step === 3 && (
          <>
            <div className="lesson-art">
              <Art index={6} />
              <strong>{money(1200 - price)} profit</strong>
            </div>
            <p>
              Say you win a $1,200 gold bar for {money(price)}. You keep the difference. A negative item costs
              you extra.
            </p>
            <p>
              Between lots you can buy a trick. If you go broke in round three, you can borrow $500 and owe
              $850. The gold finale starts at half your wallet and pays double or nothing.
            </p>
          </>
        )}
      </div>
      <div className="lesson-nav">
        {step > 0 && (
          <button className="icon" aria-label="Previous step" onClick={() => setStep(step - 1)}>
            <ChevronLeft />
          </button>
        )}
        <button className="primary" onClick={() => (step === 3 ? finish() : setStep(step + 1))}>
          {step === 3 ? (menu ? 'Play' : 'Back to game') : 'Next'}
          <ChevronRight />
        </button>
      </div>
    </div>
  )
}
