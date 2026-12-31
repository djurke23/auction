import assert from 'node:assert/strict'
import test from 'node:test'
import { Room } from '../server/room'
import { wallet } from '../server/wallet'
import { memory } from './database'
import { items } from '../src/items'
import { result } from '../src/game'
import { defaults, standard, type Mode } from '../src/rules'
import { pieces } from '../src/rewards'

function game(mode: Mode = 'Secret Roles', size = 8) {
  const room = new Room()
  for (let n = 0; n < size; n++) {
    room.add('Bidder' + n, {
      ...defaults,
      house: { ...standard, seconds: 6, cash: 2000, rounds: 3, bombs: 0, auto: true },
    })
    assert.ok(room.act(n, { type: 'VOTE', mode, venue: 'Kyoto' }, 0))
    if (n) room.act(n, { type: 'TOGGLE' }, 0)
  }
  assert.ok(room.act(0, { type: 'BEGIN' }, 0))
  return room
}
function all(r: Room, type: 'START' | 'NEXT' | 'NEXT_END' | 'RESTART', now = 1) {
  const round = r.game!.round
  for (const m of r.members) assert.ok(r.act(m.seat, { type, round }, now))
}
const move = (r: Room, i: number, move: string, target: number, now = 2) =>
  r.act(i, { type: 'PARTY', round: r.game!.round, move, target }, now)
