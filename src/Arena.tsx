import { CirclePanel } from './CirclePanel'
import { useEffect, useRef, useState } from 'react'
import { Award, Bell, Eye, Radio, Swords, Trophy, Users, UserPlus } from 'lucide-react'
import { Look } from './Profile'
import { api } from './Account'
import { money } from './game'
import type { Contact, Feed, Cup } from './arenaTypes'
import type { useRoom } from './Multiplayer'
import './arena.css'
import { push, askToken } from './native'

type Room = ReturnType<typeof useRoom>
type Social = ReturnType<typeof useSocial>
type Circle = { nativePush?: boolean; contacts: Contact[]; key?: string }
export const params = new URLSearchParams(location.search)
export function useSocial(handle?: string) {
  const [state, set] = useState<Circle>({ contacts: [] })
  const [error, fail] = useState('')
  const [notice, note] = useState('')
  const seq = useRef(0)
  async function run(action = 'contacts', handle?: string, code?: string) {
    const n = ++seq.current
    if (action !== 'contacts') {
      fail('')
      note('')
    }
    try {
      const data = await api<Circle>(action, { handle, code })
      if (n === seq.current) set(data)
      if (action === 'invite') note('Invite sent to ' + handle)
      return true
    } catch (e) {
      if (n === seq.current) fail((e as Error).message)
      return false
    }
  }
  useEffect(() => {
    set({ contacts: [] })
    if (!handle) return
    const poll = () => {
      if (!document.hidden) void run()
    }
    poll()
    const id = setInterval(poll, 17000)
    document.addEventListener('visibilitychange', poll)
    return () => {
      seq.current++
      clearInterval(id)
      document.removeEventListener('visibilitychange', poll)
    }
  }, [handle])
  const count = state.contacts.filter((c) => c.invite || (!c.accepted && c.incoming)).length
  return { ...state, run, count, error, notice }
}

function Alerts({ publicKey, ios }: { publicKey?: string; ios?: boolean }) {
  const [message, note] = useState('')
  const [on, set] = useState(false)
  const native = !!(ios && push)
  const available =
    publicKey && 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window
  useEffect(() => {
    if (native) {
      set(!!localStorage.getItem('auction.apns'))
      return
    }
    if (available)
      void navigator.serviceWorker
        .getRegistration()
        .then(async (r) => set(!!(await r?.pushManager.getSubscription())))
        .catch(() => {})
  }, [available, native])
  async function toggle() {
    try {
      if (native) {
        const endpoint = on ? localStorage.getItem('auction.apns') : await askToken()
        await api(on ? 'unsubscribe' : 'subscribe', { endpoint })
        if (on) {
          push?.postMessage('off')
          localStorage.removeItem('auction.apns')
        } else localStorage.setItem('auction.apns', endpoint!)
        set(!on)
        return
      }
      if (!publicKey) return
      if (!on && (await Notification.requestPermission()) !== 'granted')
        return note('Notifications are disabled in your browser.')
      await navigator.serviceWorker.register('/alerts.js')
      const reg = await navigator.serviceWorker.ready
      const sub = await reg.pushManager.getSubscription()
      if (on && sub) {
        await api('unsubscribe', { endpoint: sub.endpoint })
        await sub.unsubscribe()
        set(false)
        note('Alerts off')
      } else {
        const key = Uint8Array.from(atob(publicKey.replace(/-/g, '+').replace(/_/g, '/')), (c) =>
          c.charCodeAt(0),
        )
        const subscription =
          sub ?? (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key }))
        await api('subscribe', { endpoint: subscription.endpoint })
        set(true)
        note('Room invitations enabled')
      }
    } catch (e) {
      note((e as Error).message)
    }
  }
  return (
    <div className="arena-alert">
      {native || available ? (
        <button onClick={toggle}>
          <Bell size={16} />
          {on ? 'Disable invite alerts' : 'Enable invite alerts'}
        </button>
      ) : (
        <small>Invites appear here. Use a push-enabled browser for background alerts.</small>
      )}
      <small role="status">{message}</small>
    </div>
  )
}

