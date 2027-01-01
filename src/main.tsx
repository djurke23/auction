import { language, setLanguage } from './lang/text'
import { PartyPanel, Honours } from './PartyPanel'
import { haptic } from './native'
import { Vault } from './Vault'
import { Arena, useSocial, params } from './Arena'
import { Venue } from './Venue'
import { StrictMode, useEffect, useRef, useState, useReducer, type CSSProperties, type Dispatch } from 'react'
import { createRoot } from 'react-dom/client'
import {
  AudioLines,
  Check,
  ChevronRight,
  ChevronsRight,
  CircleHelp,
  Crown,
  Eye,
  Fingerprint,
  Gavel,
  House,
  LockKeyhole,
  MessageSquareMore,
  Play,
  Radio,
  RotateCcw,
  ScanLine,
  Settings,
  Users,
  Volume2,
  VolumeX,
  Wind,
  Wrench,
  X,
} from 'lucide-react'
import { deal, initial, money, pad, reducer, result, tools, type State, type Tool } from './game'
import { names, type Clue } from './bidders'
import { items, sounds } from './items'
import { audio } from './audio'
import { Podium, Story } from './Finale'
import { pieces } from './rewards'
import { Burst } from './Burst'
import { Shape } from './Crate'
import { Gallery } from './Gallery'
import { Stage } from './Stage'
import { Equipment, Art } from './Equipment'
import '@fontsource/barlow-condensed/latin-700.css'
import '@fontsource/barlow-condensed/latin-800.css'
import '@fontsource/barlow-condensed/latin-900.css'
import '@fontsource/barlow/latin-500.css'
import '@fontsource/barlow/latin-600.css'
import '@fontsource/barlow/latin-700.css'
import { Menu, Tutorial, type Panel } from './Menu'
import './style.css'
import './menu.css'
import './online.css'
import './expansion.css'
import './four.css'
import './party.css'
import './six.css'
import { Quality } from './Quality'
import { AccountPanel, Leaderboard, useAccount } from './Account'
import type { Bidder } from './ranking'
import { Market, TableFX, useDrama } from './Drama'
import { DuoVoice } from './DuoVoice'
import { award, PlaySetup, Club, Look, Progress, readSetup, save } from './Profile'
import { ClipButton, useReplay } from './Replay'
import {
  raises,
  rounds,
  balance,
  faces,
  golden,
  minPrice,
  score,
  standings,
  team,
  sudden,
  hues,
} from './rules'
import { Multiplayer, useRoom, inviteCode } from './Multiplayer'
import { phrases } from './protocol'
import { Tour, previewBid } from './Tour'

type Send = Dispatch<Parameters<typeof reducer>[1]>
const info: Record<Tool, string> = {
  Flashlight: 'Peek at the upper left for 1 second.',
  'X-Ray Strip': 'Expose a permanent 25% slice.',
  Stethoscope: 'Amplify the sound and check the weight.',
}
const colors = ['#ffbe39', '#ff6066', '#bf90ff', '#51d6ac']
const portrait = (i: number) =>
  ({ '--accent': colors[i % 4], '--x': i % 2 ? '100%' : '0%', '--y': i > 1 ? '100%' : '0%' }) as CSSProperties
const playerNames = (s: State) =>
  s.online?.names ?? (s.mode === 'Boss Auction' ? [...names.slice(0, 3), 'Baron'] : names)
const effect = (s: State, slot: number) => pieces[(s.online?.gear?.[s.leader ?? -1]?.[slot] ?? 0) - 1]?.color
const avatarFor = (s: State, i: number) => portrait(s.online?.seats[i] ?? i)