function open(r: Room) {
  r.advance(15000)
  r.advance(17000)
  assert.ok(r.game!.opened)
}
test('eight-seat private votes, hidden roles, reconnect and targeted voice', () => {
  const r = game()
  assert.equal(r.game!.venue, 'Kyoto')
  assert.equal(r.game!.time, 6000)
  assert.equal(r.game!.cash[7], 2000)
  assert.equal(r.game!.order.length, 0)
  assert.equal(r.act(7, { type: 'VOICE', to: 6, signal: 'hello', round: 0 }, 0), true)
  const restored = Room.load(JSON.parse(JSON.stringify(r.save())))
  const views = r.members.map((m) => restored.view(m.seat, 0)!)
  assert.equal(new Set(views.map((s) => s.online?.party?.mission)).size, 8)
  assert.equal(views[6].online?.signals?.[7], 'hello')
  assert.equal(views[5].online?.signals?.[7], '')
  for (const s of views) {
    assert.equal(s.clues.length, 1)
    assert.equal(s.index, -1)
    assert.equal(s.awards, undefined)
  }
  all(restored, 'START')
  assert.ok(restored.act(7, { type: 'BID', amount: 100, round: 1 }, 100))
  assert.equal(restored.view(6, 200)?.leader, 7)
  open(restored)
  assert.equal(restored.view(4, 17000)?.clues.length, 8)
})
test('private effects consume one use, expire, reflect and cannot enter ranked', () => {
  const r = game('Classic')
  all(r, 'START')
  assert.ok(move(r, 1, 'Mirror', 0))
  assert.ok(move(r, 0, 'Blackout', 1))
  assert.equal(r.view(0, 2900)?.online?.party?.dark, true)
  assert.equal(r.view(0, 3002)?.online?.party?.dark, false)
  assert.equal(r.view(1, 100)?.online?.party?.dark, false)
  assert.equal(move(r, 0, 'Reverse', 3), false)
  assert.ok(move(r, 2, 'Pickpocket', 7))
  assert.equal(r.game!.cash[7], 1925)
  assert.equal(r.game!.cash[2], 2075)
  assert.ok(move(r, 3, 'Reverse', 1))
  assert.equal(r.view(0, 100)?.online?.party?.reversed, true)
  assert.ok(move(r, 4, 'rich', 0))
  assert.ok(move(r, 5, 'Call bluff', 5))
  r.competitive = true
  assert.equal(move(r, 6, 'Fake bid', 0), false)
  assert.equal(r.view(0, 100)?.online?.party, undefined)
  open(r)
  assert.equal(r.game!.cash[5], result(r.game!).item.actualValue < 500 ? 2150 : 1900)
})
test('hot potato cooldown and secret betrayal settle once', () => {
  const r = game('Hot Potato', 4)
  all(r, 'START')
  const from = r.save().party!.fuse
  const to = from === 0 ? 1 : 0
  assert.ok(move(r, from, 'toss', 1))
  assert.equal(move(r, to, 'toss', 1), false)
  open(r)
  assert.equal(r.game!.cash[to], 1550)
  const t = game('Trust Issues')
  assert.ok(move(t, 0, 'pair', 1))
  assert.ok(move(t, 1, 'pair', 1))
  all(t, 'START')
  assert.ok(move(t, 1, 'steal', 0))
  assert.equal(t.view(0, 0)?.online?.party?.steal, false)
  open(t)
  assert.deepEqual(t.game!.cash.slice(0, 2), [1850, 2400])
})
test('six garage items expire after 5s and rematch preserves party', () => {
  const r = game('Storage Wars 2.0')
  assert.equal(new Set(r.view(7, 4999)?.online?.garage).size, 6)
  assert.equal(r.view(7, 5000)?.online?.garage, undefined)
  assert.equal(r.view(7, 5000)?.cargo, undefined)
  const id = r.game!.match
  for (let n = 0; n < 3; n++) {
    const now = n * 21000
    all(r, 'START', now)
    r.advance(now + 10000)
    r.advance(now + 12000)
    assert.equal(r.view(0, now + 13000)?.cargo?.length, 6)
    all(r, n === 2 ? 'NEXT_END' : 'NEXT', now + 14000)
  }
  assert.equal(r.game!.phase, 'GAME_OVER')
  all(r, 'RESTART', 70000)
  assert.notEqual(r.game!.match, id)
  assert.equal(r.game!.phase, 'INSPECT')
  assert.equal(r.members.length, 8)
})
test('king decides the next edict, jackpots grow only on valid bids and a bomb shield works', () => {
  const r = game('King of the Table')
  all(r, 'START')
  r.act(0, { type: 'BID', amount: 100, round: 1 }, 5)
  open(r)
  assert.equal(move(r, 1, 'edict', 3, 18000), false)
  assert.ok(move(r, 0, 'edict', 3, 18000))
  all(r, 'NEXT', 18010)
  assert.equal(r.act(1, { type: 'USE', round: 2, tool: 'Flashlight' }, 18020), false)
  const t = game('Jackpot')
  all(t, 'START')
  t.act(0, { type: 'BID', amount: 100, round: 1 }, 2)
  t.act(0, { type: 'BID', amount: 200, round: 1 }, 3)
  assert.equal(t.game!.pot, 10)
  t.game!.index = items.findIndex((it) => it.explodes)
  assert.ok(move(t, 0, 'Second chance', 0))
  open(t)
  assert.equal(result(t.game!).boom, false)
  assert.equal(t.game!.saved, true)
})
test('cases have no duplicates and equipped accessories persist', async () => {
  const { db, sql } = memory()
  sql.exec("INSERT INTO bidders(owner,handle,slug,look,coins) VALUES ('a','First','first',0,3000)")
  const act = (action: string, id?: number) => wallet(db, 'a', { action, id })
  assert.ok((await act('wear', 2)).error)
  for (let i = 0; i < pieces.length; i++) await act('case')
  const w = (await act('wallet')).wallet!
  assert.equal(w.coins, 3000 - pieces.length * 120)
  assert.equal(new Set(w.vault.collection).size, pieces.length)
  assert.ok((await act('case')).error)
  await act('wear', 13)
  assert.equal((await act('wallet')).wallet!.vault.gear![4], 13)
  sql.close()
})
test('friend league excludes pending requests and uses atomic weekly rewards', async () => {
  const { db, sql } = memory()
  const now = Date.UTC(2026, 11, 30)
  for (const who of ['a', 'b', 'c']) {
    sql.prepare('INSERT INTO bidders(owner,handle,slug,look) VALUES (?,?,?,0)').run(who, who, who)
    for (let i = 0; i < 4; i++)
      sql
        .prepare('INSERT INTO history(owner,match,ended,data) VALUES (?,?,?,?)')
        .run(who, who + i, now, JSON.stringify({ mode: 'Classic', win: true, forfeit: false }))
  }
  sql.exec("INSERT INTO links(a,b,sender,accepted) VALUES ('a','b','a',1),('a','c','a',0)")
  const league = (await wallet(db, 'a', { action: 'league' }, now)).league!
  assert.deepEqual(
    league.rows.map((r) => r.name),
    ['a', 'b'],
  )
  assert.equal(league.rows[0].points, 16)
  const claim = () => wallet(db, 'a', { action: 'bonus', id: league.tasks[0].key }, now)
  assert.equal((await Promise.all([claim(), claim()])).filter((r) => r.prize).length, 1)
  assert.equal((await wallet(db, 'a', { action: 'league' }, now + 7 * 86400000)).league!.tasks[0].have, 0)
  sql.close()
})
