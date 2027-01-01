import { items } from '../src/items'
import {
  pieces,
  type League,
  recipes,
  limited,
  resale,
  goals,
  styles,
  dayOf,
  seasonOf,
  wheel,
  type Wallet,
  type Reward,
} from '../src/rewards'
import type { DB } from './database'

type Row = Omit<Wallet, 'vault' | 'loot'> & { vault: string; loot: string }
function decode(row: Row, now: number): Wallet {
  const day = dayOf(now),
    season = seasonOf(now)
  return {
    ...row,
    day,
    season,
    ...(row.day === day ? {} : { lots: 0, buys: 0, finishes: 0 }),
    points: row.season === season ? row.points : 0,
    loot: JSON.parse(row.loot),
    vault: { owned: [0], stamps: [], spin: -1, sector: -1, ...JSON.parse(row.vault) },
  }
}
export async function wallet(db: DB, owner: string, input: Record<string, unknown>, now = Date.now()) {
  for (let attempt = 0; attempt < 5; attempt++) {
    const row = await db
      .prepare(
        'SELECT materials,xp,games,wins,won,best,gain,coins,style,loot,day,season,points,lots,buys,finishes,cups,vault FROM bidders WHERE owner=?',
      )
      .bind(owner)
      .first<Row>()
    if (!row) return { error: 'Create a bidder profile first.' }
    const w = decode(row, now)
    const v = w.vault
    const { action, id } = input
    let prize: Reward | undefined
    if (action === 'league') return { league: await league(db, owner, now) }
    if (action === 'wallet') return { wallet: w }
    if (action === 'login6') {
      if ((v.lastLogin ?? -1) >= w.day) return { error: 'Collected' }
      v.streak = v.lastLogin === w.day - 1 ? ((v.streak ?? 0) % 7) + 1 : 1
      v.lastLogin = w.day
      prize = { label: 'Day ' + v.streak, coins: [15, 25, 40, 55, 70, 100, 180][v.streak - 1] }
    } else if (action === 'case') {
      const pool = pieces.filter((x) => !v.collection?.includes(x.id))
      if (!pool.length || w.coins < 120) return { error: 'Case unavailable.' }
      const drop =
        pool[Math.floor((crypto.getRandomValues(new Uint32Array(1))[0] * pool.length) / 4294967296)]
      w.coins -= 120
      v.collection = [...(v.collection ?? []), drop.id]
      prize = { gear: drop.id, label: drop.label, coins: 0 }
    } else if (action === 'wear') {
      if (typeof id !== 'number' || !v.collection?.includes(id)) return { error: 'Unlock this gear first.' }
      const slot = pieces[id - 1].slot
      v.gear = Array.from({ length: 8 }, (_, i) => v.gear?.[i] ?? 0)
      v.gear[slot] = v.gear[slot] === id ? 0 : id
    } else if (action === 'bonus') {
      const { tasks } = await league(db, owner, now)
      const task = tasks.find((t) => t.key === id)
      if (!task || task.have < task.goal || v.claims?.includes(task.key))
        return { error: 'Bonus unavailable.' }
      v.claims = [...(v.claims ?? []).filter((k) => tasks.some((t) => t.key === k)), task.key]
      prize = { label: task.label, coins: task.coins }
    } else if (
      (action === 'sell' || action === 'salvage') &&
      typeof id === 'number' &&
      Number.isInteger(id) &&
      items[id]
    ) {
      if (!(w.loot[id] > 0)) return { error: 'This item is no longer in your collection.' }
      if (action === 'salvage') {
        if (w.loot[id] < 2) return { error: 'Only duplicates can be dismantled.' }
        w.materials++
      } else prize = { label: items[id].name + ' sold', coins: resale(id) }
      if (--w.loot[id] === 0) delete w.loot[id]
    } else if (action === 'craft' && typeof id === 'number' && recipes[id]) {
      if (w.materials < recipes[id] || v.owned.includes(id)) return { error: 'Recipe unavailable.' }
      w.materials -= recipes[id]
      v.owned.push(id)
      prize = { label: styles[id][0], style: id, coins: 0 }
    } else if (action === 'spin') {
      if (v.spin === w.day) return { error: 'Come back tomorrow for another spin.' }
      v.spin = w.day
      v.sector = crypto.getRandomValues(new Uint8Array(1))[0] % wheel.length
      prize = { label: 'Lucky wheel', coins: wheel[v.sector], sector: v.sector }
    } else if (action === 'claim') {
      const list = Object.values(goals(w)).flat()
      const task = list.find((g) => g.key === id)
      if (!task || task.have < task.goal || v.stamps.includes(task.key))
        return { error: 'Reward unavailable. Refresh your vault.' }
      v.stamps = v.stamps.filter((k) => list.some((g) => g.key === k))
      v.stamps.push(task.key)
      prize = { label: task.label, coins: task.coins, style: task.style }
      if (task.style) {
        if (v.owned.includes(task.style)) prize = { label: 'Duplicate converted', coins: 300 }
        else v.owned.push(task.style)
      }
    } else if (
      (action === 'purchase' || action === 'equip') &&
      typeof id === 'number' &&
      Number.isInteger(id) &&
      styles[id]
    ) {
      if (action === 'purchase') {
        const cost = styles[id][3]
        if (
          (id >= 13 && id <= 14 && id !== limited(w.season)) ||
          !cost ||
          cost > w.coins ||
          v.owned.includes(id)
        )
          return { error: 'Purchase unavailable. Check your balance and inventory.' }
        w.coins -= cost
        v.owned.push(id)
        prize = { label: styles[id][0], style: id, coins: 0 }
      } else {
        if (!v.owned.includes(id)) return { error: 'Unlock this style first.' }
        w.style = id
      }
    } else return { error: 'Unknown reward.' }
    w.coins += prize?.coins ?? 0
    const write = await db
      .prepare(
        'UPDATE bidders SET coins=?,vault=?,style=?,loot=?,materials=? WHERE owner=? AND vault=? AND coins=? AND style=? AND xp=? AND loot=? AND materials=?',
      )
      .bind(
        w.coins,
        JSON.stringify(v),
        w.style,
        JSON.stringify(w.loot),
        w.materials,
        owner,
        row.vault,
        row.coins,
        row.style,
        row.xp,
        row.loot,
        row.materials,
      )
      .run()
    if (write.meta.changes) return { wallet: w, prize }
  }
  return { error: 'Balance changed. Please try again.' }
}

