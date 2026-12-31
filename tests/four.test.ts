import test from 'node:test'
import assert from 'node:assert/strict'
import { memory } from './database'
import { exchange } from '../server/exchange'
import { wallet } from '../server/wallet'
import { Room } from '../server/room'
import { table } from '../server/table'
import { items } from '../src/items'
import { initial, deal, result, bid, tick } from '../src/game'
import { localBidder } from '../src/bidders'
import { defaults, team, standings, type Mode } from '../src/rules'
import type { Frame, Request } from '../src/protocol'
const start = (mode: Mode) => initial(deal(), undefined, { ...defaults, mode })
const ok = (f: Frame) => {
  if ('error' in f) throw Error(f.error)
  return f
}
function players() {
  const { sql, db } = memory()
  for (const id of ['a', 'b', 'c'])
    sql
      .prepare('INSERT INTO bidders(owner,handle,slug,look) VALUES(?,?,?,0)')
      .run(id, id.repeat(3), id.repeat(3))
  const move = async (id: string, seq: number, code = '', action?: Request | { type: 'LEAVE' }) =>
    ok(await table(db, { key: id.repeat(32), code, seq, action }, id))
  const create = (id: string, pool?: string, solo = false) =>
    move(id, 1, '', {
      type: 'CREATE',
      name: id.repeat(3),
      code: '',
      solo,
      pool,
      config: { ...defaults, mode: 'Storage Wars' },
    })
  return { sql, db, move, create }
}
test('three distinct locker finds stay hidden until the sale and settle once on resume', async () => {
  const { sql, db, move, create } = players()
  const { lobby, game } = await create('a', undefined, true)
  assert.equal(game!.index, -1)
  assert.equal(game!.cargo, undefined)
  assert.equal((await create('a', undefined, true)).lobby.code, lobby.code)
  const state = JSON.parse(String(sql.prepare('SELECT state FROM rooms').get()!.state))
  state.players[0].seen -= 720000
  state.room.deadline -= 720000
  sql.prepare('UPDATE rooms SET state=?').run(JSON.stringify(state))
  const back = await move('a', 2, lobby.code)
  assert.equal(back.game!.phase, 'INSPECT')
  assert.ok(back.game!.online!.wait > 20)
  const ids = state.room.game.cargo as number[]
  assert.equal(new Set(ids).size, 3)
  Object.assign(state.room.game, { leader: 0, phase: 'REVEAL', elapsed: 1501, tier: 0 })
  state.players[0].seen = Date.now()
  state.room.lastTick = Date.now()
  sql.prepare('UPDATE rooms SET state=?').run(JSON.stringify(state))
  const [r] = await Promise.all([move('a', 3, lobby.code), move('a', 3, lobby.code)])
  assert.equal(
    result(r.game!).item.actualValue,
    ids.reduce((n, i) => n + items[i].actualValue, 0),
  )
  const w = await wallet(db, 'a', { action: 'wallet' })
  assert.deepEqual(w.wallet!.loot, Object.fromEntries(ids.map((i) => [i, 1])))
})
test('six roulette lots contain exactly one bomb, endless skips the golden finale', () => {
  let s = start('Russian Roulette'),
    bombs = 0
  for (let i = 1; i <= 6; i++) {
    bombs += Number(items[s.index].explodes)
    assert.equal(result(s).over, i === 6)
    s = initial(deal(), s)
  }
  assert.equal(bombs, 1)
  const run = start('Endless Auction')
  run.round = 5
  assert.equal(result(run).over, false)
  run.cash[0] = 0
  assert.equal(result(run).over, true)
})
test('millionaire stakes, shared wallets, team projections and boss seat', () => {
  const rich = start('Millionaire')
  assert.equal(rich.price, 10000)
  assert.equal(rich.cash[0], 100000)
  const s = start('Team Battle')
  s.phase = 'BIDDING'
  const raised = bid(s, 0, 100)
  assert.equal(bid(raised, 1, 200), raised)
  const settled = tick({ ...raised, phase: 'REVEAL' }, 1500, 0, localBidder)
  assert.equal(settled.cash[0], settled.cash[1])
  assert.equal(standings(settled).length, 2)
  const r = new Room()
  for (let i = 0; i < 3; i++) r.add('Person' + i, { ...defaults, mode: 'Boss Auction' })
  assert.throws(() => r.add('fourth'))
  for (const m of r.members) m.ready = true
  r.act(0, { type: 'BEGIN' }, 1)
  const v = r.view(2, 1)!
  assert.equal(v.online!.names[3], 'Baron')
  assert.ok(team(v, 0, 2))
  assert.equal(v.cash[3], 2200)
})
test('only one impostor can plant one private clue during inspection', () => {
  const r = new Room()
  r.add('First', { ...defaults, mode: 'Impostor' })
  r.add('Second')
  r.members[1].ready = true
  r.act(0, { type: 'BEGIN' }, 1)
  const spy = r.view(0, 1)!.online!.impostor ? 0 : 1
  const fake = { type: 'FAKE', round: 1, target: 1 } as const
  assert.equal(r.act(1 - spy, fake, 2), false)
  assert.equal(r.act(spy, fake, 2), true)
  assert.equal(r.act(spy, fake, 3), false)
  assert.equal(r.view(1 - spy, 4)!.faked[0], false)
  r.game!.opened = true
  assert.equal(r.view(1 - spy, 5)!.faked[0], true)
})
test('offers require friends and transfer one copy on concurrent acceptance', async () => {
  const { sql, db } = players()
  sql.prepare('UPDATE bidders SET loot=? WHERE owner=?').run('{"0":1}', 'a')
  sql.prepare('UPDATE bidders SET loot=? WHERE owner=?').run('{"1":2}', 'b')
  const send = () => exchange(db, 'a', { action: 'offer', handle: 'bbb', offer: 0, want: 1 })
  assert.ok('error' in (await send()))
  sql.exec("INSERT INTO links(a,b,sender,accepted) VALUES('a','b','a',1)")
  const pending = await send()
  assert.ok('offers' in pending)
  const id = pending.offers[0].id
  assert.ok('error' in (await exchange(db, 'c', { action: 'acceptOffer', id })))
  const accept = () => exchange(db, 'b', { action: 'acceptOffer', id })
  assert.equal((await Promise.all([accept(), accept()])).filter((x) => 'offers' in x).length, 1)
  assert.deepEqual((await wallet(db, 'a', { action: 'wallet' })).wallet!.loot, { 1: 1 })
  assert.deepEqual((await wallet(db, 'b', { action: 'wallet' })).wallet!.loot, { 0: 1, 1: 1 })
})
test('workshop protects the last copy, debits shards and honours the limited rotation', async () => {
  const { sql, db } = players()
  sql.prepare('UPDATE bidders SET loot=?,coins=2000').run('{"0":4}')
  const act = (action: string, id: number) => wallet(db, 'a', { action, id }, Date.UTC(2027, 0, 2))
  for (let i = 0; i < 3; i++) assert.ok((await act('salvage', 0)).wallet)
  assert.ok((await act('salvage', 0)).error)
  assert.equal((await act('craft', 11)).wallet!.materials, 0)
  assert.ok((await act('craft', 11)).error)
  assert.ok((await act('purchase', 14)).error)
  assert.ok((await act('purchase', 13)).wallet)
  const sales = await Promise.all([act('sell', 0), act('sell', 0)])
  assert.equal(sales.filter((s) => s.prize).length, 1)
})
test('rank chooses close ratings and records a single zero-sum forfeit', async () => {
  const { sql, move, create } = players()
  sql.exec("UPDATE bidders SET elo=1800 WHERE owner='b'")
  const a = await create('a', 'rank'),
    b = await create('b', 'rank'),
    c = await create('c', 'rank')
  assert.notEqual(a.lobby.code, b.lobby.code)
  assert.equal(c.lobby.code, a.lobby.code)
  await assert.rejects(move('a', 2, a.lobby.code, { type: 'LEAVE' }), /Left room/)
  await move('c', 3, c.lobby.code)
  assert.equal(sql.prepare("SELECT elo FROM bidders WHERE owner='a'").get()!.elo, 1184)
  assert.equal(sql.prepare("SELECT elo FROM bidders WHERE owner='c'").get()!.elo, 1216)
  assert.equal(sql.prepare('SELECT count(*) AS n FROM history').get()!.n, 2)
})

test('a waiting pair matches on a later poll when their Elo window widens', async () => {
  const { sql, move, create } = players()
  sql.exec("UPDATE bidders SET elo=1600 WHERE owner='b'")
  const a = await create('a', 'rank'),
    b = await create('b', 'rank')
  assert.notEqual(a.lobby.code, b.lobby.code)
  sql
    .prepare("UPDATE rooms SET state=json_set(state,'$.queued',?) WHERE code=?")
    .run(Date.now() - 40000, a.lobby.code)
  sql
    .prepare("UPDATE rooms SET state=json_set(state,'$.queued',?) WHERE code=?")
    .run(Date.now() - 8000, b.lobby.code)
  const f = await move('b', 2, b.lobby.code)
  assert.equal(f.lobby.code, a.lobby.code)
  assert.equal(f.game?.phase, 'INSPECT')
  assert.equal((await move('b', 2, b.lobby.code)).lobby.me, 1)
})
