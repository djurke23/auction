import { useEffect, useState, type CSSProperties } from 'react'
import { Award, Shield, MapPin, Gamepad2 } from 'lucide-react'
import { rank, reward, type Bidder } from './ranking'
import { modes, venues, settings, type Settings } from './rules'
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
        <small>+{p.gain} XP · Match bonus</small>
      )}
    </div>
  )
}

const skins = ['Original', 'Emerald', 'Ice', 'Crimson']
const masks = ['Unmasked', 'Domino', 'Visor']
const chars = ['Ghost', 'Vex', 'Mira', 'Gus']
export function Look({ value }: { value: number }) {
  const face = value % 4,
    mask = Math.floor(value / 4) % 3
  const style = {
    '--x': face % 2 ? '100%' : '0%',
    '--y': face > 1 ? '100%' : '0%',
    filter: [
      'none',
      'hue-rotate(102deg)',
      'hue-rotate(205deg) saturate(.78)',
      'hue-rotate(-38deg) saturate(1.6)',
    ][Math.floor(value / 12)],
  } as CSSProperties
  return (
    <div className="avatar" style={style} aria-hidden="true">
      {mask !== 0 && (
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
      )}
    </div>
  )
}
type Picker = { config: Settings; change: (s: Settings) => void; multi?: boolean }
export function ModePicker({ config, change, multi }: Picker) {
  return (
    <div className="setup-picks">
      <h4>
        <Gamepad2 /> Game mode
      </h4>
      <div>
        {modes.slice(0, multi ? 3 : 2).map((mode) => (
          <button
            type="button"
            key={mode}
            aria-pressed={mode === config.mode}
            onClick={() => change({ ...config, mode })}
          >
            {mode}
          </button>
        ))}
      </div>
      <p>
        {config.mode === 'Classic'
          ? 'Five rounds. Trade tricks between lots. The golden finale pays double or nothing.'
          : config.mode === 'Sudden Death'
            ? 'Unlimited cash. Two losses or a bomb knock you out. If everyone passes, a rotating seat buys for $100.'
            : 'Two friends, one wallet, different clues. Enable voice chat at the table.'}
      </p>
      <h4>
        <MapPin /> Venue
      </h4>
      <div>
        {venues.map((venue) => (
          <button
            type="button"
            key={venue}
            className={'pick-' + venue}
            aria-pressed={venue === config.venue}
            onClick={() => change({ ...config, venue })}
          >
            {venue}
          </button>
        ))}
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
}: Picker & {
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
        <Look value={look} />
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
      <ModePicker config={config} change={change} />
      <div className="duo-note">
        <Shield size={15} /> Mystery Duo is available in Multiplayer.
      </div>
      <ClipButton />
      <button className="primary w-full" onClick={done}>
        Done
      </button>
    </div>
  )
}
