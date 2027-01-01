import { language } from './lang/text'
import { honours } from './party'
import { useEffect, useRef, useState, type Dispatch } from 'react'
import { Store, X, ShieldCheck, LockKeyhole, Eye, AlertTriangle } from 'lucide-react'
import { money, result, type Action, type State } from './game'
import { scale, faces, tricks, loanAvailable, team, golden, sudden, tiers, hues } from './rules'
import { names } from './bidders'
import { ClipButton } from './Replay'
import { audio } from './audio'
import { Look } from './Profile'

const label = (s: State, i: number) => (s.online?.names ?? names)[i]
type Props = { s: State; send: Dispatch<Action> }
export function Market({ s, send, ranked }: Props & { ranked: boolean }) {
  const [target, choose] = useState(
    s.cash
      .map((_, i) => i)
      .slice(1)
      .find((i) => !team(s, 0, i)) ?? 1,
  )
  const ref = useRef<HTMLDialogElement>(null)
  const { over } = result(s)
  const order = s.orders[0]
  return (
    <div className="after-lot">
      {loanAvailable(s, 0) && !s.online?.ready[0] && (
        <button className="loan" onClick={() => send({ type: 'LOAN' })}>
          Borrow $500 · repay $850
        </button>
      )}
      {!ranked && s.mode !== '1v1 Duel' && !sudden(s) && !over && !s.online?.ready[0] && (
        <button onClick={() => ref.current?.showModal()}>
          <Store size={16} />
          {order ? tricks[order.kind].name : 'Black market'}
        </button>
      )}
      <ClipButton />
      <dialog className="market" ref={ref}>
        <div className="dialog">
          <button className="close icon" onClick={() => ref.current?.close()} aria-label="Close market">
            <X />
          </button>
          <h3>Black market</h3>
          <p>
            One trick for round {s.round + 1}. You have {money(s.cash[0])}. If short, pay 50% extra at the
            end.{s.online ? ' ' + s.online.wait + 's left.' : ''}
          </p>
          <label>
            Target{' '}
            <select value={target} onChange={(e) => choose(+e.target.value)}>
              {s.cash
                .map((_, i) => i)
                .slice(1)
                .filter((i) => !team(s, 0, i))
                .map((i) => (
                  <option value={i} key={i}>
                    {label(s, i)}
                  </option>
                ))}
            </select>
          </label>
          {tricks.map((t, kind) => {
            const Icon = [AlertTriangle, Eye, LockKeyhole, ShieldCheck][kind]
            return (
              <button
                key={t.name}
                className="trick"
                disabled={!!order || over}
                onClick={() => {
                  send({ type: 'BUY', kind, target })
                  ref.current?.close()
                }}
              >
                <Icon />
                <span>
                  <b>{t.name}</b>
                  <small>{t.description}</small>
                </span>
                <strong>
                  {order?.kind === kind
                    ? 'Bought'
                    : s.cash[0] <= t.price * scale(s)
                      ? money(Math.ceil(t.price * scale(s) * 1.5)) + ' debt'
                      : money(t.price * scale(s))}
                </strong>
              </button>
            )
          })}
        </div>
      </dialog>
    </div>
  )
}
export function TableFX({ s }: { s: State }) {
  const r = s.reaction
  const heavy = s.price >= 500
  return (
    <>
      <div className="lot-tier" style={{ color: hues[s.tier] }}>
        {s.mode === 'Jackpot' ? (
          'Jackpot ' + money(s.pot ?? 0)
        ) : golden(s) ? (
          <>
            <LockKeyhole size={14} />
            Double or nothing
          </>
        ) : (
          <>
            {tiers[s.tier]}
            {s.tier > 0 ? ' · +' + s.tier * 10 + '%' : ''}
          </>
        )}
      </div>
      <div className="shadow-table" aria-hidden="true">
        {s.looks
          .map((_, i) => i)
          .slice(1, 4)
          .map((i) => {
            const leads = i === s.leader
            const bluffs = s.chat.at(-1)?.seat === i
            const nervous = (heavy && leads) || bluffs
            return (
              <div
                key={i}
                className={
                  'figure ' +
                  (leads ? 'lean ' : '') +
                  (nervous ? 'nervous ' : '') +
                  (s.passed[i] ? 'folded' : '')
                }
              >
                <div className="coat" />
                <Look value={s.looks[i]} />
                <div className="hands" />
                {nervous && <i />}
              </div>
            )
          })}
      </div>
      {r && (
        <div key={s.round + '-' + r.seat + '-' + r.id} className="emote">
          {faces[r.face]}
          <b>{label(s, r.seat)}</b>
        </div>
      )}
    </>
  )
}
export function useDrama(s: State, enabled: boolean) {
  const last = useRef(0)
  useEffect(() => {
    if (!enabled || s.paused || s.phase !== 'BIDDING') return
    const id = setInterval(
      () => audio.play('heartbeat', 0.5 + s.price / 1800),
      Math.max(290, 880 - s.price * 0.38),
    )
    return () => clearInterval(id)
  }, [enabled, s.paused, s.phase, s.price])
  useEffect(() => {
    if (
      !enabled ||
      audio.muted ||
      !audio.volume ||
      !window.speechSynthesis ||
      !window.SpeechSynthesisUtterance ||
      s.paused
    )
      return
    let line = ''
    if (s.phase === 'BIDDING' && s.leader !== null && performance.now() - last.current > 1900) {
      last.current = performance.now()
      line = label(s, s.leader) + ' at ' + s.price + ' dollars!'
    }
    if (s.phase === 'REVEAL' && s.opened) {
      const { net, boom } = result(s)
      line =
        s.leader === null
          ? 'No sale.'
          : boom
            ? 'Boom! Out of the auction.'
            : net < 0
              ? label(s, s.leader) + ' lost ' + Math.abs(net) + ' dollars. Ouch!'
              : net === 0
                ? 'Break even.'
                : 'A steal for ' + label(s, s.leader) + '!'
    }
    let personality = s.house?.voice ?? 0
    try {
      if (s.house?.voice === undefined) personality = Number(localStorage.getItem('auction.silas') ?? 0)
    } catch {}
    const sr = language === 'sr' || personality === 5
    if (sr && line) {
      const name = s.leader === null ? '' : label(s, s.leader)
      if (s.phase === 'BIDDING') line = name + ' nudi ' + s.price + ' dolara!'
      else {
        const { net, boom } = result(s)
        line =
          s.leader === null
            ? 'Nema ponuda.'
            : boom
              ? 'Bum! Kraj igre.'
              : name + (net < 0 ? ' gubi ' : ' dobija ') + Math.abs(net) + ' dolara!'
      }
    }
    if (s.phase === 'GAME_OVER') {
      const award = honours(s.awards ?? [])[0]
      if (award)
        line =
          award.title +
          (language === 'sr' ? ' je ' : ' goes to ') +
          award.winners.map((i) => label(s, i)).join(', ')
    }
    if (!line) return
    const quips = sr
      ? [
          '',
          'Bravo, genije.',
          'Novčanik traži odmor.',
          'Porodica sve pamti.',
          'Tvoja duša je sledeća.',
          'Kume, šta uradi?',
        ]
      : ['', 'Genius.', 'Your wallet needs a holiday.', 'The family remembers.', 'Your soul is next.', '']
    if (s.opened && s.leader !== null && result(s).net < 0) line += ' ' + quips[personality]
    if (s.phase === 'REVEAL' && s.opened && s.passed[0] && (s.awards?.[0][3] ?? 0) >= 3)
      line += sr ? ' Opet odustaješ?' : ' Another pass?'
    const phrase = new SpeechSynthesisUtterance(line)
    const voice = window.speechSynthesis
      .getVoices()
      .find(
        (v) =>
          v.lang.startsWith(sr ? 'sr' : 'en') &&
          (sr || /daniel|arthur|george|ryan|alex|aaron|david/i.test(v.name)),
      )
    if (voice) phrase.voice = voice
    phrase.lang = voice?.lang ?? (sr ? 'sr-RS' : 'en-US')
    phrase.pitch = [0.9, 1.2, 1.4, 0.7, 0.46, 0.97][personality] ?? 1
    phrase.rate = [1.1, 1.35, 1.23, 0.92, 0.77, 1.05][personality] ?? 1
    phrase.volume = audio.volume
    const t = setTimeout(() => window.speechSynthesis.speak(phrase), s.opened ? 510 : 20)
    return () => {
      clearTimeout(t)
      window.speechSynthesis.cancel()
    }
  }, [s.price, s.leader, s.phase, s.opened, s.paused, enabled])
}
