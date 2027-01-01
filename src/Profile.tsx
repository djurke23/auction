import { useEffect, useState, type CSSProperties } from 'react'
import { Stage } from './Stage'
import { capacity, sixth } from './rules'
import { styles } from './rewards'
import { Award, MapPin, Gamepad2, Users, Play, Check } from 'lucide-react'
import { rank, reward, type Bidder } from './ranking'
import { Art } from './Equipment'
import {
  descriptions,
  modes,
  venues,
  settings,
  needsFriends,
  type Mode,
  type Venue,
  type Settings,
} from './rules'
import { money, type State } from './game'
import { ClipButton } from './Replay'

function read<T>(key: string, fallback: T): T {
  try {
    return JSON.parse(localStorage.getItem('auction.' + key) ?? 'null') ?? fallback
  } catch {
    return fallback
  }
}
export function save(key: string, value: unknown) {
  try {
    localStorage.setItem('auction.' + key, JSON.stringify(value))
  } catch {}
}
export const readSetup = () => settings(read('setup', {}))
const empty = { games: 0, wins: 0, xp: 0, best: 0, won: 0, last: '', round: 0, gain: 0 }
export const stats = () => read('stats', empty)

export function award(s: State) {
  if (!s.opened) return
  const p = stats()
  const final = s.phase === 'GAME_OVER'
  const id = s.match + '-' + s.round
  if (final && p.last === s.match) return
  if (!final && p.round === s.round && read('lot', '') === id) return
  const r = reward(s, 0)
  if (!final) save('lot', id)
  save('stats', {
    ...p,
    gain: r.gain,
    xp: p.xp + r.gain,
    games: p.games + r.games,
    wins: p.wins + r.wins,
    best: Math.max(p.best, r.best),
    won: p.won + r.won,
    last: final ? s.match : p.last,
    round: s.round,
  })
}
export function Progress({ full = false, profile }: { full?: boolean; profile?: Bidder | null }) {
  const [local, set] = useState(stats)
  const p = profile ?? local
  useEffect(() => {
    const t = setTimeout(() => set(stats()), 120)
    return () => clearTimeout(t)
  }, [])

  return (
    <div className="progression">
      <div>
        <Award size={21} />
        <b>{rank(p.xp)}</b>
        <span>{p.xp} XP</span>
      </div>
      <div className="xp-track">
        <i style={{ width: (p.xp % 200) / 2 + '%' }} />
      </div>
      {full ? (
        <div className="stats-grid">
          {['Games', 'Wins', 'Lots won', 'Best profit'].map((v, i) => (
            <div key={v}>
              <b>{[p.games, p.wins, p.won, money(p.best)][i]}</b>
              <small>{v}</small>
            </div>
          ))}
        </div>
      ) : (
        <small>
          +{p.gain} XP · Match bonus{profile ? ' · ' + profile.coins + ' coins' : ''}
        </small>
      )}
    </div>
  )
}

