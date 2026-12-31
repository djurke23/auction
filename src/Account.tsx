import { useCallback, useEffect, useRef, useState } from 'react'
import {
  Cloud,
  CloudOff,
  LogOut,
  RefreshCw,
  Search,
  Smartphone,
  Star,
  Trophy,
  UserRound,
  Users,
} from 'lucide-react'
import { Look, Progress } from './Profile'
import { money } from './game'
import { metrics, rank, type Account, type Bidder, type Ranked, type Metric } from './ranking'
import type { Panel } from './Menu'
import './account.css'

const hosted = Boolean(import.meta.env.VITE_TABLE_API) && location.protocol !== 'file:'
const app = !!(window as Window & { webkit?: { messageHandlers?: { shareClip?: unknown } } }).webkit
  ?.messageHandlers?.shareClip
const guest: Account = { signed: false, linked: false, profile: null }
export async function api<T>(action: string, fields: Record<string, unknown> = {}): Promise<T> {
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), 8500)
  try {
    const r = await fetch('/api/account', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action, ...fields }),
      signal: ctrl.signal,
    })
    const data = await r.json()
    if (!r.ok || data.error) throw new Error(data.error || 'Try again.')
    return data
  } finally {
    clearTimeout(timer)
  }
}
function reason(e: unknown) {
  return e instanceof Error && e.name === 'Error'
    ? e.message
    : 'Could not reach the auction server. Try again.'
}

export function useAccount() {
  const [session, set] = useState(guest)
  const [busy, wait] = useState(hosted)
  const [error, fail] = useState('')
  const version = useRef(0)
  const request = useCallback(async (action = 'me', fields: Record<string, unknown> = {}, silent = false) => {
    if (!hosted) return
    const n = ++version.current
    if (!silent) wait(true)
    fail('')
    try {
      const data = await api<Account>(action, fields)
      if (n === version.current) set(data)
    } catch (e) {
      if (n === version.current) fail(reason(e))
    } finally {
      if (n === version.current) wait(false)
    }
  }, [])
  useEffect(() => {
    void request()
  }, [request])
  return { ...session, busy, error, request }
}
type Online = ReturnType<typeof useAccount>
type Show = (panel: Panel) => void
export function PlayerBar({ account: a, show }: { account: Online; show: Show }) {
  const p = a.profile
  if (!hosted) return null
  return (
    <div className="player-bar">
      <button className="player-id" data-banner={p?.banner} onClick={() => show('Account')}>
        {p ? <Look value={p.look + 48 * (p.style ?? 0)} /> : a.error ? <CloudOff /> : <UserRound />}
        <span>
          <b>
            {p?.handle ??
              (a.busy
                ? 'Connecting…'
                : a.error
                  ? 'Retry sync'
                  : a.signed
                    ? 'Create profile'
                    : app
                      ? 'Link device'
                      : 'Sign in')}
          </b>
          <small>{p ? rank(p.xp) : 'Online account'}</small>
        </span>
      </button>
      <button className="ladder-link" onClick={() => show('Leaderboard')}>
        <Trophy size={19} />
        Leaderboard
      </button>
    </div>
  )
}

