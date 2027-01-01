import { PartyLobby, HouseRules } from './PartyPanel'
import { capacity, standard } from './rules'
import { useEffect, useRef, useState, type CSSProperties } from 'react'
import {
  Check,
  Copy,
  Crown,
  Link,
  LogIn,
  Plus,
  Radio,
  UserRound,
  Users,
  ArrowLeft,
  Gavel,
} from 'lucide-react'
import { Friends, type useSocial } from './Arena'
import type { Watch } from './arenaTypes'
import { savedSeat, type SeatSave, cloudTable, type Connection } from './cloudTable'
import { readSetup, ModePicker, Look } from './Profile'
import { audio } from './audio'
import type { Frame, Request } from './protocol'
import type { reducer } from './game'

export const inviteCode = new URLSearchParams(location.search).get('room')?.toUpperCase() ?? ''
type Snapshot = Extract<Frame, { lobby: unknown }>
export function useRoom(handle?: string) {
  const [frame, update] = useState<Snapshot | null>(null)
  const [offline, status] = useState(false)
  const [error, fail] = useState('')
  const [connecting, pending] = useState(false)
  const connection = useRef<Connection | null>(null)
  function leave() {
    const ws = connection.current
    connection.current = null
    ws?.close()
    status(false)
    update(null)
    fail('')
    pending(false)
  }
  useEffect(
    () => () => {
      connection.current?.close(false)
      connection.current = null
    },
    [],
  )
  function post(request: Request) {
    connection.current?.send(request)
  }
  function connect(
    name: string,
    code?: string,
    config = readSetup(),
    solo = false,
    options: { pool?: string; watch?: Watch } = {},
    resume?: SeatSave,
  ) {
    leave()
    pending(true)
    function receive(data: Frame) {
      if (connection.current !== channel) return
      pending(false)
      if ('error' in data) {
        leave()
        fail(data.error)
        return
      }
      update(data)
    }
    const first: Request = {
      type: code ? 'JOIN' : 'CREATE',
      name: handle ?? name,
      code: code ?? '',
      config,
      solo,
      ranked: !!handle,
      ...options,
    }
    const channel = import.meta.env.VITE_TABLE_API
      ? cloudTable(first, receive, status, handle, resume)
      : socketTable(first, receive, status, resume)
    connection.current = channel
  }
  function send(action: Parameters<typeof reducer>[1]) {
    const game = frame?.game
    if (!game) return
    switch (action.type) {
      case 'HOME':
        leave()
        break
      case 'BUY':
      case 'LOAN':
      case 'REACT':
      case 'BID':
      case 'USE':
        post({ ...action, round: game.round })
        break
      case 'START':
      case 'PASS':
      case 'NEXT':
      case 'NEXT_END':
      case 'RESTART':
        post({ type: action.type, round: game.round })
    }
  }
  function restore() {
    const saved = savedSeat(handle)
    if (saved && location.protocol !== 'file:' && (!inviteCode || inviteCode === saved.code))
      connect('', undefined, readSetup(), saved.solo, {}, saved)
  }
  return { restore, offline, handle, frame, connecting, error, connect, post, leave, send }
}

