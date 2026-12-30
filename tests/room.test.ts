import assert from 'node:assert/strict'
import test from 'node:test'
import { Room } from '../server/room'
import { items } from '../src/items'

function table(players = 4) {
  const r = new Room()
  for (let i = 0; i < players; i++) r.add('Guest' + i)
  for (let i = 1; i < players; i++) r.act(i, { type: 'TOGGLE' }, 0)
  assert.ok(r.act(0, { type: 'BEGIN' }, 0))
  return r
}
test('host authority, ready gate, capacity, host transfer and empty seats', () => {
  const r = new Room()
  r.add('Host')
  assert.equal(r.act(0, { type: 'BEGIN' }, 0), false)
  r.add('Friend')
  assert.throws(() => r.add('FRIEND'))
  assert.equal(r.act(0, { type: 'BEGIN' }, 0), false)
  r.act(1, { type: 'TOGGLE' }, 0)
  assert.equal(r.act(1, { type: 'BEGIN' }, 0), false)
  r.remove(0, 0)
  assert.equal(r.host, 1)
  assert.equal(r.add('New'), 0)
  r.act(0, { type: 'TOGGLE' }, 0)
  assert.ok(r.act(1, { type: 'BEGIN' }, 0))
  assert.deepEqual(r.game?.order.sort(), [2, 3])
  assert.throws(() => r.add('Late'))
  assert.throws(() => table().add('Fifth'))
})
test('private tools, private clues, round checks and synchronized chat', () => {
  const r = table()
  const a = r.view(3, 0)!
  assert.equal(a.index, -1)
  assert.deepEqual(a.previous, [])
  assert.deepEqual(a.clues, [r.game!.clues[3]])
  assert.deepEqual(a.chat, [])
  assert.equal(a.online?.reading, undefined)
  assert.ok(r.act(3, { type: 'USE', tool: 'Stethoscope', round: 1 }, 0))
  assert.ok(!r.act(3, { type: 'USE', tool: 'X-Ray Strip', round: 1 }, 0))
  assert.ok(r.view(3, 0)?.online?.reading)
  assert.equal(r.view(3, 0)?.online?.icon, undefined)
  assert.equal(r.view(2, 0)?.online?.reading, undefined)
  assert.equal(r.view(2, 0)?.tool, null)
  assert.ok(!r.act(2, { type: 'USE', tool: 'Flashlight', round: 2 }, 0))
  assert.ok(r.act(1, { type: 'SAY', phrase: 2, round: 1 }, 0))
  assert.ok(!r.act(1, { type: 'SAY', phrase: 3, round: 1 }, 300))
  assert.equal(r.view(1, 0)?.chat[0].seat, 0)
  assert.equal(r.view(2, 0)?.chat[0].seat, 2)
})
test('simultaneous bids, countdown, reveal and cash match for every seat', () => {
  const r = table()
  for (let seat = 0; seat < 4; seat++) r.act(seat, { type: 'START', round: 1 }, 0)
  assert.equal(r.game?.phase, 'BIDDING')
  assert.equal(r.game?.order.length, 0)
  const offer = (seat: number, amount: number) => r.act(seat, { type: 'BID', round: 1, amount }, 2300)
  r.advance(2300)
  assert.ok(offer(3, 100))
  assert.equal(r.game?.time, 8900)
  assert.ok(!offer(0, 100))
  assert.ok(!offer(3, 150))
  assert.ok(!offer(0, 151))
  assert.ok(!offer(0, 1001))
  assert.ok(offer(2, 200))
  assert.ok(!r.act(2, { type: 'PASS', round: 1 }, 2300))
  assert.ok(r.act(3, { type: 'PASS', round: 1 }, 2300))
  assert.ok(!offer(3, 250))
  r.advance(12300)
  assert.equal(r.view(1, 12300)?.index, -1)
  r.advance(13800)
  for (let i = 0; i < 4; i++) {
    const s = r.view(i, 13800)!
    assert.equal(s.index, r.game!.index)
    assert.equal(s.clues.length, 4)
    assert.equal(s.online?.seats[s.leader!], 2)
    assert.equal(
      s.cash[s.leader!],
      800 +
        (items[s.index].actualValue > 0
          ? Math.round(items[s.index].actualValue * (1 + s.tier * 0.1))
          : items[s.index].actualValue),
    )
  }
})
test('five lots, no sale, automatic progression and rematch in the same lobby', () => {
  const r = table()
  const start = 50500
  for (let round = 1; round <= 5; round++) {
    const t = (round - 1) * start
    assert.equal(r.game?.round, round)
    r.advance(t + 25000)
    assert.equal(r.game?.phase, 'BIDDING')
    r.advance(t + 35000)
    r.advance(t + 36500)
    assert.equal(r.game?.opened, true)
    r.advance(t + start)
  }
  assert.equal(r.game?.phase, 'GAME_OVER')
  for (let seat = 0; seat < 4; seat++) r.act(seat, { type: 'RESTART', round: 5 }, 300000)
  assert.equal(r.game, null)
  assert.equal(r.members.length, 4)
  assert.ok(r.members.every((m) => !m.ready))
})
test('departing host gets an AI replacement without resetting the auction', () => {
  const r = table(2)
  r.remove(0, 500)
  assert.equal(r.host, 1)
  assert.ok(r.game?.order.includes(0))
  assert.ok(!r.game?.order.includes(1))
  r.act(1, { type: 'START', round: 1 }, 800)
  for (let t = 900; t < 50000 && !r.game?.opened; t += 100) r.advance(t)
  assert.ok(r.game?.opened)
})