export function AccountPanel({ account: a, show, look }: { account: Online; show: Show; look: number }) {
  const [name, rename] = useState('')
  const [code, enter] = useState('')
  const [secret, display] = useState('')
  const [busy, wait] = useState(false)
  const [error, fail] = useState('')
  const [notice, note] = useState('')
  const p = a.profile
  async function device(action: string) {
    wait(true)
    fail('')
    note('')
    display('')
    try {
      const data = await api<{ code?: string }>(action, { code })
      if (action === 'pair') display(data.code!)
      else if (action === 'revoke') note('All linked devices disconnected.')
      else location.replace('/?' + returnTo)
    } catch (e) {
      fail(reason(e))
    } finally {
      wait(false)
    }
  }
  const exit = a.linked ? (
    <button className="home-link" disabled={busy} onClick={() => device('unlink')}>
      <LogOut size={17} />
      Unlink this device
    </button>
  ) : (
    <a className="home-link" target="_top" href="/signout-with-chatgpt?return_to=%2F">
      <LogOut size={17} />
      Sign out
    </a>
  )
  if (!hosted) return <p>Accounts are available in the online game.</p>
  const returnTo = new URLSearchParams()
  const room = new URLSearchParams(location.search).get('room')
  if (room && /^[a-z0-9]{6}$/i.test(room)) returnTo.set('room', room)
  returnTo.set('account', '1')
  return (
    <div className="account network">
      {(error || a.error) && (
        <div role="alert" className="sync-error">
          {error || a.error} {a.error && <button onClick={() => a.request()}>Refresh</button>}
        </div>
      )}
      {p ? (
        <>
          <div className="account-card">
            <Look value={p.look + 48 * (p.style ?? 0)} />
            <div>
              <strong>{p.handle}</strong>
              <span>
                <Cloud size={16} />
                {a.error
                  ? 'Sync interrupted'
                  : a.busy
                    ? 'Saving…'
                    : a.linked
                      ? 'Linked device'
                      : 'Saved online'}
              </span>
            </div>
            <b>{p.place ? '#' + p.place : 'Unranked'}</b>
          </div>
          <Progress full profile={p} />
          <div className="account-links">
            <button onClick={() => show('Bidder Club')}>Edit outfit</button>
            <button onClick={() => show('Leaderboard')}>
              <Trophy size={16} />
              Leaderboard
            </button>
          </div>
          <p>
            Solo and multiplayer earn global XP. Only your latest table counts. Ranked clocks keep running in
            menus.
          </p>
          {!a.linked && (
            <details>
              <summary>
                <Smartphone size={17} />
                Link the iPhone app
              </summary>
              <p>
                Open Account in the app and enter your private code within 5 minutes. It grants 30 days of
                access to this game profile. Never share it.
              </p>
              {secret && <output className="device-code">{secret.match(/.{4}/g)?.join(' ')}</output>}
              <div className="account-links">
                <button disabled={busy} onClick={() => device('pair')}>
                  {secret ? 'New code' : 'Get code'}
                </button>
                <button disabled={busy} onClick={() => device('revoke')}>
                  Unlink all
                </button>
              </div>
              <div role="status">{notice}</div>
            </details>
          )}
          {exit}
        </>
      ) : a.busy ? (
        <p role="status">Connecting to the auction house…</p>
      ) : a.signed ? (
        <form
          onSubmit={(e) => {
            e.preventDefault()
            void a.request('register', { handle: name.trim(), look })
          }}
        >
          <div className="account-card">
            <Look value={look} />
            <strong>Claim your name</strong>
          </div>
          <label>
            Public bidder name
            <input
              required
              autoComplete="off"
              autoCapitalize="none"
              minLength={3}
              maxLength={12}
              pattern="[A-Za-z0-9_]{3,12}"
              placeholder="e.g. NightOwl"
              value={name}
              onChange={(e) => rename(e.target.value)}
            />
          </label>
          <p>
            Choose a permanent name with 3–12 letters, numbers or underscores. Your name, outfit and results
            appear on the public leaderboard.
          </p>
          <p>You keep your outfit. Ranked XP starts at zero. Guest progress stays on this device.</p>
          <button className="primary w-full">Create profile</button>
          {exit}
        </form>
      ) : (
        <>
          <div className="account-card">
            <Look value={look} />
            <div>
              <strong>Take your seat</strong>
              <span>One profile across devices</span>
            </div>
          </div>
          <p>Save your rank, XP, outfit and stats online. Star friends to compare your results.</p>
          {!app && (
            <a
              target="_top"
              href={'/signin-with-chatgpt?return_to=' + encodeURIComponent('/?' + returnTo)}
              className="primary w-full"
            >
              <Cloud size={20} />
              Sign in with ChatGPT
            </a>
          )}
          {app && (
            <p>
              In Safari, open <b>{location.host}</b>, sign in, then choose Account → Link the iPhone app → Get
              code.
            </p>
          )}
          <details open={app}>
            <summary>
              <Smartphone size={18} />
              Enter a device code
            </summary>
            <form
              onSubmit={(e) => {
                e.preventDefault()
                void device('link')
              }}
            >
              <label>
                Private code
                <input
                  required
                  autoComplete="off"
                  autoCapitalize="characters"
                  placeholder="XXXX XXXX XXXX XXXX"
                  value={code}
                  onChange={(e) => enter(e.target.value.toUpperCase())}
                  maxLength={19}
                />
              </label>
              <button disabled={busy || code.replace(/[ -]/g, '').length !== 16} className="primary w-full">
                Link device
              </button>
            </form>
          </details>
          <p>You can also play as a guest. Guest progress stays on this device.</p>
        </>
      )}
    </div>
  )
}