const skins = ['Original', 'Emerald', 'Ice', 'Crimson']
const masks = ['Unmasked', 'Domino', 'Visor']
const chars = ['Ghost', 'Vex', 'Mira', 'Gus']
export function Look({ value }: { value: number }) {
  const special = Math.floor(value / 48)
  value = value % 48
  const cosmetic = styles[special] ?? styles[0]
  const face = value % 4,
    mask = Math.floor(value / 4) % 3
  const style = {
    '--x': face % 2 ? '100%' : '0%',
    '--y': face > 1 ? '100%' : '0%',
    '--glow': cosmetic[2],
    filter:
      special === 11
        ? 'sepia(1) saturate(4) hue-rotate(-24deg)'
        : special === 2
          ? 'hue-rotate(175deg) brightness(1.35)'
          : special === 5
            ? 'hue-rotate(65deg) saturate(1.9)'
            : special === 7
              ? 'hue-rotate(270deg) saturate(2)'
              : [
                  'none',
                  'hue-rotate(102deg)',
                  'hue-rotate(205deg) saturate(.78)',
                  'hue-rotate(-38deg) saturate(1.6)',
                ][Math.floor(value / 12)],
  } as CSSProperties
  return (
    <div
      className={'avatar style-' + special + (cosmetic[1] === 'Aura' ? ' has-aura' : '')}
      style={style}
      aria-hidden="true"
    >
      {cosmetic[1] === 'Mask' ? (
        <svg viewBox="0 0 60 60" stroke={cosmetic[2]} strokeWidth="1.6" fill="#16111f">
          <path
            d={
              special === 12
                ? 'M4 13 22 22 30 4 38 22 56 13 50 40 30 55 10 40Z'
                : special === 1
                  ? 'M4 8 19 19 30 15 41 19 56 8 49 34 30 51 11 34Z'
                  : special === 4
                    ? 'M4 24 8 8 22 22 30 7 38 22 52 8 56 24 49 39 30 46 11 39Z'
                    : 'M3 19 16 14 30 20 44 14 57 19 53 32 43 38 39 49 30 43 21 49 17 38 7 32Z'
            }
          />
          <path
            fill={cosmetic[2]}
            d="M10 23 25 29 21 32 14 30ZM50 23 35 29 39 32 46 30ZM25 38 30 36 35 38 30 41Z"
          />
        </svg>
      ) : (
        mask !== 0 && (
          <svg viewBox="0 0 60 60">
            {mask === 1 ? (
              <path
                fill="#170e29"
                stroke="#ffc052"
                fillRule="evenodd"
                d="M5 21L28 26 55 21 51 34 36 37 30 33 24 37 9 34ZM12 27L25 29 23 32 14 31ZM48 27L35 29 37 32 46 31Z"
              />
            ) : (
              <>
                <path fill="#11233e" stroke="#9affff" d="M6 24H54L51 34 34 35 30 31 26 35 9 34Z" />
                <path stroke="#4efffd" strokeWidth="3" d="M11 28H49" />
              </>
            )}
          </svg>
        )
      )}
    </div>
  )
}
const groups: Record<string, Mode[]> = {
  'Season 6': [...sixth],
  Classic: ['Classic', 'Storage Wars', 'Storage Wars 2.0', 'Millionaire', 'Night Shift'],
  Party: [
    'The Mole',
    'Deal or Steal',
    'Secret Roles',
    'Trust Issues',
    'King of the Table',
    'Traitor',
    'Impostor',
    'Dictator',
  ],
  Chaos: [
    'Absolute Chaos',
    'Chaos Mode',
    'Hot Potato',
    'Body Swap',
    'Russian Roulette',
    'Russian Auction',
    'Gift of Death',
    'Fake or Real',
  ],
  'Co-op': ['Bank Heist', 'Mystery Duo', 'Team Battle', 'Boss Auction'],
  Competitive: ['1v1 Duel', 'Sudden Death', 'Jackpot', 'Debt Simulator', 'Endless Auction'],
  Custom: [
    'Classic',
    'Storage Wars 2.0',
    'The Mole',
    'Absolute Chaos',
    'Hot Potato',
    'Chaos Mode',
    'Jackpot',
    'Trust Issues',
    'Secret Roles',
  ],
}
const modeArt: Record<Mode, number> = {
  'The Mole': 17,
  'Deal or Steal': 11,
  'Russian Auction': 3,
  'Bank Heist': 6,
  Dictator: 0,
  'Debt Simulator': 9,
  'Gift of Death': 8,
  'Body Swap': 16,
  '1v1 Duel': 23,
  'Absolute Chaos': 5,
  'Storage Wars 2.0': 15,
  'Secret Roles': 17,
  'Hot Potato': 3,
  'Trust Issues': 16,
  'Fake or Real': 9,
  Jackpot: 6,
  'Chaos Mode': 5,
  'King of the Table': 13,
  Classic: 23,
  'Storage Wars': 11,
  'Russian Roulette': 3,
  Millionaire: 19,
  'Team Battle': 22,
  'Endless Auction': 1,
  'Boss Auction': 0,
  Impostor: 4,
  'Sudden Death': 8,
  'Mystery Duo': 21,
  'Night Shift': 20,
  Traitor: 7,
}