function socketTable(
  first: Request,
  receive: (data: Frame) => void,
  status: (offline: boolean) => void,
  resume?: SeatSave,
): Connection {
  const key =
    resume?.key ??
    Array.from(crypto.getRandomValues(new Uint8Array(16)), (n) => n.toString(16).padStart(2, '0')).join('')
  let code = resume?.code ?? '',
    closed = false,
    timer = 0,
    attempts = 0,
    ws: WebSocket
  function save() {
    try {
      if (code)
        localStorage.setItem(
          'auction.seat.',
          JSON.stringify({ code, key, seq: 0, solo: false, expires: Date.now() + 120000 }),
        )
    } catch {}
  }
  function open() {
    ws = new WebSocket((location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + '/auction-ws')
    timer = window.setTimeout(() => ws.close(), 8000)
    ws.onopen = () =>
      ws.send(JSON.stringify(code ? { type: 'JOIN', code, key, resume: true } : { ...first, key }))
    ws.onmessage = (e) => {
      clearTimeout(timer)
      const data: Frame = JSON.parse(e.data)
      if (closed) return
      if ('lobby' in data) {
        code = data.lobby.code
        attempts = 0
        status(false)
        save()
      }
      receive(data)
    }
    ws.onclose = () => {
      clearTimeout(timer)
      if (closed) return
      if (!code || ++attempts > 30)
        return receive({ error: 'Connection lost. Check the room server and try again.' })
      status(true)
      timer = window.setTimeout(open, Math.min(4000, attempts * 500))
    }
  }
  open()
  window.addEventListener('pagehide', save)
  return {
    send(action) {
      if (ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify(action))
    },
    close(leave = true) {
      closed = true
      clearTimeout(timer)
      window.removeEventListener('pagehide', save)
      if (leave) {
        try {
          if (savedSeat()?.key === key) localStorage.removeItem('auction.seat.')
        } catch {}
      }
      ws.close(leave ? 4001 : 1000)
    },
  }
}

function CopyButton({ value, title }: { value: string; title: string }) {
  const [state, set] = useState('')
  const field = useRef<HTMLInputElement>(null)
  useEffect(() => {
    if (state === 'Copied') {
      const timer = setTimeout(() => set(''), 1900)
      return () => clearTimeout(timer)
    }
  }, [state])
  async function copy() {
    try {
      await navigator.clipboard.writeText(value)
      set('Copied')
    } catch {
      field.current?.select()
      try {
        if (document.execCommand('copy')) {
          set('Copied')
          return
        }
      } catch {}
      set('Select to copy')
    }
  }
  return (
    <div className="share">
      <button onClick={copy}>
        {state === 'Copied' ? <Check /> : title === 'Copy code' ? <Copy /> : <Link />}
        {state || title}
      </button>
      <input
        ref={field}
        aria-label={title}
        tabIndex={-1}
        readOnly
        value={value}
        className={state === 'Select to copy' ? '' : 'sr-only'}
        onFocus={(e) => e.target.select()}
      />
    </div>
  )
}
function savedName() {
  try {
    return localStorage.getItem('auction.nickname') ?? ''
  } catch {
    return ''
  }
}
export function Multiplayer({
  room,
  social,
  invite,
  close,
  portrait,
  initialSetup,
}: {
  initialSetup?: ReturnType<typeof readSetup>
  social: ReturnType<typeof useSocial>
  room: ReturnType<typeof useRoom>
  invite: string
  close: () => void
  portrait: (i: number) => CSSProperties
}) {
  const notifyFriends = useRef(false)
  const [broadcast, toggle] = useState(false)
  const [watch, access] = useState<Watch>()
  const [config, configure] = useState(() => initialSetup ?? readSetup())
  const [name, setName] = useState(savedName)
  const [code, setCode] = useState(invite)
  const [joining, setJoining] = useState(!!invite)
  const lobby = room.frame?.lobby
  const count = lobby?.members.length
  useEffect(() => {
    if (lobby && lobby.me === lobby.host && !lobby.pool && notifyFriends.current) {
      notifyFriends.current = false
      for (const friend of social.contacts.filter((c) => c.accepted))
        void social.run('invite', friend.handle, lobby.code)
    }
    if (count) audio.play('metal', 0.42)
  }, [count])
  if (location.protocol === 'file:')
    return (
      <div className="network">
        <p>
          Rooms need a shared game server. Open the address sent by your host, or run npm start in the game
          folder on this computer.
        </p>
        <a className="primary" href="http://localhost:5173/?multiplayer">
          Open local server
        </a>
      </div>
    )
  if (!lobby)
    return (
      <form
        className="network"
        onSubmit={(e) => {
          e.preventDefault()
          try {
            if (!room.handle) localStorage.setItem('auction.nickname', name.trim())
          } catch {}
          notifyFriends.current = !joining && broadcast
          room.connect(
            name.trim(),
            joining ? code : undefined,
            { ...config, house: config.house ?? standard },
            false,
            {
              watch: joining ? undefined : watch,
            },
          )
        }}
      >
        <div className="switcher">
          <button
            type="button"
            aria-pressed={!joining}
            onClick={() => {
              room.leave()
              setJoining(false)
            }}
          >
            <Plus />
            Create room
          </button>
          <button
            type="button"
            aria-pressed={joining}
            onClick={() => {
              room.leave()
              setJoining(true)
            }}
          >
            <LogIn />
            Join room
          </button>
        </div>
        <label>
          Bidder name
          <input
            autoFocus={!room.handle}
            readOnly={!!room.handle}
            required
            maxLength={12}
            autoComplete="nickname"
            placeholder="Your name"
            value={room.handle ?? name}
            onChange={(e) => setName(e.target.value)}
          />
        </label>
        {joining ? (
          <label>
            Room code
            <input
              required
              className="code-entry"
              autoCapitalize="characters"
              placeholder="6 characters"
              autoComplete="off"
              maxLength={6}
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))}
            />
          </label>
        ) : (
          <>
            <ModePicker
              config={config}
              change={(next) => {
                configure({ ...config, ...next })
                if (next.mode !== 'Classic' && watch === 'stream') access('watch')
              }}
            />
            <HouseRules config={config} change={configure} />
            {import.meta.env.VITE_TABLE_API && (
              <>
                <div className="audience">
                  {(
                    [undefined, 'watch', ...(config.mode === 'Classic' ? ['stream'] : [])] as (
                      Watch | undefined
                    )[]
                  ).map((w) => (
                    <button
                      key={w ?? 'private'}
                      type="button"
                      aria-pressed={watch === w}
                      onClick={() => access(w)}
                    >
                      {w === 'watch' ? 'Spectators' : w === 'stream' ? 'Streamer' : 'Private'}
                    </button>
                  ))}
                </div>
                {watch && (
                  <p>
                    {watch === 'stream'
                      ? 'Spectators vote to force one bidder to pass next round.'
                      : 'Anyone with your watch link can see public results and bids.'}
                  </p>
                )}
              </>
            )}
            {room.handle && social.contacts.some((c) => c.accepted) && (
              <label className="send-invites">
                <input type="checkbox" checked={broadcast} onChange={(e) => toggle(e.target.checked)} />
                Invite all friends on creation
              </label>
            )}
            <div className="room-note">
              <Users />
              <span>
                {config.mode === 'Mystery Duo'
                  ? 'Invite one partner. You share $1,000 against two AI rivals.'
                  : config.mode === 'Boss Auction'
                    ? 'Two friends can join your team against the Baron.'
                    : 'Invite up to ' +
                      (capacity(config.mode) - 1) +
                      ' friends. AI fills empty seats up to four.'}
              </span>
            </div>
          </>
        )}
        {room.error && (
          <p className="network-error" role="alert">
            {room.error}
          </p>
        )}
        <button
          className="primary w-full"
          disabled={room.connecting || !(room.handle ?? name.trim()) || (joining && code.length !== 6)}
        >
          {room.connecting ? 'Connecting…' : joining ? 'Join room' : 'Create room'}
          <Radio size={20} />
        </button>
      </form>
    )
  if (lobby.pool)
    return (
      <div className="network">
        <div className="arena-card">
          <Radio />
          <h4>{lobby.pool === 'rank' ? 'Finding an opponent…' : 'Waiting for bracket players'}</h4>
          <p>
            {count} / {lobby.target} bidders · Starts automatically
          </p>
        </div>
        <button className="home-link" onClick={close}>
          Leave queue
        </button>
      </div>
    )
  const host = lobby.me === lobby.host
  const ready = lobby.members.find((m) => m.seat === lobby.me)?.ready
  const canStart = lobby.members.length >= 2 && lobby.members.every((m) => m.seat === lobby.host || m.ready)
  const url = (lobby.inviteOrigin ?? location.origin) + '/?room=' + lobby.code
  return (
    <div className="network">
      <div className="code-card">
        <small>
          {lobby.config?.mode} · {lobby.config?.venue}
        </small>
        <strong>{lobby.code}</strong>
        <div className="share-row">
          <CopyButton title="Copy code" value={lobby.code} />
          <CopyButton title="Invite link" value={url} />
        </div>
      </div>
      {!lobby.pool && (
        <details className="house-rules">
          <summary>Manage seats</summary>
          {lobby.members
            .filter((m) => m.seat !== lobby.me)
            .map((m) => (
              <label key={m.seat}>
                {m.name}
                {host && (
                  <button onClick={() => room.post({ type: 'HOST', target: m.seat })}>Make host</button>
                )}
                <button onClick={() => room.post({ type: 'KICK', target: m.seat })}>
                  Vote AFK {m.votes ?? 0}
                </button>
              </label>
            ))}
          <p>Majority vote after 30s of inactivity.</p>
        </details>
      )}
      <PartyLobby lobby={lobby} url={url} post={room.post} />
      {lobby.watch && <CopyButton title="Watch link" value={location.origin + '/?watch=' + lobby.code} />}
      {room.handle && (
        <details>
          <summary>Invite friends</summary>
          <Friends room={room} social={social} code={lobby.code} />
        </details>
      )}
      <div className="waiting-label">
        <Users size={17} />
        Bidders{' '}
        <span>
          {count} / {capacity(lobby.config?.mode)}
        </span>
      </div>
      <div className="party-seats">
        {Array.from({ length: capacity(lobby.config?.mode) }, (_, i) => i).map((i) => {
          const m = lobby.members.find((m) => m.seat === i)
          return (
            <div
              data-banner={m?.gear?.[4]}
              data-entrance={m?.gear?.[5]}
              className={'waiting-seat ' + (!m ? 'vacant' : '')}
              key={m?.name ?? i}
              style={portrait(i)}
            >
              {m ? <Look value={m.look ?? i} /> : <UserRound size={18} />}
              <b>
                {(lobby.config?.mode === 'Team Battle' ? (i < 2 ? 'A · ' : 'B · ') : '') +
                  (m ? m.name : 'Open seat')}
              </b>
              {m?.seat === lobby.me && <small>You</small>}
              {m && (
                <span>
                  {m.seat === lobby.host ? (
                    <>
                      <Crown /> Host
                    </>
                  ) : m.ready ? (
                    <>
                      <Check />
                      Ready
                    </>
                  ) : (
                    'Waiting'
                  )}
                </span>
              )}
            </div>
          )
        })}
      </div>
      <div className="lobby-status" role="status">
        {host
          ? count === 1
            ? 'Invite a friend to start the auction.'
            : canStart
              ? 'All bidders ready.'
              : 'Waiting for everyone to ready up.'
          : ready
            ? 'Ready! Waiting for the host.'
            : 'Ready up when you’re set to bid.'}
      </div>
      <button
        disabled={host && !canStart}
        className="primary w-full"
        onClick={() => room.post({ type: host ? 'BEGIN' : 'TOGGLE' })}
      >
        {host ? (
          <>
            <Gavel />
            Start auction
          </>
        ) : ready ? (
          'Cancel ready'
        ) : (
          <>
            <Check />
            Ready up
          </>
        )}
      </button>
      <button className="home-link" onClick={close}>
        <ArrowLeft size={17} /> Leave room
      </button>
    </div>
  )
}