export function Friends({ social: s, room, code }: { social: Social; room: Room; code?: string }) {
  const [name, input] = useState('')
  const list = s.contacts.filter((c) => !code || !!c.accepted)
  return (
    <div className="circle">
      {!code && (
        <form
          className="arena-actions"
          onSubmit={async (e) => {
            e.preventDefault()
            if (await s.run('request', name)) input('')
          }}
        >
          <input
            aria-label="Friend name"
            placeholder="Exact bidder name"
            value={name}
            minLength={3}
            maxLength={12}
            required
            onChange={(e) => input(e.target.value)}
          />
          <button className="arena-go">
            <UserPlus size={17} />
            Add friend
          </button>
        </form>
      )}
      {s.error && <p role="alert">{s.error}</p>}
      {code && s.notice && <small role="status">{s.notice}</small>}
      {!list.length && (
        <p>
          {code
            ? 'Add friends in Arena to invite them here.'
            : 'Send a request to see when friends are online and invite them to your lobby.'}
        </p>
      )}
      {list.map((c) => (
        <div className="arena-line" key={c.handle}>
          <Look value={c.look} />
          <div>
            <strong>{c.handle}</strong>
            <small>
              {c.accepted
                ? c.online
                  ? '● Online'
                  : 'Offline'
                : c.incoming
                  ? 'Friend request'
                  : 'Request sent'}
            </small>
          </div>
          {code ? (
            <button className="arena-go" onClick={() => s.run('invite', c.handle, code)}>
              Invite
            </button>
          ) : (
            <>
              {c.invite && (
                <button className="arena-go" onClick={() => room.connect(room.handle!, c.invite!)}>
                  Join {c.invite}
                </button>
              )}
              {!!c.incoming && !c.accepted && (
                <button className="arena-go" onClick={() => s.run('accept', c.handle)}>
                  Accept
                </button>
              )}
              <button onClick={() => s.run('remove', c.handle)}>
                {c.accepted ? 'Remove' : c.incoming ? 'Decline' : 'Cancel'}
              </button>
            </>
          )}
        </div>
      ))}
      {!code && <Alerts ios={s.nativePush} publicKey={s.key} />}
    </div>
  )
}
type Bracket = { cup: Cup; stage?: { group: string; size: number } }
function Tournament({ room }: { room: Room }) {
  const storage = 'auction.cup.' + room.handle
  const [code, input] = useState(() => localStorage.getItem(storage) ?? '')
  const [bracket, set] = useState<Bracket>()
  const [error, fail] = useState('')
  const [busy, wait] = useState(false)
  const token = useRef(0)
  const c = bracket?.cup
  async function visit(action: string, size?: number) {
    const n = ++token.current
    if (action !== 'cupStatus') wait(true)
    try {
      const data = await api<Bracket>(action, { code, size })
      if (n !== token.current) return
      fail('')
      if (action === 'cupLeave') {
        forget()
        return
      }
      set(data)
      localStorage.setItem(storage, data.cup.code)
      input(data.cup.code)
    } catch (e) {
      if (n === token.current) fail((e as Error).message)
    } finally {
      wait(false)
    }
  }
  function forget() {
    token.current++
    localStorage.removeItem(storage)
    set(undefined)
    input('')
    fail('')
  }
  useEffect(() => {
    if (code.length === 6) void visit('cupStatus')
  }, [])
  useEffect(() => {
    if (!c || c.winners.final) return
    const timer = setInterval(() => {
      if (!busy) void visit('cupStatus')
    }, 4000)
    return () => clearInterval(timer)
  }, [c?.code, c?.winners.final, busy])
  return (
    <>
      {error && <p role="alert">{error}</p>}
      {c ? (
        <>
          <div className="arena-card">
            <Trophy />
            <h4>{c.winners.final ? 'Champion · ' + c.winners.final : 'Cup · ' + c.code}</h4>
            <small>
              {c.names.length} / {c.size} players · Share this cup code with your group
            </small>
          </div>
          <div className="brackets">
            {Array.from({ length: c.size / 4 }, (_, i) => (
              <div key={i}>
                <strong>Table {i + 1}</strong>
                {Array.from({ length: 4 }, (_, j) => (
                  <span key={j}>{c.names[i * 4 + j] ?? 'Open seat'}</span>
                ))}
                <b>{c.winners['g' + i] ?? 'Pending'}</b>
              </div>
            ))}
          </div>
          {bracket.stage ? (
            <button
              className="primary w-full"
              disabled={room.connecting}
              onClick={() => room.connect(room.handle!, undefined, undefined, false, { pool: c.code })}
            >
              Enter {bracket.stage.group === 'final' ? 'final' : 'qualifier'}
            </button>
          ) : (
            !c.winners.final && (
              <p>
                {c.names.length < c.size
                  ? 'Waiting for the bracket to fill.'
                  : Object.values(c.winners).includes(room.handle!)
                    ? 'Waiting for the other winners.'
                    : 'Watch the bracket for results.'}
              </p>
            )
          )}
          <button
            className="home-link"
            onClick={() => (c.names.length < c.size ? visit('cupLeave') : forget())}
          >
            {c.names.length < c.size ? 'Leave tournament' : 'Close bracket'}
          </button>
        </>
      ) : (
        <>
          <div className="arena-card">
            <Trophy />
            <h4>Knockout cup</h4>
            <p>
              Four per table. The highest placed human advances to the final. Ties go to the earlier seat. All
              players must enter their table. Brackets expire after two hours.
            </p>
            <div className="arena-actions">
              {[8, 16].map((n) => (
                <button className="arena-go" key={n} disabled={busy} onClick={() => visit('cupCreate', n)}>
                  Host {n} players
                </button>
              ))}
            </div>
          </div>
          <div className="arena-actions">
            <input
              placeholder="Cup code"
              value={code}
              maxLength={6}
              onChange={(e) => input(e.target.value.toUpperCase())}
            />
            <button
              className="arena-go"
              disabled={busy || code.length !== 6}
              onClick={() => visit('cupJoin')}
            >
              Join cup
            </button>
          </div>
        </>
      )}
    </>
  )
}