type Choice = { mode: Mode | null; venue: Venue }
export function ModePicker({
  config,
  change,
  full = false,
  onCategory,
}: {
  config: Choice
  change: (choice: { mode: Mode; venue: Venue }) => void
  full?: boolean
  onCategory?: (label: string) => void
}) {
  const [venue, setVenue] = useState(config.venue)
  const mode = config.mode
  const [group, filter] = useState(mode ? Object.values(groups).findIndex((list) => list.includes(mode)) : 0)
  const [step, tip] = useState(0)
  const offline = location.protocol === 'file:'
  return (
    <div className="setup-picks">
      {!full && (
        <h4>
          <Gamepad2 /> Game mode
        </h4>
      )}
      <section className="six-tabs">
        {Object.keys(groups)
          .filter((l) => l !== 'Custom' || (full && !offline))
          .map((label, i) => (
            <button
              key={label}
              type="button"
              aria-pressed={i === group}
              onClick={() => {
                if (i !== group) {
                  filter(i)
                  onCategory?.(label)
                }
              }}
            >
              {label}
            </button>
          ))}
      </section>
      <div className="modes6" role="group" aria-label="Game mode">
        {Object.values(groups)
          [group].filter((m) => !offline || !needsFriends(m))
          .map((m) => (
            <button
              type="button"
              key={m}
              aria-pressed={m === mode}
              aria-label={m}
              onClick={() => {
                tip(0)
                change({ mode: m, venue })
              }}
            >
              {full && (
                <>
                  <Art index={modeArt[m]} />
                  {needsFriends(m) && <Users className="friends-only" aria-label="Multiplayer only" />}
                  {mode === m && <Check className="mode-check" aria-hidden />}
                </>
              )}
              {m}
            </button>
          ))}
      </div>
      {full && (
        <div className="demowrap6">
          <div className="stage demo6">
            <Stage
              key={venue}
              players={[0, 1]}
              index={-1}
              venue={venue}
              round={6}
              price={0}
              tool={null}
              scanning={false}
              opening={false}
              opened={false}
              paused={false}
              reduced={read('motion', false)}
              urgent={false}
              color="#feb344"
              tier={mode ? modeArt[mode] % 5 : 0}
              storage={mode?.startsWith('Storage Wars')}
            />
          </div>
          <b>
            {venue}
            {mode
              ? ' · ' +
                (capacity(mode) === 2 ? '2' : '2–' + capacity(mode)) +
                ' · ' +
                (mode === '1v1 Duel' ? '2' : mode === 'Endless Auction' ? '∞' : '3–6') +
                ' min'
              : ''}
          </b>
        </div>
      )}
      <p aria-live="polite">
        {mode ? (
          <>
            <b>
              {mode} · {needsFriends(mode) ? 'Multiplayer only · ' : ''}
            </b>
            {descriptions[mode]}
          </>
        ) : (
          <>
            {Object.keys(groups)[group] === 'Custom'
              ? 'Choose a mode, then set house rules when hosting.'
              : 'Choose a mode to see its rules.'}
            {!offline && (
              <>
                {' '}
                <Users aria-hidden size={15} /> marks modes that require friends.
              </>
            )}
          </>
        )}
      </p>
      <h4>
        <MapPin /> Venue
      </h4>
      <div className="venues6" role="group" aria-label="Venue">
        {venues.map((v) => (
          <button
            type="button"
            key={v}
            className={'pick-' + v}
            aria-pressed={v === venue}
            onClick={() => {
              setVenue(v)
              if (mode) change({ mode, venue: v })
            }}
          >
            {v}
          </button>
        ))}
      </div>
      {mode && (
        <details className="brief6">
          <summary>How to play · {mode}</summary>
          <p>
            {step + 1}/3 ·{' '}
            {
              [
                descriptions[mode],
                needsFriends(mode)
                  ? 'Host a room and share the code. Use Party for your role and private actions.'
                  : 'Use one tool and compare the clue with the bids.',
                'Raise or pass. Check the reveal and final balance.',
              ][step]
            }
          </p>
          <button type="button" onClick={() => tip((step + 1) % 3)}>
            Next
          </button>
        </details>
      )}
    </div>
  )
}
export function PlaySetup({
  config,
  solo,
  host,
  blocked,
}: {
  config: Settings
  solo: (choice: Settings) => void
  host: (choice: Settings) => void
  blocked: boolean
}) {
  const [choice, select] = useState<Settings | null>(null)
  const [custom, setCustom] = useState(false)
  const friends = custom || needsFriends(choice?.mode)
  return (
    <div className="play-setup">
      <ModePicker
        full
        onCategory={(label) => {
          setCustom(label === 'Custom')
          select(null)
        }}
        config={choice ?? { mode: null, venue: config.venue }}
        change={(next) => select({ ...config, ...next })}
      />
      <div className="play-options">
        {!friends && (
          <button className="primary" disabled={!choice || blocked} onClick={() => choice && solo(choice)}>
            <Play size={18} fill="currentColor" />
            Play solo
          </button>
        )}
        {location.protocol !== 'file:' && (
          <button
            className={friends ? 'primary' : 'host-option'}
            disabled={!choice || blocked}
            onClick={() => choice && host(choice)}
          >
            <Users size={20} />
            Host room
          </button>
        )}
      </div>
    </div>
  )
}
export function Club({
  config,
  change,
  done,
  profile,
  busy,
  error,
  account,
}: {
  config: Settings
  change: (s: Settings) => void
  done: () => void
  profile: Bidder | null
  busy: boolean
  error: string
  account?: () => void
}) {
  const { look } = config
  return (
    <div className="club">
      {account && (
        <button className="club-online" onClick={account}>
          {error
            ? 'Sync failed · Check account'
            : busy
              ? 'Syncing…'
              : profile
                ? profile.handle + ' · Online · ' + (profile.place ? '#' + profile.place : 'Unranked')
                : 'Guest · Sign in to sync'}
        </button>
      )}
      <Progress full profile={profile} />
      <div className="custom">
        <Look value={look + 48 * (profile?.style ?? 0)} />
        <div>
          {[chars, masks, skins].map((options, i) => {
            const factor = [1, 4, 12][i],
              index = Math.floor(look / factor) % options.length
            return (
              <select
                disabled={busy}
                aria-label={['Avatar', 'Mask', 'Skin'][i]}
                key={i}
                value={index}
                onChange={(e) => change({ ...config, look: look + (+e.target.value - index) * factor })}
              >
                {options.map((option, j) => (
                  <option key={option} value={j}>
                    {option}
                  </option>
                ))}
              </select>
            )
          })}
        </div>
      </div>
      <ClipButton />
      <button className="primary w-full" onClick={done}>
        Done
      </button>
    </div>
  )
}
