import { useState, useEffect, useRef } from 'react'
import { api } from './Account'
import { Gallery } from './Gallery'
import { pieces } from './rewards'
import { logos, type CircleData } from './circle'
export function CirclePanel() {
  const [data, show] = useState<CircleData>(),
    [error, fail] = useState(''),
    [to, pick] = useState(''),
    [kind, view] = useState('dm')
  const [name, setName] = useState(''),
    [logo, choose] = useState(logos[0]),
    [code, type] = useState(''),
    [text, write] = useState(''),
    [gift, give] = useState(0),
    [confirmed, confirm] = useState(false)
  const [busy, pending] = useState(false)
  const seq = useRef(0)
  const club = kind === 'crew' ? data?.crew : kind === 'clan' ? data?.clan : undefined
  async function act(op = 'read') {
    const id = ++seq.current
    if (op !== 'read') {
      fail('')
      pending(true)
    }
    try {
      const response = await api<{ circle: CircleData }>('circle', {
        op,
        to,
        kind,
        name,
        logo,
        code: op === 'join' ? code : club?.code,
        text,
        id: gift,
      })
      if (id !== seq.current) return
      show(response.circle)
      if (op !== 'read') {
        write('')
        give(0)
        confirm(false)
        type('')
        setName('')
      }
      if (!to && response.circle.friends[0]) pick(response.circle.friends[0])
    } catch (e) {
      if (seq.current === id) fail((e as Error).message)
    } finally {
      if (op !== 'read') pending(false)
    }
  }
  useEffect(() => {
    if (busy) return
    void act()
    const id = setInterval(() => {
      if (!document.hidden) void act()
    }, 8000)
    return () => clearInterval(id)
  }, [to, kind, busy])
  const rival = data?.rival
  const chat = kind === 'dm' ? rival?.chat : club?.chat
  return (
    <section className="circle6">
      <div className="row6">
        {['dm', 'crew', 'clan', 'wars'].map((k, i) => (
          <button
            key={k}
            disabled={busy}
            aria-pressed={kind === k}
            onClick={() => {
              view(k)
              write('')
              confirm(false)
              fail('')
            }}
          >
            {['Messages', 'Group', 'Clan', 'Wars'][i]}
          </button>
        ))}
      </div>
      {error && <p role="alert">{error}</p>}
      {!data ? (
        'Loading…'
      ) : kind === 'dm' ? (
        <>
          {!data.friends.length ? (
            <p>Add a friend to unlock messages and rivalry.</p>
          ) : (
            <select
              disabled={busy}
              value={to}
              onChange={(e) => {
                show({ ...data, rival: undefined })
                pick(e.target.value)
                write('')
                confirm(false)
              }}
            >
              {data.friends.map((f) => (
                <option key={f} value={f} translate="no">
                  {f}
                </option>
              ))}
            </select>
          )}
          {rival && (
            <>
              <details>
                <summary>Rivalry · {rival.games}</summary>
                <div className="stats6">
                  <b></b>
                  <b>{data.name}</b>
                  <b>{to}</b>
                  {['Wins', 'Stolen $', 'Bluffs', 'Bombs', 'Betrayals', 'Best profit'].map((l, i) => (
                    <div key={l}>
                      <span>{l}</span>
                      <b>{rival.stats[0][i]}</b>
                      <b>{rival.stats[1][i]}</b>
                    </div>
                  ))}
                </div>
              </details>
              <details>
                <summary>Showroom · {rival.items.length}</summary>
                {!!rival.items.length && (
                  <Gallery reduced={false} start={rival.items[0]} collection={rival.items} />
                )}
              </details>
              <details>
                <summary>Gift gear</summary>
                <select
                  value={gift}
                  disabled={busy}
                  onChange={(e) => {
                    give(+e.target.value)
                    confirm(false)
                  }}
                >
                  <option value={0}>Select accessory</option>
                  {data.gear.map((n) => (
                    <option value={n} key={n}>
                      {pieces[n - 1].label}
                    </option>
                  ))}
                </select>
                {gift > 0 && (
                  <button disabled={busy} onClick={() => (confirmed ? act('gift') : confirm(true))}>
                    {confirmed ? 'Confirm transfer' : 'Gift gear'} → {to}
                  </button>
                )}
              </details>
            </>
          )}
        </>
      ) : kind === 'wars' ? (
        <>
          <h4>Clan Wars</h4>
          <p>Wins since joining this week · Monday UTC</p>
          {data.wars.map((w, i) => (
            <div className="league5" key={i}>
              #{i + 1} {w.logo} {w.name}
              <span>{w.points}</span>
            </div>
          ))}
        </>
      ) : club ? (
        <>
          <h4>
            {club.logo} {club.name}
          </h4>
          <p>{club.members.join(' · ')}</p>
          <div className="row6">
            <b>{club.code}</b>
            <button onClick={() => navigator.clipboard.writeText(club.code).catch(() => fail(club.code))}>
              Copy code
            </button>
            <button disabled={busy} onClick={() => act('leave')}>
              Leave
            </button>
          </div>
        </>
      ) : (
        <>
          <input
            maxLength={18}
            placeholder="Group name"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
          <div className="row6">
            {logos.map((l) => (
              <button key={l} aria-pressed={logo === l} onClick={() => choose(l)}>
                {l}
              </button>
            ))}
          </div>
          <button disabled={busy || !name.trim()} onClick={() => act('create')}>
            Create
          </button>
          <input
            placeholder="6 characters"
            value={code}
            maxLength={6}
            onChange={(e) => type(e.target.value.toUpperCase())}
          />
          <button disabled={busy || code.length !== 6} onClick={() => act('join')}>
            Join
          </button>
        </>
      )}
      {chat && (
        <>
          <div className="chat6" translate="no">
            {chat
              .slice()
              .reverse()
              .map((m, i) => (
                <p key={m.at + '-' + i}>
                  <b>{m.by} </b>
                  {m.text}
                </p>
              ))}
          </div>
          <form
            className="row6"
            onSubmit={(e) => {
              e.preventDefault()
              void act(kind === 'dm' ? 'dm' : 'chat')
            }}
          >
            <input
              value={text}
              maxLength={160}
              disabled={busy}
              placeholder="Message"
              onChange={(e) => write(e.target.value)}
            />
            <button disabled={busy || !text.trim()}>Send</button>
          </form>
        </>
      )}
    </section>
  )
}