export function Leaderboard({ profile, show }: { profile: Bidder | null; show: Show }) {
  const [friends, filter] = useState(false)
  const [metric, sort] = useState<Metric>('xp')
  const [q, search] = useState('')
  const [rev, refresh] = useState(0)
  const [rows, fill] = useState<Ranked[]>([])
  const [error, fail] = useState('')
  const [loading, load] = useState(true)
  const [saving, wait] = useState(false)
  useEffect(() => {
    let alive = true
    load(true)
    fail('')
    const id = setTimeout(
      () => {
        api<{ rows: Ranked[] }>('board', { q, metric, friends })
          .then((data) => {
            if (alive) fill(data.rows)
          })
          .catch((e) => {
            if (alive) fail(reason(e))
          })
          .finally(() => {
            if (alive) load(false)
          })
      },
      q ? 220 : 0,
    )
    return () => {
      alive = false
      clearTimeout(id)
    }
  }, [friends, metric, q, rev])
  async function star(player: Ranked) {
    wait(true)
    try {
      await api('star', { handle: player.handle, on: !player.starred })
      refresh((n) => n + 1)
    } catch (e) {
      fail(reason(e))
    } finally {
      wait(false)
    }
  }
  function row(p: Ranked) {
    return (
      <div key={p.handle} className={'ladder-row ' + (p.mine ? 'self' : '')} data-place={p.place}>
        <b>#{p.place}</b>
        <Look value={p.look + 48 * (p.style ?? 0)} />
        <div>
          <strong>{p.handle}</strong>
          <small>{rank(p.xp)}</small>
        </div>
        <div className="ladder-value">
          <strong>
            {metric === 'best'
              ? money(p.best)
              : (p[metric] ?? 1200).toLocaleString('en-US') + ' ' + metrics[metric]}
          </strong>
          <small>
            {p.wins}W · {p.games} played
          </small>
        </div>
        {p.mine ? (
          <span>You</span>
        ) : (
          <button
            aria-label={(p.starred ? 'Unstar ' : 'Star ') + p.handle}
            aria-pressed={!!p.starred}
            disabled={saving}
            onClick={() => (profile ? star(p) : show('Account'))}
          >
            <Star size={19} fill={p.starred ? 'currentColor' : 'none'} />
          </button>
        )}
      </div>
    )
  }
  const me = rows.find((p) => p.mine)
  const others = rows.filter((p) => !p.mine)
  return (
    <div className="leaderboard network">
      <div className="switcher">
        <button
          aria-pressed={!friends}
          onClick={() => {
            filter(false)
            search('')
          }}
        >
          <Trophy />
          Global
        </button>
        <button
          aria-pressed={friends}
          onClick={() => {
            if (!profile) return show('Account')
            filter(true)
            search('')
          }}
        >
          <Users />
          Friends
        </button>
      </div>
      <div className="ladder-controls">
        <div>
          <Search size={17} />
          <input
            aria-label="Find bidder"
            placeholder="Find bidder"
            type="search"
            value={q}
            maxLength={12}
            onChange={(e) => search(e.target.value)}
          />
        </div>
        <select aria-label="Rank by" value={metric} onChange={(e) => sort(e.target.value as Metric)}>
          {Object.entries(metrics).map(([id, label]) => (
            <option value={id} key={id}>
              {label}
            </option>
          ))}
        </select>
        <button aria-label="Refresh leaderboard" onClick={() => refresh((v) => v + 1)}>
          <RefreshCw size={17} />
        </button>
      </div>
      <div className="ladder-caption">
        {friends ? 'Starred bidders · Global positions' : 'Global top 50 · All time'}
        <span>{metrics[metric]}</span>
      </div>
      {error && (
        <div className="sync-error" role="alert">
          {error}
        </div>
      )}
      {loading ? (
        <p role="status">Checking standings…</p>
      ) : (
        !error && (
          <>
            {me && row(me)}
            <div className="ladder-list" key={q + friends + metric}>
              {others.map(row)}
              {!others.length && (
                <div className="ladder-empty">
                  <Trophy size={32} />
                  <b>
                    {q
                      ? 'No other matches'
                      : friends
                        ? 'Build your friends list'
                        : me
                          ? 'You’re first at the table'
                          : 'The top spot is open'}
                  </b>
                  <span>
                    {friends
                      ? 'Star bidders on the global board to compare scores.'
                      : q
                        ? 'Search for a public bidder name.'
                        : 'Earn XP by opening a crate in a ranked game.'}
                  </span>
                </div>
              )}
            </div>
          </>
        )
      )}
      {!profile ? (
        <button className="home-link" onClick={() => show('Account')}>
          Join the leaderboard
        </button>
      ) : (
        <p>
          {profile.place
            ? 'Star a bidder to follow them in Friends.'
            : 'Play a ranked round to earn your place.'}
        </p>
      )}
    </div>
  )
}