function Counter({ value }: { value: number }) {
  const [n, set] = useState(value)
  useEffect(() => {
    if (n === value) return
    const start = performance.now()
    let frame = 0
    function update(t: number) {
      const a = Math.min(1, (t - start) / 480)
      set(Math.round(n + (value - n) * (1 - (1 - a) ** 3)))
      if (a < 1) frame = requestAnimationFrame(update)
    }
    frame = requestAnimationFrame(update)
    return () => cancelAnimationFrame(frame)
  }, [value])
  return <>{money(n)}</>
}
function Bidders({ s }: { s: State }) {
  return (
    <section className="panel bidders">
      <h2>
        <Users />
        Bidders<span className="ml-auto dim">{s.cash.length}</span>
      </h2>
      <div className="roster" style={s.cash.length === 2 ? { gridTemplateColumns: '1fr 1fr' } : undefined}>
        {playerNames(s).map((name, i) => (
          <div
            style={avatarFor(s, i)}
            className={'person ' + (s.leader === i ? 'leading' : '') + (s.passed[i] ? ' passed' : '')}
            key={i}
          >
            <Look value={s.looks[i]} />
            <div className="person-info">
              <b title={name} translate={s.online && i > 0 ? 'no' : undefined}>
                {s.teams ? (s.teams[i] === 0 ? 'A · ' : 'B · ') : ''}
                {s.online && i === 0 ? 'You' : name}
              </b>
              <strong>
                {sudden(s) ? (
                  s.strikes[i] >= 2 ? (
                    'OUT'
                  ) : (
                    '∞ ' + (s.strikes[i] ? '♥' : '♥♥')
                  )
                ) : (
                  <Counter value={s.cash[i]} />
                )}
              </strong>
            </div>
            <div className="seat-status" key={s.leader === i ? s.price : -1}>
              {s.leader === i ? (
                <>
                  <Crown size={16} />
                  {money(s.price)}
                </>
              ) : s.passed[i] ? (
                'PASS'
              ) : s.online?.ready[i] && s.phase === 'INSPECT' ? (
                <Check size={17} />
              ) : (
                <span className="dot" />
              )}
            </div>
          </div>
        ))}
      </div>
    </section>
  )
}
function TableTalk({
  s,
  say,
  react,
}: {
  s: State
  say: (phrase: number) => void
  react: (face: number) => void
}) {
  const [open, toggle] = useState(false)
  return (
    <section className="panel talk">
      <h2>
        <MessageSquareMore />
        Table Talk
        <span className="live ml-auto">
          <span className="dot" /> Live
        </span>
      </h2>
      <div className="messages" aria-live="polite">
        {s.online && !s.chat.length && <p className="empty-chat">No bluffs yet. Send the first one.</p>}
        {s.chat.map(({ seat, text }, j) => (
          <div
            key={s.round + seat + text + s.chat.slice(0, j).filter((m) => m.text === text).length}
            className="line"
            style={avatarFor(s, seat)}
          >
            <Look value={s.looks[seat]} />
            <div>
              <b translate="no">{playerNames(s)[seat]}</b>
              <p>{text}</p>
            </div>
          </div>
        ))}
      </div>
      {
        <>
          <button
            className="say"
            aria-label="Send a reaction or bluff"
            aria-expanded={open}
            onClick={() => toggle(!open)}
          >
            <MessageSquareMore size={18} /> <span>{s.online ? 'Bluff' : 'React'}</span>
          </button>
          {open && (
            <div className="phrases">
              <div className="emoji-row">
                {faces.map((face, i) => (
                  <button
                    key={face}
                    onClick={() => {
                      react(i)
                      toggle(false)
                    }}
                  >
                    {face}
                  </button>
                ))}
              </div>
              {s.online &&
                phrases.map((p, i) => (
                  <button
                    key={p}
                    onClick={() => {
                      say(i)
                      toggle(false)
                    }}
                  >
                    {p}
                  </button>
                ))}
            </div>
          )}
        </>
      }
    </section>
  )
}
function Hint({ clue }: { clue: Clue }) {
  const [playing, set] = useState(false)
  useEffect(() => {
    if (playing) {
      const id = setTimeout(() => set(false), 1650)
      return () => clearTimeout(id)
    }
  }, [playing])
  return (
    <div className={'hint hint-' + clue.kind}>
      <div className="hint-title">
        {clue.kind === 'Audio' ? <AudioLines /> : clue.kind === 'Shadow' ? <Eye /> : <Wind />}
        {clue.kind} clue
      </div>
      {clue.kind === 'Audio' ? (
        <>
          <button
            className={'listen ' + (playing ? 'playing' : '')}
            disabled={playing}
            aria-label="Listen to audio clue"
            onClick={() => {
              audio.play(clue.value)
              set(true)
            }}
          >
            {playing ? <AudioLines /> : <Play fill="currentColor" />}
            <span className="wave">
              {Array.from({ length: 44 }, (_, i) => (
                <i
                  key={i}
                  style={{
                    height: 14 + Math.abs(Math.sin(i * 8) * Math.cos(i * 0.29)) * 85 + '%',
                    animationDelay: -i * 0.13 + 's',
                  }}
                />
              ))}
            </span>
          </button>
          <p>{sounds[clue.value]}</p>
        </>
      ) : clue.kind === 'Shadow' ? (
        <div className="fragment">
          <Shape path={clue.value} partial />
        </div>
      ) : (
        <p>“{clue.value}”</p>
      )}
    </div>
  )
}
function Inspect({ s, send }: { s: State; send: Send }) {
  const item = s.online?.reading ?? items[s.index]
  useEffect(() => {
    if (s.online?.reading) audio.play(s.online.reading.soundClue, 1.7)
  }, [s.tool])
  const useTool = (tool: Tool) => {
    send({ type: 'USE', tool })
    if (tool === 'Stethoscope') {
      if (!s.online) audio.play(item.soundClue, 1.7)
    } else audio.play('scan')
  }
  return (
    <>
      <section className="clue" key={s.round}>
        <h2>
          <Fingerprint />
          Your clue
          <LockKeyhole className="lock ml-auto" />
        </h2>
        <Hint key={s.round} clue={s.clues[0]} />
      </section>
      <section className="tools">
        <h2>
          <Wrench />
          Inspection tools<span className="use-count ml-auto">{s.tool ? 'Used' : '1 use'}</span>
        </h2>
        {s.tool === 'Stethoscope' ? (
          <div className="reading">
            <Equipment tool={s.tool} />
            <div>
              <strong>{item.weight}</strong>
              <p>{sounds[item.soundClue]}</p>
            </div>
            <button
              className="icon"
              aria-label="Listen again"
              onClick={() => audio.play(item.soundClue, 1.7)}
            >
              <Volume2 />
            </button>
          </div>
        ) : (
          <div className="tool-row">
            {tools.map((tool) => (
              <button
                aria-label={tool + ' — ' + info[tool]}
                key={tool}
                className={'tool ' + (tool === s.tool ? 'selected' : '')}
                disabled={!!s.tool || s.passed[0] || s.event === 'No tools'}
                onClick={() => useTool(tool)}
              >
                <Equipment tool={tool} />
                {tool}
                {tool === s.tool && <Check className="check" size={16} />}
                <span className="tooltip">{info[tool]}</span>
              </button>
            ))}
          </div>
        )}
      </section>
    </>
  )
}
function Controls({ s, send }: { s: State; send: Send }) {
  const base = minPrice(s, 0)
  const wallet = balance(s, 0)
  const bidding = s.phase === 'BIDDING',
    locked = team(s, 0, s.leader) || s.passed[0] || !!s.online?.six?.closing || !!s.online?.six?.frozen
  return (
    <div className={'console ' + (bidding ? 'bidding' : '')}>
      <Inspect s={s} send={send} />
      <section className="actions">
        <div className="price">
          <span>
            {!bidding
              ? s.passed[0]
                ? 'Sitting out'
                : golden(s)
                  ? 'Half wallet'
                  : s.teams || s.mode === 'Mystery Duo'
                    ? 'Team bid'
                    : 'Starting bid'
              : s.passed[0]
                ? 'Passed'
                : team(s, 0, s.leader)
                  ? s.teams || s.mode === 'Mystery Duo'
                    ? 'Team leads'
                    : 'You lead'
                  : s.leader === null
                    ? 'Opening bid'
                    : playerNames(s)[s.leader] + ' leads'}
          </span>
          <strong>
            <Art index={19} />
            <Counter value={s.leader === null ? base : s.price} />
          </strong>
        </div>
        {!bidding ? (
          <button
            className="primary start"
            disabled={s.online?.ready[0]}
            onClick={() => send({ type: 'START' })}
          >
            <Gavel size={25} strokeWidth={2.6} />
            {s.online ? (s.online.ready[0] ? 'Waiting…' : 'Ready to bid') : 'Start bidding'}
            <ChevronsRight className="arrows" />
          </button>
        ) : (
          <div className={'bid-buttons ' + (s.online?.party?.reversed ? 'reversed' : '')}>
            {s.leader === null ? (
              <button
                className="bid open-bid"
                disabled={locked || wallet < base}
                onClick={() => send({ type: 'BID', amount: base })}
              >
                Bid {money(base)}
              </button>
            ) : (
              <span className="remaining">{pad(Math.ceil(s.time / 1000))}s</span>
            )}
            {raises(s).map((n) => (
              <button
                key={n}
                className="bid"
                disabled={locked || wallet < base + n}
                onClick={() => send({ type: 'BID', amount: base + n })}
              >
                {s.leader !== null && base > s.price ? money(base + n) : '+' + money(n)}
              </button>
            ))}
            <button
              className="all-in"
              disabled={locked || wallet < (s.leader === null ? base : Math.max(base, s.price + 1))}
              onClick={() => send({ type: 'BID', amount: sudden(s) ? base + 500 : s.cash[0] })}
            >
              {sudden(s) ? '+$500' : 'All in'}
            </button>
            <button className="pass" disabled={locked} onClick={() => send({ type: 'PASS' })}>
              Pass
            </button>
          </div>
        )}
      </section>
    </div>
  )
}
function Outcome({ s, send }: { s: State; send: Send }) {
  const { item, net, over, boom, badge } = result(s)
  return (
    <div
      className="console outcome"
      style={{ '--accent': boom || net < 0 ? '#ff7665' : net > 0 ? '#53e3a7' : '#ffc150' } as CSSProperties}
    >
      <section className="identity">
        <b>{badge}</b>
        <h3>{item.name}</h3>
        <p>
          {sudden(s) && net < 0
            ? 'Strike! Two losses and you’re out.'
            : golden(s)
              ? net > 0
                ? 'You doubled your bid.'
                : 'The vault is empty.'
              : item.revealReaction}
        </p>
      </section>
      <section className="math">
        <div>
          <span>
            {s.leader === null ? 'No bids' : s.leader === 0 ? 'You paid' : playerNames(s)[s.leader] + ' paid'}
          </span>
          <strong>{money(s.leader === null ? 0 : s.price)}</strong>
        </div>
        <div>
          <span>{s.recipient !== undefined ? '→ ' + playerNames(s)[s.recipient] : 'Actual value'}</span>
          <strong>{money(item.actualValue)}</strong>
        </div>
        <div>
          <span>{net < 0 ? 'Bust' : net === 0 ? 'Net' : 'Profit'}</span>
          <strong>
            {net > 0 ? '+' : ''}
            {money(net)}
          </strong>
        </div>
      </section>
      <section className="next">
        <button
          className="primary"
          disabled={s.online?.ready[0]}
          onClick={() => send(over ? { type: 'NEXT_END' } : { type: 'NEXT', deal: deal(s.previous) })}
        >
          {s.online?.ready[0] ? 'Waiting…' : over ? 'Final scores' : 'Next round'}{' '}
          {s.online && s.online.wait + 's'}
          <ChevronRight />
        </button>
      </section>
    </div>
  )
}
function Secrets({ s }: { s: State }) {
  return (
    <section className="panel talk secrets">
      <h2>
        <LockKeyhole />
        Secret clues
      </h2>
      <div className="messages">
        {s.clues.slice(1).map((c, i) => (
          <div className="line" key={i} style={avatarFor(s, i + 1)}>
            <Look value={s.looks[i + 1]} />
            <div>
              <b>
                {playerNames(s)[i + 1]} · {s.faked[i + 1] ? 'FAKE' : c.kind}
              </b>
              {c.kind === 'Shadow' ? (
                <div className="fragment">
                  <Shape partial path={c.value} />
                </div>
              ) : (
                <p>{c.kind === 'Audio' ? sounds[c.value] : c.value}</p>
              )}
            </div>
          </div>
        ))}
      </div>
    </section>
  )
}
function End({
  s,
  send,
  profile,
  pool,
  leave,
}: {
  s: State
  send: Send
  profile: Bidder | null
  pool?: string
  leave: () => void
}) {
  const { boom } = result(s)
  const order = standings(s)
  const tie = score(s, order[0]) === score(s, order[1])
  const collector = s.mode !== 'Debt Simulator' && s.debt[0] > s.cash[0] && s.debt[0] > 0
  return (
    <div className="overlay">
      <div
        className={'dialog end' + (order.length > 4 ? ' full-table' : '')}
        role="dialog"
        aria-modal="true"
        aria-label="Final scores"
      >
        <Podium s={s} order={order} />
        <h3>
          {collector
            ? 'Debt Collector'
            : tie
              ? 'It’s a tie!'
              : order[0] === 0
                ? s.teams || s.mode === 'Mystery Duo'
                  ? 'Team wins!'
                  : 'You win!'
                : playerNames(s)[order[0]] + ' wins!'}
        </h3>
        <p>
          {collector
            ? 'The lender came for ' + money(s.debt[0]) + '.'
            : sudden(s)
              ? 'Last bidder standing'
              : boom
                ? playerNames(s)[s.recipient ?? s.leader!] + ' blew up!'
                : s.debt[0]
                  ? 'Debt settled · ' + money(s.debt[0]) + ' deducted'
                  : 'Final net worth'}
        </p>
        {order.map((i) => (
          <div className="rank" data-winner={!tie && i === order[0]} key={i} style={avatarFor(s, i)}>
            <span>
              {score(s, i) === -Infinity
                ? 'OUT'
                : '#' + (order.findIndex((k) => score(s, k) === score(s, i)) + 1)}
            </span>
            <Look value={s.looks[i]} />
            <b>{(s.teams || s.mode === 'Mystery Duo') && i === 0 ? 'Your team' : playerNames(s)[i]}</b>
            <strong className="ml-auto">
              {sudden(s)
                ? s.strikes[i] >= 2
                  ? 'Out · R' + s.elimination[i]
                  : 'Alive'
                : money(s.cash[i] - s.debt[i])}
            </strong>
          </div>
        ))}
        {s.online?.six?.role && <b>{s.online.six.role}</b>}
        {s.online?.six?.log.map((l, i) => (
          <small key={i}>{l}</small>
        ))}
        <Honours s={s} />
        <Progress profile={profile} />
        <Story s={s} order={order} names={playerNames(s)} />
        <ClipButton />
        <button
          autoFocus={order.length <= 4}
          className="primary w-full"
          disabled={s.online?.ready[0]}
          onClick={() => (pool ? leave() : send({ type: 'RESTART', deal: deal() }))}
        >
          <RotateCcw />{' '}
          {pool
            ? pool === 'rank'
              ? 'Back to arena'
              : 'Bracket · ' + (s.online?.champion ?? '') + ' advances'
            : s.online
              ? s.online.ready[0]
                ? 'Waiting for others…'
                : 'Rematch'
              : 'Play again'}
        </button>
        <button className="home-link" onClick={() => send({ type: 'HOME', deal: deal() })}>
          <House size={17} /> Main menu
        </button>
      </div>
    </div>
  )
}
function setting(name: string) {
  try {
    return localStorage.getItem('auction.' + name)
  } catch {
    return null
  }
}
function restoreSolo() {
  try {
    const save = JSON.parse(setting('solo4') ?? 'null')
    if (
      !location.search &&
      save?.expires > Date.now() &&
      !save.state.online &&
      ['INSPECT', 'BIDDING', 'REVEAL'].includes(save.state.phase) &&
      items[save.state.index]
    )
      return { ...save.state, paused: false } as State
  } catch {}
  return initial(deal())
}
function App() {
  const [locale, localize] = useState(language)
  const [solo, local] = useReducer(reducer, undefined, restoreSolo)
  const account = useAccount()
  const { profile } = account
  const room = useRoom(profile?.handle)
  const social = useSocial(profile?.handle)
  const [setup, configure] = useState(readSetup)
  const config = profile ? { ...setup, look: profile.look } : setup
  const [roomSetup, preselect] = useState<typeof setup>()
  const [practice, practiceOnly] = useState(false)
  const [announce, talk] = useState(() => setting('announce') !== 'false')
  useEffect(() => {
    save('setup', setup)
    save('announce', announce)
  }, [setup, announce])
  const [tour, guide] = useState(-1)
  const [seen, setSeen] = useState(() => setting('tour') === 'true')
  function finishTour() {
    guide(-1)
    setSeen(true)
    try {
      localStorage.setItem('auction.tour', 'true')
    } catch {}
  }
  const live = room.frame?.game
  const s: State = live ?? (previewBid(tour) ? { ...solo, phase: 'BIDDING' } : solo)
  const send: Send = live ? room.send : local
  const menu = s.phase === 'MENU'
  const [invite, setInvite] = useState(inviteCode)
  const [panel, setModal] = useState<Panel | null>(
    params.has('friends') || params.has('watch')
      ? 'Arena'
      : new URLSearchParams(location.search).has('account')
        ? 'Account'
        : inviteCode || new URLSearchParams(location.search).has('multiplayer')
          ? 'Multiplayer'
          : null,
  )
  const modal =
    room.error || (!live && room.frame) ? 'Multiplayer' : live && panel === 'Multiplayer' ? null : panel
  useEffect(() => {
    if (live) {
      setModal(null)
      audio.play('metal', 0.55)
    }
    if (!live && room.frame) setModal('Multiplayer')
  }, [!!live])
  useEffect(() => {
    if (room.frame && invite) {
      history.replaceState(null, '', location.pathname)
      setInvite('')
    }
  }, [!!room.frame])
  const [muted, mute] = useState(() => setting('mute') === 'true')
  const [volume, setVolume] = useState(() => Number(setting('volume') ?? 0.6))
  const [reduce, setReduce] = useState(() =>
    setting('motion') === null
      ? matchMedia('(prefers-reduced-motion: reduce)').matches
      : setting('motion') === 'true',
  )
  useEffect(() => {
    try {
      localStorage.setItem('auction.mute', String(muted))
      localStorage.setItem('auction.volume', String(volume))
      localStorage.setItem('auction.motion', String(reduce))
    } catch {
      /* Some file viewers block storage. */
    }
  }, [volume, muted, reduce])
  const { item, boom, net } = s.opened ? result(s) : { item: null, boom: false, net: 0 }
  const bidding = s.phase === 'BIDDING',
    opening = s.phase === 'REVEAL' && !s.opened,
    seconds = Math.ceil(s.time / 1000)
  useReplay(s)
  useDrama(s, announce && !muted && tour < 0 && volume > 0)
  useEffect(() => {
    if (profile && live) {
      if (s.opened) void account.request('me', {}, true)
    } else if (!profile) award(s)
  }, [s.match, s.round, s.opened, s.phase])
  useEffect(() => {
    if (!menu || room.frame || room.connecting || account.busy) return
    const refresh = () => {
      if (!document.hidden) void account.request('me', {}, true)
    }
    window.addEventListener('focus', refresh)
    document.addEventListener('visibilitychange', refresh)
    return () => {
      window.removeEventListener('focus', refresh)
      document.removeEventListener('visibilitychange', refresh)
    }
  }, [menu, !!room.frame, room.connecting, account.busy])
  useEffect(() => {
    if (
      !room.frame &&
      !room.connecting &&
      !account.busy &&
      !account.error &&
      menu &&
      !params.has('watch') &&
      !params.has('account') &&
      !params.has('friends')
    )
      room.restore()
  }, [account.busy, profile?.handle, account.error])
  const checkpoint = useRef(0)
  useEffect(() => {
    if (tour >= 0 || live || room.frame) return
    if (['MENU', 'GAME_OVER'].includes(solo.phase)) {
      save('solo4', null)
      return
    }
    if (solo.phase === 'BIDDING' && Date.now() - checkpoint.current < 350) return
    checkpoint.current = Date.now()
    save('solo4', { state: solo, expires: Date.now() + 86400000 })
  }, [solo, live, tour])
  const lastPhase = useRef(s.phase)
  const dialog = useRef<HTMLDialogElement>(null)
  function startRanked(choice = config) {
    if (!profile) return
    local({ type: 'HOME', deal: deal() })
    room.connect(profile.handle, undefined, choice, true)
  }
  function play(choice: typeof setup, replay = false) {
    practiceOnly(replay)
    if (!replay) configure({ ...setup, mode: choice.mode, venue: choice.venue })
    if (modal) show(null)
    const teach = !seen || replay
    if (teach) guide(0)
    if (profile && !teach) startRanked(choice)
    else {
      local({ type: 'CONFIG', config: choice })
      local({ type: 'READY' })
    }
    audio.play('metal', 0.55)
  }
  function home() {
    setModal(null)
    room.leave()
    local({ type: 'HOME', deal: deal() })
  }
  useEffect(() => {
    if (live || tour >= 0 || (!bidding && !opening && !s.preview) || s.paused) return
    let start = performance.now()
    const id = setInterval(() => {
      const now = performance.now()
      send({ type: 'TICK', ms: now - start, r: Math.random() })
      start = now
    }, 50)
    return () => clearInterval(id)
  }, [bidding, opening, !!s.preview, s.paused, !!live, tour])
  useEffect(() => {
    if (s.phase === 'REVEAL' && lastPhase.current !== 'REVEAL') {
      if (!reduce) haptic('slam')
      audio.play('gavel', 0.75 + Math.min(1.2, s.price / 700))
      audio.play('creak')
    }
    lastPhase.current = s.phase
  }, [s.phase])
  useEffect(() => {
    if (!s.opened) return
    if (!reduce) haptic(boom || net < 0 ? 'loss' : 'win')
    if (boom) {
      audio.play('boom')
      return
    }
    audio.play('launch')
    const id = setTimeout(() => audio.play(net > 0 ? 'win' : 'bust'), 370)
    return () => clearTimeout(id)
  }, [s.opened])
  useEffect(() => {
    if (bidding && s.leader !== null) {
      audio.play('metal', 0.6)
      if (s.leader === 0 && !reduce) haptic('bid')
    }
  }, [s.price, s.leader, bidding])
  useEffect(() => {
    if (bidding && tour < 0) {
      audio.play('clock')
      if (seconds === 3) audio.play('breath')
    }
  }, [bidding, seconds])
  useEffect(() => {
    audio.muted = muted
    audio.volume = volume
    audio.level()
  }, [muted, volume])
  useEffect(() => {
    if (modal) dialog.current?.showModal()
    else dialog.current?.close()
  }, [modal])
  function show(m: typeof modal) {
    if (modal === 'Account' && (invite || new URLSearchParams(location.search).has('account'))) {
      history.replaceState(null, '', invite ? '/?room=' + encodeURIComponent(invite) : '/')
      if (!m && invite) m = 'Multiplayer'
    }
    if (modal === 'Multiplayer') preselect(undefined)
    if (modal === 'Multiplayer' && !m) {
      room.leave()
      setInvite('')
      if (location.search) history.replaceState(null, '', location.pathname)
    }
    setModal(m)
    if (!menu && !live) send({ type: m ? 'PAUSE' : 'RESUME' })
  }
  return (
    <main
      style={{ '--tier': hues[s.tier], '--heat': Math.min(1, s.price / 1000) } as CSSProperties}
      className={`${reduce ? 'reduced' : ''} ${opening ? 'impact' : ''} ${bidding && seconds <= 3 ? 'urgent' : ''} ${s.opened && boom ? 'explosion' : ''}`}
      onPointerDownCapture={() => audio.unlock()}
      onKeyDownCapture={() => audio.unlock()}
      onClickCapture={(e) => {
        if ((e.target as HTMLElement).closest('button:enabled')) audio.play('click')
      }}
      onPointerOver={(e) => {
        const btn = (e.target as Element).closest('button:enabled')
        if (btn && !(e.relatedTarget instanceof Node && btn.contains(e.relatedTarget))) audio.play('hover')
      }}
    >
      {room.offline && (
        <div role="status" className="resuming">
          Reconnecting… <button onClick={home}>Leave</button>
        </div>
      )}
      {menu ? (
        <Menu
          look={config.look}
          paused={!!modal}
          reduced={reduce}
          account={account}
          alerts={social.count}
          blocked={account.busy || room.connecting}
          play={() => show('Choose a mode')}
          show={show}
          muted={muted}
          toggle={() => mute(!muted)}
        />
      ) : (
        <>
          <header inert={s.phase === 'GAME_OVER'}>
            <div className="header-inner flex items-center justify-between">
              <h1>
                <Art index={23} />
                <span>
                  Silent <em>Auction</em>
                </span>
              </h1>
              <div className="round">
                <div>
                  Round <strong>{pad(s.round)}</strong>{' '}
                  <span>{sudden(s) ? '· KO' : rounds(s) === Infinity ? '· ∞' : '/ ' + pad(rounds(s))}</span>
                </div>
                <div className="bars">
                  {Array.from({ length: Number.isFinite(rounds(s)) ? rounds(s) : 0 }, (_, i) => i + 1).map(
                    (n) => (
                      <i key={n} className={n <= s.round ? 'on' : ''} />
                    ),
                  )}
                </div>
              </div>
              <nav className="flex items-center">
                <button className="help" aria-label="How to play" onClick={() => show('How to play')}>
                  <CircleHelp />
                  <span>How to play</span>
                </button>
                <button className="icon" aria-label={muted ? 'Unmute' : 'Mute'} onClick={() => mute(!muted)}>
                  {muted ? <VolumeX /> : <Volume2 />}
                </button>
                <button className="icon" aria-label="Settings" onClick={() => show('Settings')}>
                  <Settings />
                </button>
              </nav>
            </div>
          </header>
          <div
            className={
              'room venue-' +
              s.venue +
              (s.cash.length > 4 ? ' crowd' : '') +
              (s.online?.six?.event === 9 && s.online.six.left ? ' haunt6' : '')
            }
          >
            <div className="stage">
              <Venue place={s.venue} />
              <TableFX s={s} />
              <PartyPanel key={s.match + s.round} s={s} post={room.post} />
              {s.online?.impostor && (
                <div className="plant">
                  Mislead{' '}
                  {s.cash
                    .map((_, i) => i)
                    .slice(1)
                    .map((target) => (
                      <button
                        key={target}
                        onClick={() => room.post({ type: 'FAKE', target, round: s.round })}
                      >
                        {playerNames(s)[target]}
                      </button>
                    ))}
                </div>
              )}
              <Stage
                venue={s.venue}
                storage={s.mode.startsWith('Storage Wars')}
                garage={s.online ? s.online.garage : s.preview ? s.cargo : undefined}
                players={s.looks}
                gear={s.online?.gear}
                leader={s.leader}
                allIn={s.leader !== null && s.price === s.cash[s.leader]}
                boom={boom}
                winner={s.phase === 'GAME_OVER' ? standings(s)[0] : undefined}
                cargo={s.cargo}
                tier={s.tier}
                golden={golden(s)}
                round={s.round}
                index={s.index}
                scanIcon={s.online?.icon}
                tool={s.tool}
                opened={s.opened}
                opening={opening}
                color={item?.revealColor ?? '#ffbb3c'}
                urgent={bidding && seconds <= 3}
                price={s.price}
                scanning={!s.opened && s.tool === 'X-Ray Strip'}
                paused={s.paused}
                reduced={reduce}
              />
              {bidding && s.leader !== null && (
                <div
                  className="bid-pop"
                  key={s.price}
                  style={{
                    ...avatarFor(s, s.leader),
                    boxShadow: effect(s, 7) ? '0 0 20px ' + effect(s, 7) : undefined,
                    borderColor: effect(s, 7),
                  }}
                >
                  <Look value={s.looks[s.leader]} />
                  <span>{playerNames(s)[s.leader]}</span> {money(s.price)}
                </div>
              )}
              {opening && !reduce && (
                <div className="hammer">
                  <Art index={23} />
                </div>
              )}
              {s.opened && s.phase === 'REVEAL' && profile && live && (
                <div className="earn-toast" key={s.match + s.round}>
                  {team(s, 0, s.leader) ? 'Collected · ' : ''}+{team(s, 0, s.leader) && net > 0 ? 15 : 5}{' '}
                  coins
                </div>
              )}
              {s.opened && s.phase !== 'GAME_OVER' && (
                <Market s={s} send={send} ranked={!!room.frame?.lobby.pool} />
              )}
              {((!s.opened && s.event) || s.online?.secret || s.online?.jammed) && (
                <div className="table-event">
                  {s.online?.secret || s.event || s.online?.jammed + ' · Audience forced pass'}
                </div>
              )}
              {!!s.online?.peers?.length && s.phase !== 'GAME_OVER' && (
                <DuoVoice key={s.match} game={s} post={room.post} />
              )}
              {!s.opened && !opening && s.spies[0] && (
                <details className="spy">
                  <summary>Spy · {playerNames(s)[s.spies[0].seat]}</summary>
                  <Hint clue={s.spies[0].clue} />
                </details>
              )}
              <div className="phase" role="status">
                {s.opened ? null : bidding ? (
                  <div className="clock">
                    <div>
                      <Radio />
                      {seconds <= 1 ? 'Going twice…' : seconds <= 3 ? 'Going once…' : 'Live bidding'}{' '}
                      <strong>{pad(seconds)}s</strong>
                    </div>
                    <i style={{ transform: 'scaleX(' + s.time / (s.limit ?? 10000) + ')' }} />
                  </div>
                ) : (
                  <div className="phase-pill">
                    {opening ? (
                      <>
                        <Gavel />
                        {s.leader === null ? 'Unsold' : 'Sold!'}
                      </>
                    ) : (
                      <>
                        <ScanLine />
                        {s.insured[0]
                          ? 'Insured' + (s.online ? ' · ' + s.online.wait + 's' : '')
                          : s.debt[0]
                            ? 'Owe ' + money(s.debt[0]) + (s.online ? ' · ' + s.online.wait + 's' : '')
                            : s.online
                              ? 'Inspect · ' + s.online.wait + 's'
                              : 'Inspection phase'}
                      </>
                    )}
                  </div>
                )}
              </div>
            </div>
            <div className="sides">
              <Bidders s={s} />
              {s.opened ? (
                <Secrets s={s} />
              ) : (
                <TableTalk
                  key={s.round}
                  s={s}
                  react={(face) => send({ type: 'REACT', face })}
                  say={(phrase) => room.post({ type: 'SAY', phrase, round: s.round })}
                />
              )}
            </div>
          </div>
          <footer inert={s.phase === 'GAME_OVER'}>
            {s.opened ? (
              <Outcome s={s} send={send} />
            ) : opening ? (
              <div className="console waiting">
                <Art index={23} />
                Opening lot {pad(s.round)}…
              </div>
            ) : (
              <Controls s={s} send={send} />
            )}
          </footer>
          {s.opened && !reduce && s.phase !== 'GAME_OVER' && (
            <Burst tint={effect(s, 6)} boom={boom} win={net > 0} />
          )}
          {s.phase === 'GAME_OVER' && (
            <End
              s={s}
              send={send}
              profile={profile}
              pool={room.frame?.lobby.pool}
              leave={() => {
                home()
                show('Arena')
              }}
            />
          )}
        </>
      )}
      {tour >= 0 && (
        <Tour
          volume={muted ? 0 : volume}
          mode={solo.mode}
          step={tour}
          move={guide}
          finish={() => {
            finishTour()
            if (practice) {
              home()
              show('Choose a mode')
            } else startRanked()
          }}
        />
      )}
      <dialog
        aria-label={modal ?? undefined}
        ref={dialog}
        onCancel={(e) => {
          e.preventDefault()
          if (!room.frame || live) show(null)
        }}
        onClick={(e) => {
          if (e.target === dialog.current && (!room.frame || live)) show(null)
        }}
      >
        <div className="dialog">
          <button className="icon close" aria-label="Close" onClick={() => show(null)}>
            <X />
          </button>
          {room.offline && <p role="status">Reconnecting to your seat…</p>}
          <h3>{modal === 'Multiplayer' && room.frame ? 'Room lobby' : modal}</h3>
          {live && <p className="network-warning">Live room · The clock keeps running.</p>}
          {modal === 'Choose a mode' ? (
            <PlaySetup
              config={config}
              blocked={account.busy || room.connecting}
              solo={play}
              host={(choice) => {
                preselect(choice)
                show('Multiplayer')
              }}
            />
          ) : ['Inventory', 'Shop', 'Daily', 'Battle Pass', 'Reward vault'].includes(modal ?? '') ? (
            <Vault
              initialTab={Math.max(0, ['Inventory', 'Shop', 'Daily', 'Battle Pass'].indexOf(modal ?? ''))}
              account={account}
              signIn={() => show('Account')}
              reduced={reduce}
            />
          ) : modal === 'Arena' || modal === 'Ranked' || modal === 'Friends' ? (
            <Arena
              initialTab={modal === 'Friends' ? 1 : modal === 'Ranked' ? 0 : undefined}
              room={room}
              social={social}
              signIn={() => show('Account')}
            />
          ) : modal === 'Account' ? (
            <AccountPanel account={account} look={config.look} show={show} />
          ) : modal === 'Leaderboard' ? (
            <Leaderboard profile={profile} show={show} />
          ) : modal === 'Bidder Club' ? (
            <Club
              config={config}
              profile={profile}
              busy={account.busy}
              error={account.error}
              account={import.meta.env.VITE_TABLE_API ? () => show('Account') : undefined}
              change={(next) => {
                if (!profile) configure(next)
                else if (next.look !== profile.look)
                  void account.request('look', { look: next.look, handle: profile.handle })
                else configure({ ...next, look: setup.look })
              }}
              done={() => show(null)}
            />
          ) : modal === 'Multiplayer' ? (
            account.busy ? (
              <p>Connecting…</p>
            ) : (
              <>
                {invite && !room.frame && !room.connecting && !profile && import.meta.env.VITE_TABLE_API && (
                  <button
                    className="club-online w-full"
                    onClick={() => {
                      room.leave()
                      show('Account')
                    }}
                  >
                    Sign in to earn ranked XP
                  </button>
                )}
                <Multiplayer
                  initialSetup={roomSetup}
                  social={social}
                  room={room}
                  invite={invite}
                  close={() => show(null)}
                  portrait={portrait}
                />
              </>
            )
          ) : modal === 'How to play' ? (
            <>
              <Tutorial
                menu={menu}
                finish={
                  menu
                    ? () => {
                        finishTour()
                        show('Choose a mode')
                      }
                    : () => show(null)
                }
              />
              {menu && (
                <button className="home-link" onClick={() => play({ ...config, mode: 'Classic' }, true)}>
                  <ScanLine size={18} /> Guided table tour
                </button>
              )}
            </>
          ) : modal === 'About' ? (
            <>
              <div className="lesson-art">
                <Art index={23} />
                <strong>SILENT AUCTION</strong>
              </div>
              <p>
                An underground blind auction for up to eight friends. AI rivals fill empty seats. Every crate
                has a secret. Every bidder has a reason to lie.
              </p>
              <p>
                Version 6.0 · 30 modes, {items.length} possible finds and one tool per round. All money is
                fictional. Solo play works offline. Multiplayer needs a shared server.
              </p>
              <button className="primary w-full" onClick={() => show('How to play')}>
                How to play
              </button>
            </>
          ) : modal === 'Leave auction?' ? (
            <>
              <p>
                {live
                  ? 'An AI bidder takes your seat. The other bidders can finish the game.'
                  : 'Returning to the main menu ends this game and clears the scores.'}
              </p>
              <button className="primary w-full" onClick={() => show(null)}>
                Resume
              </button>
              <button className="home-link" onClick={home}>
                <House size={18} />
                {live ? 'Leave room' : 'End game and leave'}
              </button>
            </>
          ) : modal === '3D Collection' ? (
            <Gallery reduced={reduce} />
          ) : (
            <>
              <label>
                Language{' '}
                <select
                  className="language5"
                  value={locale}
                  onChange={(e) => {
                    setLanguage(e.target.value)
                    localize(e.target.value)
                  }}
                >
                  <option value="en">English</option>
                  <option value="sr">Srpski</option>
                </select>
              </label>
              <label>
                Sound volume{' '}
                <input
                  aria-label="Volume"
                  type="range"
                  min="0"
                  max="1"
                  step=".05"
                  value={volume}
                  onChange={(e) => {
                    setVolume(Number(e.target.value))
                    mute(false)
                  }}
                />
              </label>
              <label>
                Mute audio
                <input type="checkbox" checked={muted} onChange={() => mute(!muted)} />
              </label>
              <label>
                Live auctioneer
                <input type="checkbox" checked={announce} onChange={(e) => talk(e.target.checked)} />
              </label>
              <Quality />
              <label>
                Reduce motion
                <input type="checkbox" checked={reduce} onChange={() => setReduce(!reduce)} />
              </label>
              <button className="primary w-full" onClick={() => show(null)}>
                {menu ? 'Done' : 'Back to game'}
              </button>
              {!menu && (
                <button className="home-link" onClick={() => show('Leave auction?')}>
                  <House size={17} /> Main menu
                </button>
              )}
            </>
          )}
        </div>
      </dialog>
    </main>
  )
}
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
