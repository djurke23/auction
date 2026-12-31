import { items } from '../src/items'
import {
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
    if (action === 'wallet') return { wallet: w }
    if (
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
        if ((id >= 13 && id !== limited(w.season)) || !cost || cost > w.coins || v.owned.includes(id))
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
