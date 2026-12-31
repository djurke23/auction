import test from 'node:test'
import assert from 'node:assert/strict'
import { memory } from './database'
import { wallet } from '../server/wallet'
import { social } from '../server/social'
import { getCup, tournament, watch } from '../server/arena'
import { goals, dayOf, seasonOf, wheel } from '../src/rewards'
import { table } from '../server/table'
import { Room } from '../server/room'
import { items } from '../src/items'
import type { Frame, Request } from '../src/protocol'

const ok = (f: Frame) => {
  if ('error' in f) throw Error(f.error)
  return f
}
function house(n = 4) {
  const { db, sql } = memory()
  for (let i = 0; i < n; i++)
    sql
      .prepare('INSERT INTO bidders(owner,handle,slug,look) VALUES(?,?,?,0)')
      .run('uid' + i, 'Player' + i, 'player' + i)
  const move = (i: number, code: string, seq: number, action?: Request) =>
    table(db, { code, key: i.toString(16).padStart(32, '0'), seq, action }, 'uid' + i)
  const queue = async (i: number, pool: string) =>
    ok(await move(i, '', 1, { type: 'CREATE', code: '', name: 'Player' + i, pool }))
  const snap = (code: string, round = 5) => {
    const state = JSON.parse(String(sql.prepare('SELECT state FROM rooms WHERE code=?').get(code)!.state))
    Object.assign(state.room.game, {
      phase: 'REVEAL',
      elapsed: 1500,
      index: items.findIndex((i) => i.name === 'Gold Bar'),
      round,
      leader: 0,
      price: 500,
    })
    state.room.lastTick = Date.now()
    sql.prepare('UPDATE rooms SET state=? WHERE code=?').run(JSON.stringify(state), code)
  }
  return { db, sql, move, queue, snap }
}
test('daily spin and cosmetic purchases are atomic, permanent and owner scoped', async () => {
  const { db } = house()
  const buy = () => wallet(db, 'uid0', { action: 'purchase', id: 1, coins: -1 })
  const attempts = await Promise.all([buy(), buy()])
  assert.equal(attempts.filter((x) => x.prize).length, 1)
  assert.equal((await wallet(db, 'uid0', { action: 'equip', id: 1 })).wallet?.coins, 100)
  assert.ok((await wallet(db, 'uid1', { action: 'equip', id: 1 })).error)
  assert.ok((await wallet(db, 'uid0', { action: 'purchase', id: 2 })).error)
  const spin = () => wallet(db, 'uid0', { action: 'spin' }, 1000000)
  const a = await Promise.all([spin(), spin()])
  assert.equal(a.filter((x) => x.prize).length, 1)
  const prize = a.find((x) => x.prize)!.prize!
  assert.equal(prize.coins, wheel[prize.sector!])
  assert.equal((await wallet(db, 'uid0', { action: 'spin' }, 100000000)).wallet?.style, 1)
})
test('daily missions, pass thresholds, reset and one-time achievements', async () => {
  const { db, sql } = house()
  const now = Date.UTC(2026, 0, 31, 12)
  const read = async (t = now) => (await wallet(db, 'uid0', { action: 'wallet' }, t)).wallet!
  const w = await read()
  const { daily, pass, badges } = goals(w)
  const claim = (id: string) => wallet(db, 'uid0', { action: 'claim', id }, now)
  assert.ok((await claim(pass[4].key)).error)
  sql
    .prepare('UPDATE bidders SET day=?,lots=3,wins=1,season=?,points=600 WHERE owner=?')
    .run(dayOf(now), seasonOf(now), 'uid0')
  for (const task of [daily[0], pass[4], badges[0]]) {
    assert.ok((await claim(task.key)).prize)
    assert.ok((await claim(task.key)).error)
  }
  const tomorrow = await read(now + 86400000)
  assert.equal(tomorrow.points + tomorrow.lots, 0)
  assert.ok(tomorrow.vault.owned.includes(pass[4].style!))
  assert.ok(tomorrow.vault.stamps.includes(badges[0].key))
})
test('ranked auto-pairing, all-mode voice routing and authoritative loot settle once', async () => {
  const { db, move, snap, queue } = house()
  const [first, second] = await Promise.all([queue(0, 'rank'), queue(1, 'rank')])
  const code = first.lobby.code
  assert.equal(second.lobby.code, code)
  ok(await move(0, code, 2, { type: 'VOICE', to: 1, round: 0, signal: 'signal' }))
  assert.equal(ok(await move(1, code, 2)).game?.online?.signals?.[0], 'signal')
  snap(code)
  await Promise.all([move(0, code, 3), move(1, code, 3)])
  const w = (await wallet(db, 'uid0', { action: 'wallet' })).wallet!
  assert.equal(w.loot[items.findIndex((i) => i.name === 'Gold Bar')], 1)
  assert.deepEqual([w.coins, w.points, w.buys, w.lots], [265, 35, 1, 1])
  const observer = (await wallet(db, 'uid1', { action: 'wallet' })).wallet!
  assert.deepEqual(observer.loot, {})
})
test('friend acceptance, online status, invitations, removal and push endpoint restrictions', async () => {
  const { db, move } = house()
  const run = (i: number, action: string, j = 1, code = '') =>
    social(db, 'uid' + i, { action, handle: 'Player' + j, code })
  const code = ok(await move(0, '', 1, { type: 'CREATE', name: 'Player0', code: '' })).lobby.code
  await run(0, 'request')
  await run(0, 'accept')
  assert.ok('error' in (await run(0, 'invite', 1, code)))
  await run(1, 'accept', 0)
  await run(0, 'invite', 1, code)
  const r = await run(1, 'contacts', 0)
  assert.ok('contacts' in r && r.contacts)
  assert.equal((r.contacts[0] as any).invite, code)
  assert.equal((r.contacts[0] as any).online, 1)
  await run(0, 'remove')
  assert.ok('error' in (await run(0, 'invite', 1, code)))
  assert.ok('error' in (await social(db, 'uid1', { action: 'subscribe', endpoint: 'https://example.org/' })))
})
test('only the traitor sees contents. Other players cannot read voice signals', () => {
  const r = new Room()
  for (let i = 0; i < 4; i++) r.add('P' + i, { mode: 'Traitor', look: 0, venue: 'Vault' })
  for (const m of r.members) m.ready = true
  r.act(0, { type: 'BEGIN' }, 1)
  const views = r.members.map((m) => r.view(m.seat, 1)!)
  assert.equal(views.filter((v) => v.online?.secret?.includes(items[r.game!.index].name)).length, 1)
  r.act(2, { type: 'VOICE', round: 1, to: 3, signal: 'abc' }, 2)
  assert.equal(r.view(0, 2)?.online?.signals?.[2], '')
  assert.equal(r.view(3, 2)?.online?.signals?.[2], 'abc')
})
test('spectators see only public state, can vote once and force a pass on the next lot', async () => {
  const { db, move, snap } = house()
  const code = ok(await move(0, '', 1, { type: 'CREATE', code: '', name: 'Player0', watch: 'stream' })).lobby
    .code
  ok(await move(1, code, 1, { type: 'JOIN', code, name: 'Player1' }))
  await move(1, code, 2, { type: 'TOGGLE' })
  await move(0, code, 2, { type: 'BEGIN' })
  const vote = { code, round: 1, target: 1 }
  assert.ok((await watch(db, 'uid0', vote)).error)
  assert.ok((await watch(db, '', vote)).error)
  const f = await watch(db, 'uid2', vote)
  assert.doesNotMatch(JSON.stringify(f), /owner|secret|clue|signal|index|ticket/i)
  assert.equal((await watch(db, 'uid2', { ...vote, target: 0 })).feed?.mine, 2)
  snap(code, 1)
  await move(0, code, 3, { type: 'NEXT', round: 1 })
  const next = ok(await move(1, code, 3, { type: 'NEXT', round: 1 })).game!
  assert.equal(next.passed[0], true)
  assert.equal(next.online?.jammed, 'Player1')
})
for (const n of [8, 16])
  test('cup with ' + n + ' players advances qualifiers and records a single championship', async () => {
    const { db, queue, snap, move, sql } = house(n)
    const { cup } = await tournament(db, 'Player0', { action: 'cupCreate', size: n })
    const id = cup!.code
    for (let i = 1; i < n; i++) await tournament(db, 'Player' + i, { action: 'cupJoin', code: id })
    async function play(ids: number[]) {
      let code = ''
      for (const i of ids) code = (await queue(i, id)).lobby.code
      snap(code)
      await move(ids[0], code, 2)
      for (const i of ids) ok(await move(i, code, 3, { type: 'NEXT_END', round: 5 }))
      await move(ids[0], code, 4, { type: 'NEXT_END', round: 5 })
    }
    const finals = []
    for (let i = 0; i < n; i += 4) {
      await play([i, i + 1, i + 2, i + 3])
      finals.push(i)
    }
    assert.equal(Object.keys((await getCup(db, id))!.cup.winners).length, n / 4)
    await play(finals)
    assert.equal((await getCup(db, id))!.cup.winners.final, 'Player0')
    assert.equal(sql.prepare('SELECT sum(cups) AS total FROM bidders').get()?.total, 1)
  })
