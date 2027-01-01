import { useState, useEffect } from 'react'
import { result, money, type State } from './game'
import { sounds } from './items'
import { cards, events, contracts, type SixMove } from './season'
import type { Request } from './protocol'
import { audio } from './audio'
import { Shape } from './Crate'
const tips = [
  'Reflect a hostile move',
  'Stop a rival for 3s',
  'Undo the last bid',
  'Block hostile moves',
  'See their cash and cards',
  'Fake a blast on their screen',
  'Reveal the silhouette',
  'Steal a random card',
  'Repeat the last card',
  'Survive one bomb',
]
type Props = { s: State; post: (a: Request) => void }
export function SixFX({ s, post }: Props) {
  const v = s.online?.six
  useEffect(() => {
    if (v?.flash) audio.play('boom', 0.5)
  }, [v?.flash])
  useEffect(() => {
    if (v?.event === 9) audio.play('creak')
    else if (v?.event !== undefined) audio.play('gavel')
  }, [v?.event])
  if (!v || s.opened || s.phase === 'REVEAL') return null
  const send = (op: string) => post({ type: 'SIX', op, round: s.round })
  return (
    <>
      {v.flash && <div className="blast6">BOOM!</div>}
      {v.left > 0 && v.event === 1 && <div className="party-dark">Power Outage</div>}
      {v.frozen && <div className="ice6">Frozen</div>}
      {v.left > 0 && v.event === 0 && (
        <button className="toss" onClick={() => send('hide')}>
          {v.peek === 'Cash hidden' ? 'Cash hidden' : 'Hide cash'} · {Math.ceil(v.left / 1000)}
        </button>
      )}
      {v.left > 0 && v.event === 2 && v.collected < 5 && (
        <div className="rain6">
          {[0, 1, 2, 3, 4].slice(v.collected).map((n) => (
            <button
              key={n}
              style={{ left: 10 + 17 * n + '%', animationDelay: -n * 0.38 + 's' }}
              onClick={() => send('collect')}
            >
              $25
            </button>
          ))}
        </div>
      )}
      {v.boxes.length > 0 && (
        <div className="boxes6">
          <b>{v.role}</b>
          {v.boxes.map((n) => (
            <button
              key={n}
              disabled={!v.picker}
              onClick={() => post({ type: 'SIX', op: 'pick', round: s.round, n })}
            >
              #{n}
            </button>
          ))}
        </div>
      )}
    </>
  )
}
export function SixPanel({ s, post }: Props) {
  const x = s.online!.six!,
    people = s.online!.names
  const humans = (s.humans ?? []).filter((i) => i !== 0)
  const [who, pick] = useState(humans[0]),
    [kind, select] = useState(0),
    [amount, price] = useState(100),
    [trust, shake] = useState(false)
  const to = humans.includes(who) ? who : humans[0]
  const send = (op: string, fields: Partial<SixMove> = {}) =>
    post({ type: 'SIX', op, round: s.round, to, ...fields })
  const closing = x.closing > 0
  const trading = s.mode !== 'Deal or Steal' || closing
  const vote = s.mode === 'The Mole' && s.opened && result(s).over
  const target = (
    <select aria-label="Player" value={to} onChange={(e) => pick(+e.target.value)}>
      {humans.map((i) => (
        <option translate="no" key={i} value={i}>
          {people[i]}
        </option>
      ))}
    </select>
  )
  if (s.opened)
    return (
      <>
        {vote && (
          <>
            <h4>Who is the mole?</h4>
            {target}
            <button onClick={() => send('vote')}>Vote {people[x.vote]}</button>
          </>
        )}
        {x.log.map((v, i) => (
          <p key={i}>{v}</p>
        ))}
      </>
    )
  if (!s.online?.party?.dirty || s.mode === '1v1 Duel') return null
  return (
    <section className="six-panel">
      <h4>{closing ? 'Resell crate' : trading ? 'Negotiations' : 'Resale opens after bidding'}</h4>
      {x.role && (
        <b>
          {x.role}
          {s.mode === 'The Mole' && x.pot > 0 ? ' · ' + money(x.pot) : ''}
        </b>
      )}
      {x.peek && <p>{x.peek}</p>}
      {target}
      {s.mode === 'Gift of Death' && <button onClick={() => send('gift')}>Gift → {people[x.target]}</button>}
      {s.mode === 'Bank Heist' && (
        <button aria-pressed={x.betray} onClick={() => send('run')}>
          {money(x.pot)} · {x.betray ? 'Run' : 'Split'}
        </button>
      )}
      {x.offers.map((o) => (
        <aside key={o.id}>
          <b>
            {people[o.from]} · {contracts[o.kind]}
          </b>{' '}
          {o.kind === 2 ? '50%' : money(o.amount)} · {o.trust ? 'Handshake' : 'Contract'}
          <button onClick={() => send('accept', { n: o.id })}>Accept</button>
          <button onClick={() => send('decline', { n: o.id })}>Decline</button>
        </aside>
      ))}
      {x.signed ? (
        <aside>
          {contracts[x.signed.kind]} · {x.signed.trust ? 'Handshake' : 'Contract'}
          {x.signed.trust && x.signed.from === 0 && s.mode !== 'Bank Heist' && (
            <button aria-pressed={x.betray} onClick={() => send('betray')}>
              {x.betray ? 'Keep promise' : 'Betray'}
            </button>
          )}
        </aside>
      ) : to !== undefined && trading && (!closing || s.leader === 0) ? (
        <>
          {!closing && (
            <select aria-label="Contract" value={kind} onChange={(e) => select(+e.target.value)}>
              {contracts.slice(0, 4).map((name, i) => (
                <option key={name} value={i}>
                  {name}
                </option>
              ))}
            </select>
          )}
          {(closing || kind !== 2) && (
            <label>
              Amount
              <input
                type="number"
                value={amount}
                min={50}
                step={50}
                max={5000}
                onChange={(e) => price(Number(e.target.value))}
              />
            </label>
          )}
          {!closing && (
            <>
              <p>
                {
                  [
                    'Pay a rival to sit out this lot.',
                    'Get their clue now.',
                    'Give half your profit if you win.',
                    'Buy through them up to your limit. A contract reserves funds and passes your seat.',
                  ][kind]
                }
              </p>
              {s.mode !== 'Bank Heist' && (
                <label>
                  Handshake
                  <input type="checkbox" checked={trust} onChange={(e) => shake(e.target.checked)} />
                </label>
              )}
              <small>{trust ? 'Your promise can be broken.' : 'The server enforces the contract.'}</small>
            </>
          )}
          <button
            className="send6"
            disabled={!Number.isInteger(amount) || amount % 50 !== 0 || amount < 50 || amount > 5000}
            onClick={() => send('offer', { n: closing ? 4 : kind, amount, trust })}
          >
            Send offer
          </button>
        </>
      ) : null}
      {closing && s.leader === 0 && <button onClick={() => send('keep')}>Keep crate</button>}
      {x.hint && (
        <aside>
          {x.hint.kind === 'Shadow' ? (
            <Shape path={x.hint.value} partial />
          ) : x.hint.kind === 'Audio' ? (
            sounds[x.hint.value]
          ) : (
            x.hint.value
          )}
        </aside>
      )}
      {!closing && !!x.hand.length && (
        <>
          <h4>Cards · {x.hand.length}</h4>
          <div className="cards6">
            {x.hand.map((c, k) => (
              <button
                key={c + '-' + k}
                disabled={x.frozen || (c === 2 && s.phase !== 'BIDDING')}
                onClick={() => send('card', { n: c })}
              >
                <b>♦</b>
                {cards[c]}
                <small>{tips[c]}</small>
              </button>
            ))}
          </div>
        </>
      )}
      {x.scan && (
        <aside className="scan6">
          <Shape path={x.scan} />
        </aside>
      )}
      {x.safe && <span>Phoenix ✓ </span>}
      {x.guard && <span>Bodyguard ✓</span>}
    </section>
  )
}
export function sixNotice(s: State) {
  const v = s.online?.six
  if (!v) return ''
  if (v.offers.length) return '✉ ' + v.offers.length + ' · Party'
  if (v.closing) return 'Deal or Steal · ' + Math.ceil(v.closing / 1000) + 's'
  if (v.left && v.event !== undefined) return events[v.event]
  return v.role || v.news
}