// Monday midnight UTC. Only the requester and mutually accepted friends are visible.
async function league(db: DB, owner: string, now: number): Promise<League> {
  const week = Math.floor((dayOf(now) + 3) / 7) * 7 - 3
  const season = seasonOf(now)
  const mode = ['Jackpot', 'Chaos Mode', 'Storage Wars 2.0', 'Fake or Real'][season % 4]
  const { results } = await db
    .prepare(
      `WITH roster AS (
 SELECT ? AS id UNION SELECT CASE WHEN a=? THEN b ELSE a END FROM links WHERE accepted=1 AND (a=? OR b=?)
 ), scores AS (
 SELECT b.handle name,b.owner=? mine,count(h.match) games,
 coalesce(sum(json_extract(h.data,'$.win')),0) wins
 FROM roster JOIN bidders b ON b.owner=roster.id
 LEFT JOIN history h ON h.owner=b.owner AND h.ended>=? AND json_extract(h.data,'$.forfeit')=0
 GROUP BY b.owner
 ) SELECT *,min(games,20)+wins*3 points FROM scores ORDER BY points DESC,wins DESC,name`,
    )
    .bind(owner, owner, owner, owner, owner, week * 86400000)
    .all<League['rows'][number] & { mine: number }>()
  const played = await db
    .prepare(
      `SELECT count(*) n FROM history WHERE owner=? AND ended>=? AND json_extract(data,'$.mode')=? AND json_extract(data,'$.forfeit')=0`,
    )
    .bind(owner, Date.UTC(Math.floor(season / 12), season % 12, 1), mode)
    .first<{ n: number }>()
  const games = results.reduce((n, r) => n + Math.min(4, r.games), 0)
  const wins = results.reduce((n, r) => n + Math.min(2, r.wins), 0)
  const active = results.some((r) => r.mine && r.games)
  return {
    rows: results,
    tasks: [
      {
        key: 'crew' + week,
        label: 'Crew · 6 games (4 per player max)',
        have: active ? games : 0,
        goal: 6,
        coins: 120,
      },
      {
        key: 'wins' + week,
        label: 'Crew · 3 wins (2 per player max)',
        have: active ? wins : 0,
        goal: 3,
        coins: 180,
      },
      { key: 'event' + season, label: 'Monthly · Play ' + mode, have: played?.n ?? 0, goal: 3, coins: 200 },
    ],
  }
}
