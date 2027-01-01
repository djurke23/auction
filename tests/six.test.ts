import test from 'node:test'
import assert from 'node:assert/strict'
import { Room } from '../server/room'
import { circle } from '../server/circle'
import { wallet } from '../server/wallet'
import { memory } from './database'
import { items } from '../src/items'
import { defaults, standard, rounds, sixth, type Mode } from '../src/rules'
import { result } from '../src/game'
import { logos } from '../src/circle'
import type { SixMove } from '../src/season'

function open(mode: Mode, size = 4) {
  const r = new Room()
  for (let n = 0; n < size; n++) {
    r.add('User' + n, { ...defaults, mode, venue: 'Dubai', house: { ...standard, bombs: 0 } })
    if (n) r.act(n, { type: 'TOGGLE' }, 0)
  }
  assert.ok(r.act(0, { type: 'BEGIN' }, 0))
  assert.equal(r.game!.mode, mode)
  return r
}
function ready(r: Room, type: 'START' | 'NEXT' | 'NEXT_END' = 'START', now = 5) {
  const round = r.game!.round
  for (const m of r.members) assert.ok(r.act(m.seat, { type, round }, now))
}
function move(r: Room, i: number, op: string, args: Partial<SixMove> = {}, now = 10) {
  return r.act(i, { type: 'SIX', op, round: r.game!.round, ...args }, now)
}
function bid(r: Room, i: number, amount = 100, now = 15) {
  return r.act(i, { type: 'BID', amount, round: r.game!.round }, now)
}
function finish(r: Room, t = 20000) {
  r.advance(t)
  r.advance(t + 1600)
  assert.ok(r.game!.opened)
}
test('all season six modes restore private seats and resolve a lot', () => {
  for (const mode of sixth) {
    const r = Room.load(JSON.parse(JSON.stringify(open(mode, mode === '1v1 Duel' ? 2 : 4).save())))
    if (mode === 'Russian Auction') {
      const x = r.save().six!
      assert.equal(r.view(0, 1)!.clues[0].value, 'Pick a crate')
      assert.equal(move(r, 1, 'pick', { n: x.bomb }), false)
      assert.ok(move(r, 0, 'pick', { n: x.bomb }))
      assert.ok(items[r.game!.index].explodes)
      assert.equal(move(r, 0, 'pick', { n: 1 }), false)
    }
    if (mode === 'Debt Simulator') assert.equal(r.game!.debt[0], 2000)
    if (mode === '1v1 Duel') {
      assert.equal(r.game!.cash.length, 2)
      assert.equal(rounds(r.game!), 3)
      assert.equal(r.view(0, 1)?.online?.party?.dirty, false)
    }
    const view = r.view(1, 1)!
    assert.equal(view.clues.length, 1)
    assert.equal(view.index, -1)
    assert.equal(view.online?.six?.hand.length, mode === '1v1 Duel' ? 0 : 3)
    ready(r)
    if (mode === 'Dictator') {
      assert.equal(bid(r, 0), false)
      assert.ok(bid(r, 1))
    }
    if (mode === 'Absolute Chaos') {
      r.advance(5006)
      assert.ok(r.view(1, 5006)?.online?.six?.news)
    }
    finish(r)
    if (mode === 'Dictator') assert.equal(r.game!.cash[0], 1025)
  }
})
test('escrow reserves the limit and returns unused funds, including after reconnect', () => {
  const a = open('Classic')
  assert.ok(move(a, 0, 'offer', { n: 3, to: 1, amount: 500 }))
  assert.equal(a.view(2, 12)?.online?.six?.offers.length, 0)
  assert.ok(move(a, 1, 'accept', { n: 1 }))
  const r = Room.load(JSON.parse(JSON.stringify(a.save())))
  assert.equal(r.game!.cash[0], 500)
  ready(r)
  assert.equal(bid(r, 0), false)
  assert.ok(bid(r, 1))
  finish(r)
  assert.equal(r.game!.leader, 0)
  assert.equal(r.game!.cash[0], 1000 + result(r.game!).net)
  assert.equal(r.game!.cash[1], 1000)
})
test('10 second resale window accepts one transfer and debits exactly once', () => {
  const r = open('Deal or Steal')
  ready(r)
  assert.ok(bid(r, 0))
  r.advance(12000)
  assert.equal(r.view(0, 13000)?.online?.six?.closing, 9000)
  assert.equal(bid(r, 2, 150, 13000), false)
  assert.ok(move(r, 0, 'offer', { to: 1, n: 4, amount: 300 }, 13000))
  assert.ok(move(r, 1, 'accept', { n: 1 }, 14000))
  assert.equal(move(r, 1, 'accept', { n: 1 }, 14000), false)
  finish(r, 14001)
  assert.equal(r.game!.leader, 1)
  assert.equal(r.game!.cash[0], 1200)
  assert.equal(r.game!.cash[1], 700 + result(r.game!).item.actualValue)
})
test('a gifted crate credits the right local seat and the bidder pays', () => {
  const r = open('Gift of Death')
  ready(r)
  assert.ok(move(r, 2, 'gift', { to: 1 }))
  assert.ok(bid(r, 2))
  finish(r)
  assert.equal(r.view(0, 22000)!.recipient, 0)
  assert.equal(r.game!.cash[2], 900)
  assert.equal(r.game!.cash[0], 1000 + result(r.game!).item.actualValue)
})
test('private card freeze expires and ranked games decline new actions', () => {
  const r = open('Classic')
  r.save().six!.people[0].hand = [1, 2, 3]
  ready(r)
  assert.ok(move(r, 0, 'card', { n: 1, to: 1 }))
  assert.equal(move(r, 0, 'card', { n: 1, to: 1 }), false)
  assert.equal(bid(r, 1), false)
  assert.ok(bid(r, 1, 100, 3011))
  assert.ok(move(r, 0, 'card', { n: 2 }, 3020))
  assert.equal(r.game!.leader, null)
  r.competitive = true
  assert.equal(move(r, 0, 'card', { n: 3 }), false)
  assert.equal(r.view(0, 3100)?.online?.six, undefined)
})
test('secret mole is exposed by a majority after the last loss', () => {
  const r = open('The Mole')
  const mole = r.save().six!.mole
  assert.equal(r.members.filter((m) => r.view(m.seat, 0)?.online?.six?.role === 'You are the mole').length, 1)
  r.game!.round = 5
  r.game!.index = items.findIndex((i) => i.actualValue === 0 && !i.explodes)
  ready(r)
  assert.ok(bid(r, (mole + 1) % 4))
  finish(r)
  assert.equal(r.game!.cash[mole], 1000)
  assert.equal(r.view(mole, 22000)?.online?.six?.pot, 200)
  assert.equal(r.view((mole + 1) % 4, 22000)?.online?.six?.pot, 0)
  for (let i = 0; i < 4; i++)
    if (i !== mole) assert.ok(move(r, i, 'vote', { to: mole < i ? mole + 1 : mole }, 22000))
  ready(r, 'NEXT_END', 23000)
  assert.equal(r.game!.cash[mole], 1000)
})
test('heist and wallet swap resolve once', () => {
  const r = open('Bank Heist')
  r.game!.round = 5
  r.game!.index = 0
  ready(r)
  assert.ok(move(r, 2, 'run'))
  assert.ok(bid(r, 1))
  finish(r)
  assert.equal(r.game!.cash[2], 1300)
  const a = open('Body Swap')
  a.game!.round = 2
  a.game!.cash = [200, 300, 400, 500]
  ready(a)
  finish(a)
  ready(a, 'NEXT', 22000)
  assert.notEqual(a.game!.cash[0], 200)
  assert.deepEqual([...a.game!.cash].sort(), [200, 300, 400, 500])
})
test('only host can hand over and only idle seats can be voted out', () => {
  const r = new Room()
  for (let i = 0; i < 3; i++) r.add('User' + i)
  assert.equal(r.act(1, { type: 'HOST', target: 2 }, 0), false)
  assert.ok(r.act(0, { type: 'HOST', target: 1 }, 1))
  assert.equal(r.host, 1)
  for (const i of [0, 1]) r.act(i, { type: 'KICK', target: 2 }, 100)
  assert.equal(r.members.length, 3)
  r.act(1, { type: 'KICK', target: 2 }, 30200)
  assert.equal(r.members.length, 2)
})
test('daily login, accepted friends, permanent gifts and private clan membership', async () => {
  const { db, sql } = memory()
  sql.exec(
    "INSERT INTO bidders(owner,handle,slug,look) VALUES ('a','Alice','alice',0),('b','Boris','boris',0),('c','Chris','chris',0);INSERT INTO links(a,b,sender,accepted) VALUES ('a','b','a',1)",
  )
  sql
    .prepare("UPDATE bidders SET vault=? WHERE owner='a'")
    .run(JSON.stringify({ collection: [7], gear: [0, 0, 7] }))
  const login = (day: number) => wallet(db, 'a', { action: 'login6' }, day * 86400000)
  assert.equal((await login(1)).wallet?.vault.streak, 1)
  assert.ok((await login(1)).error)
  assert.equal((await login(2)).wallet?.vault.streak, 2)
  assert.equal((await login(4)).wallet?.vault.streak, 1)
  assert.ok((await circle(db, 'c', { op: 'dm', to: 'Boris', text: 'hey' })).error)
  await circle(db, 'a', { op: 'dm', to: 'Boris', text: 'hey' })
  assert.equal((await circle(db, 'b', { to: 'Alice' })).circle?.rival?.chat[0].text, 'hey')
  assert.deepEqual((await circle(db, 'a', { op: 'gift', to: 'Boris', id: 7 })).circle?.gear, [])
  assert.deepEqual((await circle(db, 'b', {})).circle?.gear, [7])
  assert.ok((await circle(db, 'a', { op: 'gift', to: 'Boris', id: 7 })).error)
  const created = await circle(db, 'a', { kind: 'clan', op: 'create', logo: logos[0], name: 'Six' })
  const code = created.circle!.clan!.code
  const joined = await circle(db, 'b', { kind: 'clan', op: 'join', code })
  assert.equal(joined.circle?.clan?.members.length, 2)
  assert.equal(joined.circle?.wars[0].name, 'Six')
  assert.ok((await circle(db, 'c', { kind: 'clan', op: 'chat', code, text: 'secret' })).error)
})