function Watch() {
  const [code, input] = useState(params.get('watch') ?? '')
  const [live, set] = useState(!!code)
  const [feed, update] = useState<Feed>()
  const [error, fail] = useState('')
  const busy = useRef(false)
  const [comment, say] = useState('')
  async function poll(target?: number, comment?: string) {
    if (busy.current && target === undefined) return
    busy.current = true
    try {
      const data = await api<{ feed: Feed }>('watch', { code, target, comment, round: feed?.round })
      update(data.feed)
      fail('')
    } catch (e) {
      fail((e as Error).message)
    } finally {
      busy.current = false
    }
  }
  useEffect(() => {
    if (!live) return
    void poll()
    const t = setInterval(() => {
      if (!document.hidden) void poll()
    }, 1000)
    return () => clearInterval(t)
  }, [live])
  const f = feed
  return (
    <>
      {!live ? (
        <>
          <p>Enter the code of a room with spectators enabled.</p>
          <div className="arena-actions">
            <input
              placeholder="Room code"
              value={code}
              maxLength={6}
              onChange={(e) => input(e.target.value.toUpperCase())}
            />
            <button className="arena-go" disabled={code.length !== 6} onClick={() => set(true)}>
              Watch
            </button>
          </div>
        </>
      ) : (
        <>
          {error && <p role="alert">{error}</p>}
          {f && (
            <>
              <div className="arena-card">
                <Radio />
                <small>
                  {code} · {f.phase.replace('_', ' ')} {f.round ? ' · Round ' + f.round : ''}
                </small>
                <h4>
                  {f.item
                    ? f.item + ' · ' + money(f.net)
                    : f.phase === 'LOBBY'
                      ? 'Waiting for host'
                      : (f.leader == null ? 'No bids' : f.names[f.leader] + ' · ' + money(f.price!)) +
                        ' · ' +
                        Math.ceil(f.time! / 1000) +
                        's'}
                </h4>
              </div>
              {f.voting && (
                <p>
                  {f.mine
                    ? 'Vote counted.'
                    : f.eligible
                      ? 'Vote to force a pass next round. Ties cancel the sabotage.'
                      : 'Only signed-in spectators can vote.'}
                </p>
              )}
              {f.names.map((name, i) => (
                <div className="arena-line" key={i}>
                  <Look value={f.looks[i]} />
                  <strong>{name}</strong>
                  <span>{f.cash && money(f.cash[i])}</span>
                  {f.voting && f.humans.includes(i) && (
                    <button disabled={!f.eligible || !!f.mine} onClick={() => poll(i)}>
                      {f.mine === i + 1 ? 'Voted' : 'Jam'} · {f.votes[i]}
                    </button>
                  )}
                </div>
              ))}
              {f.comments?.map((m) => (
                <p translate="no" key={m.at}>
                  <b>{m.by}</b> {m.text}
                </p>
              ))}
              {f.eligible && (
                <form
                  className="arena-actions"
                  onSubmit={(e) => {
                    e.preventDefault()
                    void poll(undefined, comment)
                    say('')
                  }}
                >
                  <input
                    value={comment}
                    placeholder="Spectator chat"
                    maxLength={110}
                    onChange={(e) => say(e.target.value)}
                  />
                  <button className="arena-go">Send</button>
                </form>
              )}
            </>
          )}
          <button
            className="home-link"
            onClick={() => {
              update(undefined)
              fail('')
              set(false)
            }}
          >
            Stop watching
          </button>
        </>
      )}
    </>
  )
}
export function Arena({
  initialTab,
  room,
  social,
  signIn,
}: {
  initialTab?: number
  room: Room
  social: Social
  signIn: () => void
}) {
  const [tab, open] = useState(() =>
    initialTab !== undefined
      ? initialTab
      : params.has('watch')
        ? 3
        : params.has('friends') || social.count
          ? 1
          : room.handle && localStorage.getItem('auction.cup.' + room.handle)
            ? 2
            : 0,
  )
  return (
    <div className="arena network">
      <div className="arena-tabs">
        {['Ranked', 'Friends', 'Cups', 'Watch', 'Clubs'].map((label, i) => (
          <button key={label} aria-pressed={tab === i} onClick={() => open(i)}>
            {label}
            {i === 1 && social.count ? ' (' + social.count + ')' : ''}
          </button>
        ))}
      </div>
      {tab === 3 ? (
        <Watch />
      ) : !room.handle ? (
        <div className="arena-card">
          <Award />
          <h4>Take a ranked seat</h4>
          <p>Join matchmaking, collect trophies and invite friends with an online profile.</p>
          <button className="primary w-full" onClick={signIn}>
            Open account
          </button>
        </div>
      ) : tab === 4 ? (
        <CirclePanel />
      ) : tab === 0 ? (
        <div className="arena-card">
          <Swords />
          <h4>Ranked showdown</h4>
          <p>
            Face a similar Elo bidder and two AI rivals in Classic. Only the human duel affects Elo. Leaving
            forfeits the duel. The auction starts automatically when both players connect.
          </p>
          <button
            className="primary w-full"
            disabled={room.connecting}
            onClick={() => room.connect(room.handle!, undefined, undefined, false, { pool: 'rank' })}
          >
            Find a match
          </button>
        </div>
      ) : tab === 1 ? (
        <>
          <button className="arena-go" onClick={() => open(4)}>
            Messages · Rivalry · Clans
          </button>
          <Friends room={room} social={social} />
        </>
      ) : (
        <Tournament room={room} />
      )}
    </div>
  )
}
