import { useEffect, useState } from 'react'
import { api } from './Account'
import { items } from './items'
import type { Contact } from './arenaTypes'
import type { Offer } from './rewards'
import type { MatchLog } from './ranking'
import { money } from './game'
export function History({ elo }: { elo: number }) {
  const [rows, set] = useState<MatchLog[]>()
  const [error, fail] = useState('')
  useEffect(() => {
    api<{ matches: MatchLog[] }>('history')
      .then((x) => set(x.matches))
      .catch((e) => fail(e.message))
  }, [])
  return (
    <div className="archive4">
      <h4>
        Match history <span>{elo} Elo</span>
      </h4>
      {!rows?.length && <p>{error || (rows ? 'Complete a match to see your results here.' : 'Loading…')}</p>}
      {rows?.map((m, i) => (
        <details key={i}>
          <summary>
            {m.mode} · {m.venue}{' '}
            <b>
              {m.delta !== undefined ? (m.delta >= 0 ? '+' : '') + m.delta + ' Elo' : money(m.cash[m.seat])}
            </b>
            <small>
              {new Date(m.ended).toLocaleString()} {m.forfeit ? '· Forfeit' : ''}
            </small>
          </summary>
          <p>{m.names.map((n, i) => n + ' ' + money(m.cash[i])).join(' · ')}</p>
          {m.logs.map((l) => (
            <div key={l.round}>
              <b>
                #{l.round} · {l.items.map((i) => items[i].name).join(' + ')}
              </b>
              <small>
                {l.seat === null ? 'Unsold' : m.names[l.seat] + ' paid ' + money(l.price)} · Value{' '}
                {money(l.value)} · {l.badge} {money(l.net)}
              </small>
            </div>
          ))}
        </details>
      ))}
    </div>
  )
}
export function Exchange({ owned, refresh }: { owned: number[]; refresh: () => void }) {
  const [friends, list] = useState<Contact[]>([])
  const [offers, set] = useState<Offer[]>([])
  const [busy, wait] = useState(false)
  const [message, note] = useState('')
  const [handle, choose] = useState('')
  const [give, pick] = useState(owned[0])
  const [want, select] = useState(owned[0] === 0 ? 1 : 0)
  async function run(action = 'offers', id?: string) {
    wait(true)
    note('')
    try {
      const data = await api<{ offers: Offer[] }>(action, { id, handle, offer: give, want })
      set(data.offers)
      if (action === 'acceptOffer') {
        refresh()
        note('Trade completed')
      }
      if (action === 'offer') note('Sent · Valid for 24 hours')
    } catch (e) {
      note((e as Error).message)
    } finally {
      wait(false)
    }
  }
  useEffect(() => {
    api<{ contacts: Contact[] }>('contacts')
      .then(({ contacts }) => {
        const f = contacts.filter((c) => c.accepted)
        list(f)
        choose(f[0]?.handle ?? '')
      })
      .catch((e) => note(e.message))
    void run()
  }, [])
  return (
    <div className="archive4">
      <h4>
        Trade desk{' '}
        <button disabled={busy} onClick={() => run()}>
          Refresh
        </button>
      </h4>
      {!!friends.length && owned.length > 0 ? (
        <>
          <label>
            Friend
            <select value={handle} onChange={(e) => choose(e.target.value)}>
              {friends.map((c) => (
                <option key={c.handle}>{c.handle}</option>
              ))}
            </select>
          </label>
          <label>
            You give
            <select value={give} onChange={(e) => pick(+e.target.value)}>
              {owned.map((i) => (
                <option key={i} value={i}>
                  {items[i].name}
                </option>
              ))}
            </select>
          </label>
          <label>
            You request
            <select value={want} onChange={(e) => select(+e.target.value)}>
              {items.map((it, i) => (
                <option key={i} value={i}>
                  {it.name}
                </option>
              ))}
            </select>
          </label>
          <button disabled={busy || !owned.includes(give) || give === want} onClick={() => run('offer')}>
            Send offer
          </button>
        </>
      ) : (
        <p>Add friends in Arena and collect a find to trade.</p>
      )}
      <p role="status">{message || 'Both players must still own their items when the offer is accepted.'}</p>
      {offers.map((o) => (
        <div key={o.id}>
          <b>
            {o.incoming ? 'From ' : 'To '}
            {o.handle}
          </b>
          <small>
            Give {items[o.incoming ? o.want : o.offer].name} · Get {items[o.incoming ? o.offer : o.want].name}
          </small>
          {!!o.incoming && (
            <button disabled={busy || !owned.includes(o.want)} onClick={() => run('acceptOffer', o.id)}>
              Accept trade
            </button>
          )}{' '}
          <button disabled={busy} onClick={() => run('cancelOffer', o.id)}>
            {o.incoming ? 'Decline' : 'Cancel'}
          </button>
        </div>
      ))}
    </div>
  )
}
