import { useRef, useState, useEffect } from 'react'
import { QRCodeSVG } from 'qrcode.react'
import { QrCode, Dices, X, Trophy, Flame, Timer, Users } from 'lucide-react'
import { capacity, modes, venues, standard, type House, type Settings } from './rules'
import { missions, noises, attacks, edicts, honours } from './party'
import type { Lobby, Request } from './protocol'
import { money, result, type State } from './game'
import { audio } from './audio'
import { SixPanel, SixFX, sixNotice } from './SixPanel'
import { voices } from './season'
import { names } from './bidders'

export function HouseRules({ config, change }: { config: Settings; change: (c: Settings) => void }) {
  const h = config.house ?? standard
  const update = (patch: Partial<House>) => change({ ...config, house: { ...h, ...patch } })
  const fixed = [
    'Sudden Death',
    'Endless Auction',
    'Russian Roulette',
    'Russian Auction',
    '1v1 Duel',
  ].includes(config.mode)
  const customCash = !['Sudden Death', 'Boss Auction', 'Millionaire', 'Mystery Duo'].includes(config.mode)
  const allowCards = !['Mystery Duo', '1v1 Duel', 'Team Battle', 'Sudden Death', 'Boss Auction'].includes(
    config.mode,
  )
  const fields = [
    ['rounds', 'Rounds', [3, 5, 7, 10], fixed],
    ['cash', 'Starting cash', [500, 1000, 2000, 5000], !customCash],
    ['seconds', 'Bid clock', [6, 10, 15, 20], false],
    [
      'bombs',
      'Bomb chance',
      [0, 8, 15, 25],
      ['Russian Roulette', 'Storage Wars', 'Storage Wars 2.0'].includes(config.mode),
    ],
  ] as const
  return (
    <details className="house-rules">
      <summary>House rules · {h.seconds}s</summary>
      {fields.map(
        ([key, label, options, disabled]) =>
          !disabled && (
            <label key={key}>
              {label}
              <select value={h[key]} onChange={(e) => update({ [key]: Number(e.target.value) })}>
                {options.map((n) => (
                  <option key={n} value={n}>
                    {key === 'cash' ? money(n) : n + (key === 'bombs' ? '%' : key === 'seconds' ? 's' : '')}
                  </option>
                ))}
              </select>
            </label>
          ),
      )}
      <label>
        Auto rematch when everyone agrees
        <input type="checkbox" checked={h.auto} onChange={(e) => update({ auto: e.target.checked })} />
      </label>
      {allowCards && (
        <>
          {' '}
          {config.mode !== 'Absolute Chaos' && (
            <label>
              Event chance
              <select value={h.frequency ?? 0} onChange={(e) => update({ frequency: +e.target.value })}>
                {[0, 25, 50, 100].map((n) => (
                  <option key={n} value={n}>
                    {n}%
                  </option>
                ))}
              </select>
            </label>
          )}
          <label>
            Cards
            <input
              type="checkbox"
              checked={h.cards !== false}
              onChange={(e) => update({ cards: e.target.checked })}
            />
          </label>
        </>
      )}
      <label>
        Silas
        <select value={h.voice ?? 0} onChange={(e) => update({ voice: +e.target.value })}>
          {voices.map((v, i) => (
            <option key={v} value={i}>
              {v}
            </option>
          ))}
        </select>
      </label>
      <p>Special mode rules override house rules. Custom games are unranked.</p>
    </details>
  )
}
export function PartyLobby({ lobby, url, post }: { lobby: Lobby; url: string; post: (a: Request) => void }) {
  const me = lobby.members.find((m) => m.seat === lobby.me)
  const pick = me?.vote ?? lobby.config!
  const h = lobby.config?.house ?? standard
  const [qr, show] = useState(false)
  return (
    <div className="party-lobby">
      <button className="qr-button" onClick={() => show(!qr)}>
        <QrCode size={17} />
        Scan to join
      </button>
      {qr && <QRCodeSVG title="Room invite" value={url} marginSize={4} size={168} />}
      <details className="house-rules">
        <summary>Vote on mode & venue · {lobby.members.filter((m) => m.vote).length} votes</summary>
        {(['mode', 'venue'] as const).map((key) => (
          <label key={key}>
            {key === 'mode' ? 'Mode' : 'Venue'}
            <select
              value={pick[key]}
              onChange={(e) =>
                post({ type: 'VOTE', mode: pick.mode, venue: pick.venue, [key]: e.target.value })
              }
            >
              {(key === 'mode'
                ? modes.filter((m) => capacity(m) > Math.max(...lobby.members.map((x) => x.seat)))
                : venues
              ).map((v) => (
                <option key={v} value={v}>
                  {v} ({lobby.members.filter((x) => x.vote?.[key] === v).length})
                </option>
              ))}
            </select>
          </label>
        ))}
        <button onClick={() => post({ type: 'VOTE', mode: pick.mode, venue: pick.venue })}>
          Vote for this pair
        </button>
        <p>Most votes win at launch. Ties favour the original setup.</p>
      </details>
      <small>
        {h.seconds}s clock · {h.auto ? 'Auto rematch' : 'Return to lobby'} · {h.bombs}% base bomb chance
      </small>
    </div>
  )
}
type Props = { s: State; post: (a: Request) => void }
export function PartyPanel({ s, post }: Props) {
  const p = s.online?.party,
    ref = useRef<HTMLDialogElement>(null)
  const [target, choose] = useState(1)
  const [last, report] = useState('')
  const playing = s.phase === 'BIDDING',
    inspect = s.phase === 'INSPECT'
  const people = s.online?.names ?? names
  const participants = s.humans?.filter((i) => i !== 0) ?? []
  const audioId = p?.sound?.id
  useEffect(() => {
    if (p?.sound) audio.play((['win', 'bust', 'boom', 'heartbeat'] as const)[p.sound.index], 0.45)
  }, [audioId, s.round])
  useEffect(() => {
    ref.current?.close()
    report('')
  }, [s.phase, s.round])
  const x = s.online?.six
  useEffect(() => {
    if (x?.closing && s.leader === 0 && !ref.current?.open) ref.current?.showModal()
  }, [!!x?.closing])
  const preview = s.online?.previewMs ?? s.preview ?? 0
  if (!p)
    return preview > 0 ? (
      <div className="party-notice">
        <Timer size={15} />
        Drag to inspect · {Math.ceil(preview / 1000)}s
      </div>
    ) : null
  if (s.phase === 'GAME_OVER' || (s.phase === 'REVEAL' && !s.opened)) return null
  const send = (move: string, id = target) => {
    post({ type: 'PARTY', move, target: id, round: s.round })
    if (move !== 'sound') ref.current?.close()
    report(move === 'sound' ? noises[id] : '')
  }
  const king = s.mode === 'King of the Table' && s.opened && s.leader === 0
  const notice =
    preview > 0
      ? 'Drag to inspect · ' + Math.ceil(preview / 1000) + 's'
      : p.fuse !== undefined
        ? '🔥 ' + people[p.fuse] + ' · Fuse'
        : p.mission !== undefined
          ? missions[p.mission]
          : s.mode === 'Trust Issues'
            ? p.paired !== undefined
              ? people[p.paired] + ' · ' + (p.steal ? 'Steal' : 'Share')
              : p.requests.length
                ? 'Partnership requested'
                : 'Choose a partner'
            : sixNotice(s) || p.news
  const to = participants.includes(target) ? target : participants[0]
  const showTarget = (humans = false) => (
    <select aria-label="Target" value={humans ? to : target} onChange={(e) => choose(+e.target.value)}>
      {people.map((name, i) =>
        i > 0 && (!humans || participants.includes(i)) ? (
          <option value={i} key={i}>
            {name}
            {p.requests.includes(i) ? ' ✓' : ''}
          </option>
        ) : null,
      )}
    </select>
  )
  return (
    <>
      <SixFX s={s} post={post} />
      {p.dark && playing && <div className="party-dark">Blackout</div>}
      {notice && !s.opened && <div className="party-notice">{notice}</div>}
      {p.fuse === 0 && playing && (
        <button
          disabled={!!p.cooldown || !participants.length}
          className="toss"
          onClick={() => send('toss', to)}
        >
          <Flame size={15} />
          Pass to {people[to]}
        </button>
      )}
      {(!s.opened || king || !!p.effects.length || !!x?.log.length || s.mode === 'The Mole') && (
        <button className="party-launch" onClick={() => ref.current?.showModal()}>
          <Dices size={17} />
          {king
            ? 'Rule'
            : s.mode === 'The Mole' && s.opened && result(s).over
              ? 'Vote'
              : s.opened
                ? 'Report'
                : 'Party'}
        </button>
      )}
      <dialog className="party-dialog" ref={ref}>
        <div className="dialog">
          <button className="icon close" aria-label="Close party" onClick={() => ref.current?.close()}>
            <X />
          </button>
          <h3>{s.opened ? 'Round report' : 'Party tricks'}</h3>
          {x && <SixPanel s={s} post={post} />}
          {king && (
            <>
              <h4>Choose the next rule</h4>
              <div>
                {edicts.map((name, i) => (
                  <button key={name} aria-pressed={s.edict === i} onClick={() => send('edict', i)}>
                    {name}
                  </button>
                ))}
              </div>
            </>
          )}
          {p.effects.map((v, i) => (
            <p key={i}>{v}</p>
          ))}
          {!s.opened && !x?.closing && (
            <>
              {notice && notice !== x?.role && <p>{notice}</p>}
              {s.mode === 'Trust Issues' && (
                <>
                  {inspect && p.paired === undefined && (
                    <>
                      {showTarget(true)}
                      <button disabled={!participants.length} onClick={() => send('pair', to)}>
                        Offer / accept pact
                      </button>
                      <p>Both partners must choose each other. A check means they chose you.</p>
                    </>
                  )}
                  {p.paired !== undefined && playing && (
                    <button onClick={() => send('steal', 0)}>
                      {p.steal ? 'Switch to share' : 'Betray partner'}
                    </button>
                  )}
                </>
              )}
              {p.fuse !== undefined && (
                <>
                  {showTarget(true)}
                  <button
                    disabled={!playing || p.fuse !== 0 || !!p.cooldown || !participants.length}
                    onClick={() => send('toss', to)}
                  >
                    Pass fuse
                  </button>
                </>
              )}
              {p.dirty && s.mode !== '1v1 Duel' && (
                <>
                  <h4>Bluff about the value</h4>
                  <div>
                    {['rich', 'junk'].map((move, i) => (
                      <button disabled={!!p.claims[0]} key={move} onClick={() => send(move, 0)}>
                        {i ? 'Under $500' : '$500 or more'}
                      </button>
                    ))}
                  </div>
                  <h4>{p.used ? 'Played · ' + p.used : 'One trick during bidding'}</h4>
                  {showTarget()}
                  <div>
                    {attacks.map((move) => (
                      <button
                        key={move}
                        disabled={!playing || !!p.used || (move === 'Call bluff' && !p.claims[target])}
                        onClick={() => send(move)}
                      >
                        {move}
                      </button>
                    ))}
                  </div>
                  <p>
                    Mirror blocks and reflects the next attack. Call bluff pays $150 for catching a lie or
                    costs $100.
                  </p>
                </>
              )}
              <h4>Soundboard</h4>
              <div>
                {noises.map((v, i) => (
                  <button key={v} onClick={() => send('sound', i)}>
                    {v}
                  </button>
                ))}
              </div>
              <small>{last}</small>
            </>
          )}
        </div>
      </dialog>
    </>
  )
}

export function Honours({ s }: { s: State }) {
  const labels = s.online?.names ?? names
  const awards = honours(s.awards ?? [])
  if (!awards.length) return null
  return (
    <details className="honours">
      <summary>
        <Trophy size={16} /> Silas awards · {awards.length}
      </summary>
      {awards.map((a) => (
        <div key={a.title}>
          <b>{a.title}</b>
          <span>{a.winners.map((i) => labels[i]).join(', ')}</span>
        </div>
      ))}
    </details>
  )
}
