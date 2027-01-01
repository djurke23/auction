import { pieces, type League } from './rewards'
import { Gavel, Hand, Armchair, Cat, Flag, Sparkles, Zap, Orbit } from 'lucide-react'
function Emblem({ id }: { id: number }) {
  const item = pieces[id - 1]
  const Icon = [Gavel, Hand, Armchair, Cat, Flag, Sparkles, Zap, Orbit][item.slot]
  return <Icon color={item.color} size="65%" />
}
import { useState, useEffect, useRef, type CSSProperties } from 'react'
import {
  Archive,
  ShoppingBag,
  CalendarCheck,
  Ticket,
  Trophy,
  Check,
  LockKeyhole,
  Coins,
  ChevronLeft,
  Gift,
} from 'lucide-react'
import { api, type useAccount } from './Account'
import { Look } from './Profile'
import { Gallery } from './Gallery'
import { items } from './items'
import { Art } from './Equipment'
import { audio } from './audio'
import {
  goals,
  available,
  styles,
  wheel,
  dayOf,
  seasonOf,
  type Wallet,
  type Task,
  type Reward,
} from './rewards'
import './vault.css'
import { History, Exchange } from './Exchange'
import { limited, recipes, resale } from './rewards'
const tabs = ['Inventory', 'Shop', 'Daily', 'Battle Pass', 'Trophies']
const icons = [Archive, ShoppingBag, CalendarCheck, Ticket, Trophy]
const preview = (): Wallet => ({
  materials: 0,
  xp: 0,
  wins: 0,
  games: 0,
  won: 0,
  best: 0,
  gain: 0,
  style: 0,
  day: dayOf(Date.now()),
  season: seasonOf(Date.now()),
  coins: 0,
  points: 0,
  lots: 0,
  buys: 0,
  finishes: 0,
  loot: {},
  cups: 0,
  vault: { owned: [0], stamps: [], spin: -1, sector: -1 },
})
const tint = (color: string) => ({ '--paint': color }) as CSSProperties
function Coin() {
  return (
    <span className="mint-coin" aria-hidden="true">
      ◆
    </span>
  )
}
function Unlock({ prize, look, done }: { prize: Reward; look: number; done: () => void }) {
  const modal = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const el = modal.current!
    el.showModal()
    audio.play('launch')
    const t = setTimeout(() => audio.play('win'), 410)
    return () => {
      clearTimeout(t)
      el.close()
    }
  }, [])
  return (
    <dialog
      className="unseal"
      aria-label="Reward unlocked"
      style={tint(styles[prize.style ?? 0][2])}
      ref={modal}
      onCancel={done}
    >
      <div className="unseal-fx">
        <i />
        {Array.from({ length: 42 }, (_, i) => (
          <b
            key={i}
            style={
              {
                '--angle': i * 137.5 + 'deg',
                '--dist': 110 + (i % 7) * 22 + 'px',
                animationDelay: (i % 8) * 0.034 + 0.26 + 's',
              } as CSSProperties
            }
          />
        ))}
      </div>
      <small>✦ &nbsp; Reward unlocked &nbsp; ✦</small>
      <div className="unseal-prize">
        {prize.gear ? (
          <Emblem id={prize.gear} />
        ) : prize.style ? (
          <Look value={look + 48 * prize.style} />
        ) : (
          <Coin />
        )}
      </div>
      <strong>{prize.gear || prize.style ? prize.label : '+' + prize.coins + ' coins'}</strong>
      <span>{prize.gear || prize.style ? 'Added to inventory' : prize.label}</span>
      <button className="primary" autoFocus onClick={done}>
        Continue
      </button>
    </dialog>
  )
}
function Countdown({ day, refresh }: { day: number; refresh: () => void }) {
  const [ms, set] = useState(Date.now)
  useEffect(() => {
    const id = setInterval(() => set(Date.now()), 1000)
    return () => clearInterval(id)
  }, [])
  const t = Math.max(0, Math.ceil(((day + 1) * 86400000 - ms) / 1000))
  return t ? (
    <span>Resets in {new Date(t * 1000).toISOString().slice(11, 19)} UTC</span>
  ) : (
    <button onClick={refresh}>Refresh daily rewards</button>
  )
}
export function Vault({
  initialTab = 0,
  account: a,
  signIn,
  reduced,
}: {
  initialTab?: number
  account: ReturnType<typeof useAccount>
  signIn: () => void
  reduced: boolean
}) {
  const [league, board] = useState<League>()
  const [w, set] = useState(preview)
  const [section, view] = useState('')
  const [confirmSale, selling] = useState(false)
  const finds = Object.keys(w.loot).map(Number)
  const [tab, open] = useState(initialTab)
  const [busy, wait] = useState(!!a.profile)
  const [error, fail] = useState('')
  const [prize, show] = useState<Reward>()
  const [chosen, pick] = useState<number>()
  const [item, inspect] = useState<number>()
  const [rotation, turn] = useState(0)
  const timer = useRef(0)
  const p = a.profile
  const look = p?.look ?? 0
  const { daily, pass, badges } = goals(w)
  async function act(action: string, id?: number | string) {
    if (!p) return signIn()
    wait(true)
    fail('')
    try {
      const data = await api<{ wallet: Wallet; prize?: Reward }>(action, { id })
      if (action === 'sell') {
        inspect(undefined)
        selling(false)
      }
      pick(undefined)
      if (action !== 'wallet') void a.request('me', {}, true)
      if (data.prize?.sector !== undefined && !reduced) {
        turn(1800 - data.prize.sector * 45)
        audio.play('scan')
        timer.current = window.setTimeout(() => {
          set(data.wallet)
          wait(false)
          show(data.prize)
        }, 3250)
        return
      }
      set(data.wallet)
      if (data.prize) show(data.prize)
    } catch (e) {
      fail((e as Error).message)
    }
    wait(false)
  }
  useEffect(() => {
    if (p) void act('wallet')
    return () => clearTimeout(timer.current)
  }, [p?.handle])
  const owned = w.vault.owned
  function task(t: Task, i: number) {
    const bonus = section === 'League'
    const taken = (bonus ? (w.vault.claims ?? []) : w.vault.stamps).includes(t.key),
      ready = t.have >= t.goal
    return (
      <div className={'job ' + (taken ? 'taken' : ready ? 'ready' : '')} key={t.key}>
        <div className="job-art">
          {t.style ? (
            <Look value={look + t.style * 48} />
          ) : tab === 4 ? (
            <Trophy />
          ) : tab === 3 ? (
            <b>{i + 1}</b>
          ) : (
            <Gift />
          )}
        </div>
        <div>
          <strong>{t.label}</strong>
          <small>
            {Math.min(t.have, t.goal)} / {t.goal}
            {tab === 3 ? ' XP' : ''} · {t.style ? 'Exclusive ' + styles[t.style][1] : t.coins + ' coins'}
          </small>
          <div className="xp-track">
            <i style={{ width: Math.min(100, (100 * t.have) / t.goal) + '%' }} />
          </div>
        </div>
        <button disabled={!ready || taken || busy} onClick={() => act(bonus ? 'bonus' : 'claim', t.key)}>
          {taken ? (
            <>
              <Check size={15} />
              Taken
            </>
          ) : ready ? (
            'Claim'
          ) : (
            <LockKeyhole size={16} />
          )}
        </button>
      </div>
    )
  }
  function card(id: number) {
    const [title, type, color, cost] = styles[id],
      mine = owned.includes(id),
      equipped = id === w.style
    return (
      <button
        className="relic"
        key={id}
        style={tint(color)}
        disabled={busy || equipped || (!mine && !!p && cost > w.coins)}
        onClick={() => (mine ? act('equip', id) : !p ? signIn() : pick(id))}
      >
        <small>{type}</small>
        <Look value={look + id * 48} />
        <strong>{title}</strong>
        <span>
          {equipped ? (
            <>
              <Check size={16} />
              Equipped
            </>
          ) : mine ? (
            'Equip'
          ) : (
            <>
              <Coin />
              {cost}
            </>
          )}
        </span>
      </button>
    )
  }
  const month = new Date(Date.UTC(Math.floor(w.season / 12), w.season % 12, 1)).toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  })
  return (
    <div className="vault">
      <div className="treasury">
        <Coin />
        {p ? w.coins : '—'}
      </div>
      <div className="vault-tabs">
        {tabs.map((title, i) => {
          const Icon = icons[i]
          return (
            <button
              key={title}
              aria-pressed={i === tab}
              onClick={() => {
                view('')
                selling(false)
                open(i)
                pick(undefined)
                inspect(undefined)
              }}
            >
              <Icon />
              {title}
            </button>
          )
        })}
      </div>
      {!p && (
        <button className="guest-vault" onClick={signIn}>
          Sign in for 250 coins and a free spin
        </button>
      )}
      {error && (
        <button className="sync-error" role="alert" onClick={() => act('wallet')}>
          {error} · Refresh
        </button>
      )}
      <div className="vault-body" key={tab}>
        {tab === 0 && (
          <>
            {section ? (
              <>
                <button className="row-back" onClick={() => view('')}>
                  <ChevronLeft />
                  Inventory
                </button>
                {section === 'Gear' ? (
                  <>
                    <h4>
                      Private collection{' '}
                      <span>
                        {w.vault.collection?.length ?? 0} / {pieces.length}
                      </span>
                    </h4>
                    <button
                      className="case5"
                      disabled={busy || w.coins < 120 || w.vault.collection?.length === pieces.length}
                      onClick={() => act('case')}
                    >
                      <Gift /> Open mystery case · 120 coins
                    </button>
                    <p className="help5">
                      One random new accessory. Tap an unlocked piece to equip or remove it. Changes apply in
                      your next room.
                    </p>
                    <div className="gear5">
                      {pieces.map((piece) => {
                        const active = w.vault.gear?.[piece.slot] === piece.id
                        const unlocked = w.vault.collection?.includes(piece.id)
                        return (
                          <button
                            key={piece.id}
                            disabled={busy || !unlocked}
                            aria-pressed={active}
                            onClick={() => act('wear', piece.id)}
                          >
                            <Emblem id={piece.id} />
                            {piece.label}
                            <small>{active ? 'Equipped' : unlocked ? 'Equip' : 'Locked'}</small>
                          </button>
                        )
                      })}
                    </div>
                  </>
                ) : section === 'League' ? (
                  <>
                    <h4>
                      Friends league <span>Weekly · UTC</span>
                    </h4>
                    <p className="help5">
                      Resets Monday. Earn 1 point per finish (up to 20) and 3 per win. Finish one game to join
                      weekly crew challenges with accepted friends.
                    </p>
                    {league ? (
                      <>
                        {league.rows.map((r, i) => (
                          <div key={r.name} className="league5">
                            <b>#{i + 1}</b>
                            <strong translate="no">{r.name}</strong>
                            <span>{r.wins} wins</span>
                            <b>{r.points} pts</b>
                          </div>
                        ))}
                        <h4>Co-op & events</h4>
                        {league.tasks.map(task)}
                      </>
                    ) : (
                      'Loading…'
                    )}
                  </>
                ) : section === 'Showroom' ? (
                  <Gallery reduced={reduced} start={finds[0]} collection={finds} />
                ) : section === 'Trades' ? (
                  <Exchange owned={finds} refresh={() => act('wallet')} />
                ) : (
                  <History elo={p?.elo ?? 1200} />
                )}
              </>
            ) : item !== undefined ? (
              <>
                <button
                  className="row-back"
                  onClick={() => {
                    inspect(undefined)
                    selling(false)
                  }}
                >
                  <ChevronLeft size={18} />
                  My finds
                </button>
                <Gallery reduced={reduced} start={item} fixed />
                <div className="archive4">
                  <p>
                    {w.loot[item]} owned · {w.materials} shards
                  </p>
                  <button disabled={busy} onClick={() => (confirmSale ? act('sell', item) : selling(true))}>
                    {confirmSale ? 'Confirm sale' : 'Sell one'} · {resale(item)} coins
                  </button>{' '}
                  {confirmSale ? (
                    <button onClick={() => selling(false)}>Cancel</button>
                  ) : (
                    <button disabled={busy || w.loot[item] < 2} onClick={() => act('salvage', item)}>
                      Recycle duplicate · +1 shard
                    </button>
                  )}
                </div>
              </>
            ) : (
              <>
                <div className="archive4 shortcuts">
                  {['Gear', 'League', 'Showroom', 'Trades', 'History'].map((name) => (
                    <button
                      key={name}
                      disabled={name === 'Showroom' && !finds.length}
                      onClick={() => {
                        if (!p) return signIn()
                        view(name)
                        if (name === 'League')
                          void api<{ league: League }>('league', {})
                            .then((d) => board(d.league))
                            .catch((e) => fail(e.message))
                      }}
                    >
                      {name}
                    </button>
                  ))}
                </div>
                <h4>
                  My styles <span>{owned.length} owned</span>
                </h4>
                <div className="relic-grid">
                  {owned.map(card)}
                  <button className="more-style" onClick={() => open(1)}>
                    <ShoppingBag />
                    Shop styles
                  </button>
                </div>
                <h4>
                  Crate collection{' '}
                  <span>
                    {Object.keys(w.loot).length} / {items.length}
                  </span>
                </h4>
                <div className="loot-grid">
                  {items.map((it, i) => (
                    <button
                      key={it.name}
                      title={it.name}
                      aria-label={it.name}
                      disabled={!w.loot[i]}
                      onClick={() => inspect(i)}
                    >
                      {i < 19 ? (
                        <Art index={i} />
                      ) : (
                        <svg viewBox="0 0 100 100">
                          <path fill={it.revealColor} d={it.icon} />
                        </svg>
                      )}
                      {w.loot[i] ? <b>×{w.loot[i]}</b> : <LockKeyhole size={15} />}
                    </button>
                  ))}
                </div>
                <p>Buy lots in ranked play to keep their 3D collectibles here.</p>
              </>
            )}
          </>
        )}
        {tab === 1 &&
          (chosen !== undefined ? (
            <div className="checkout" style={tint(styles[chosen][2])}>
              <Look value={look + 48 * chosen} />
              <strong>{styles[chosen][0]}</strong>
              <p>
                Permanent {styles[chosen][1].toLowerCase()} · Balance after purchase{' '}
                {w.coins - styles[chosen][3]}
              </p>
              <button className="primary" disabled={busy} onClick={() => act('purchase', chosen)}>
                Buy for {styles[chosen][3]} coins
              </button>
              <button className="home-link" disabled={busy} onClick={() => pick(undefined)}>
                Cancel
              </button>
            </div>
          ) : (
            <>
              <h4>
                Midnight shop<span>Permanent styles</span>
              </h4>
              <div className="relic-grid">{[1, 2, 3, 4, 5, 6].map(card)}</div>
              <h4>
                Limited edition<span>{month} UTC</span>
              </h4>
              <div className="relic-grid">
                {card(limited(w.season))}
                {card(15)}
                {card(16)}
              </div>
              <h4>
                Workshop<span>{w.materials} shards</span>
              </h4>
              <p>Recycle duplicates in Inventory to craft these styles.</p>
              <div className="relic-grid">
                {[11, 12].map((i) =>
                  owned.includes(i) ? (
                    card(i)
                  ) : (
                    <button
                      key={i}
                      className="relic"
                      style={tint(styles[i][2])}
                      disabled={busy || w.materials < recipes[i]}
                      onClick={() => act('craft', i)}
                    >
                      <Look value={look + i * 48} />
                      <strong>{styles[i][0]}</strong>
                      <span>Craft · {recipes[i]} shards</span>
                    </button>
                  ),
                )}
              </div>
              <p>
                Earn 5 coins per lot, 15 on a profitable buy. Finish for 15 or win for 50. Coins never affect
                bids.
              </p>
            </>
          ))}
        {tab === 2 && (
          <>
            <h4>Daily streak · {w.vault.streak ?? 0}/7</h4>
            <button
              className="case5"
              disabled={busy || w.vault.lastLogin === w.day}
              onClick={() => act('login6')}
            >
              {w.vault.lastLogin === w.day ? 'Collected' : 'Claim'}
            </button>
            <h4>
              Lucky wheel
              <Countdown day={w.day} refresh={() => act('wallet')} />
            </h4>
            <div className="spin-zone">
              <div className="dial">
                <div style={{ transform: 'rotate(' + rotation + 'deg)' }}>
                  {wheel.map((v, i) => (
                    <b key={i} style={{ transform: 'rotate(' + i * 45 + 'deg) translateY(-1px)' }}>
                      {v}
                    </b>
                  ))}
                  <Coin />
                </div>
              </div>
              <div>
                <strong>One free spin</strong>
                <small>25–200 coins · Every day</small>
                <button
                  className="primary"
                  disabled={busy || w.vault.spin === w.day}
                  onClick={() => act('spin')}
                >
                  {busy && rotation ? 'Spinning…' : w.vault.spin === w.day ? 'Collected' : 'Spin free'}
                </button>
              </div>
            </div>
            <h4>
              Daily missions
              <span>{daily.filter((t) => w.vault.stamps.includes(t.key)).length}/3 claimed</span>
            </h4>
            {daily.map(task)}
          </>
        )}
        {tab === 3 && (
          <>
            <div className="season-hero">
              <div>
                <small>FREE BATTLE PASS · {month}</small>
                <strong>{w.season % 2 ? 'Ember syndicate' : 'Neon heist'}</strong>
                <span>
                  {w.points} XP · {pass.filter((t) => t.goal <= w.points).length} / 10 tiers
                </span>
              </div>
              <Look value={look + pass[9].style! * 48} />
            </div>
            <p>
              Earn ranked XP this month. Claim before the next month starts at midnight UTC. Duplicate styles
              pay 300 coins.
            </p>
            {pass.map(task)}
          </>
        )}
        {tab === 4 && (
          <>
            <h4>
              Achievements<span>{w.cups} cups won</span>
            </h4>
            {badges.map(task)}
          </>
        )}
      </div>
      {p && (
        <div className="vault-note">
          <Coins size={16} />{' '}
          {busy
            ? 'Updating vault…'
            : available(w)
              ? available(w) + (available(w) === 1 ? ' reward available' : ' rewards available')
              : 'All caught up'}
          <button onClick={() => act('wallet')} disabled={busy}>
            Refresh
          </button>
        </div>
      )}
      {prize && <Unlock prize={prize} look={look} done={() => show(undefined)} />}
    </div>
  )
}
