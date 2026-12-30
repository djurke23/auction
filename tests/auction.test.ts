import assert from 'node:assert/strict'
import test from 'node:test'
import { deal, initial, reducer, result, type State } from '../src/game'
import { items } from '../src/items'

const start = () => reducer(reducer(initial(deal()), { type: 'READY' }), { type: 'START' })
test('menu waits for Play and returning home resets the auction', () => {
  const s = initial(deal())
  assert.equal(s.phase, 'MENU')
  assert.equal(reducer(s, { type: 'START' }), s)
  assert.equal(reducer(s, { type: 'USE', tool: 'Flashlight' }), s)
  assert.equal(reducer(s, { type: 'READY' }).phase, 'INSPECT')
  const back = reducer({ ...start(), paused: true }, { type: 'HOME', deal: deal() })
  assert.equal(back.phase, 'MENU')
  assert.equal(back.paused, false)
})
const tick = (s: State, ms: number, r = 0.5) => reducer(s, { type: 'TICK', ms, r })
const raise = (s: State, amount: number) => reducer(s, { type: 'BID', amount })
const open = (s: State) => tick(tick(s, 10000), 1500)
const itemIndex = (name: string) => items.findIndex((i) => i.name === name)

test('one private clue per seat, all angles in play, no full silhouette delivered', () => {
  let used: number[] = []
  for (let i = 0; i < items.length; i++) {
    const d = deal(used)
    assert.ok(!used.includes(d.index))
    used.push(d.index)
    assert.equal(d.clues.length, 4)
    assert.equal(new Set(d.clues.map((c) => c.kind)).size, 3)
    for (const c of d.clues)
      if (c.kind === 'Shadow') {
        assert.notEqual(c.value, items[d.index].icon)
        assert.match(c.value, /^M/)
      }
    assert.equal(d.chat.length, 3)
  }
})
test('one tool, irreversible pass, no actions during pause', () => {
  const s = reducer(initial(deal()), { type: 'READY' })
  const inspecting = reducer(s, { type: 'USE', tool: 'Flashlight' })
  const active = reducer(inspecting, { type: 'START' })
  assert.equal(reducer(active, { type: 'USE', tool: 'Stethoscope' }).tool, 'Flashlight')
  const paused = reducer(active, { type: 'PAUSE' })
  assert.equal(tick(paused, 12500), paused)
  assert.equal(raise(paused, 100), paused)
  const passed = reducer(reducer(paused, { type: 'RESUME' }), { type: 'PASS' })
  assert.equal(raise(passed, 100), passed)
})
test('bid floor, wallet limits, clock extension and no self-outbidding', () => {
  const s = start()
  assert.equal(raise(s, 99), s)
  assert.equal(raise(s, 1001), s)
  const bid = raise(s, 100)
  assert.equal(bid.leader, 0)
  assert.equal(raise(bid, 150), bid)
  assert.equal(reducer(bid, { type: 'PASS' }), bid)
  const challenged = { ...bid, leader: 2, time: 750 }
  assert.equal(raise(challenged, 125), challenged)
  assert.equal(raise(challenged, 150).time, 1950)
  assert.equal(raise({ ...challenged, price: 980 }, 1000).price, 1000)
})
test('settles one time after the full reveal interval, even on a loss', () => {
  for (let index = 0; index < items.length; index++) {
    const s = raise({ ...start(), index }, 350)
    const gavel = tick(s, 10000)
    assert.equal(gavel.phase, 'REVEAL')
    assert.equal(tick(gavel, 1499).opened, false)
    const done = tick(gavel, 1500)
    assert.equal(done.opened, true)
    assert.deepEqual(done.cash, [
      650 +
        (items[index].actualValue > 0
          ? Math.round(items[index].actualValue * (1 + s.tier * 0.1))
          : items[index].actualValue),
      1000,
      1000,
      1000,
    ])
    assert.equal(tick(done, 1500), done)
    assert.equal(raise(done, 1000), done)
  }
})
test('bomb, bankruptcy, and no-sale outcomes', () => {
  const boom = open(raise({ ...start(), index: itemIndex('Live Bomb') }, 100))
  assert.equal(result(boom).badge, 'BOOM')
  assert.equal(result(boom).over, true)
  assert.equal(boom.cash[0], 500)
  const broke = open(raise({ ...start(), index: itemIndex('Empty Air') }, 1000))
  assert.equal(result(broke).over, true)
  const unsold = open({ ...start(), index: itemIndex('Live Bomb') })
  assert.equal(result(unsold).over, false)
  assert.deepEqual(unsold.cash, [1000, 1000, 1000, 1000])
})
test('five rounds preserve earnings and a single restart clears every balance and tool', () => {
  let s = start()
  for (let n = 1; n <= 5; n++) {
    s = reducer(s, { type: 'USE', tool: 'X-Ray Strip' })
    const bidAmount = n === 5 ? Math.ceil(s.cash[0] / 2) : 100
    const expected = s.cash[0] + (n === 5 ? bidAmount : 1300)
    s = open(
      raise(
        { ...s, tier: n === 5 ? 3 : 0, index: itemIndex(n === 5 ? 'Gold Bar' : 'Diamond Crown') },
        bidAmount,
      ),
    )
    assert.equal(s.cash[0], expected)
    assert.equal(s.round, n)
    assert.equal(result(s).over, n === 5)
    if (n < 5) {
      s = reducer(s, { type: 'NEXT', deal: deal(s.previous) })
      assert.equal(s.tool, null)
      s = reducer(s, { type: 'START' })
    }
  }
  s = reducer(s, { type: 'NEXT_END' })
  assert.equal(s.phase, 'GAME_OVER')
  s = reducer(s, { type: 'RESTART', deal: deal() })
  assert.equal(s.phase, 'INSPECT')
  assert.deepEqual(s.cash, [1000, 1000, 1000, 1000])
  assert.equal(s.round, 1)
  assert.equal(s.tool, null)
  assert.equal(s.leader, null)
})
test('bots complete auctions without exceeding cash or paying twice', () => {
  for (let i = 0; i < 100; i++) {
    let s = reducer(start(), { type: 'PASS' })
    for (let t = 0; t < 800 && !s.opened; t++) s = tick(s, 50, ((t + 17 * i) % 101) / 101)
    assert.equal(s.opened, true)
    assert.notEqual(s.leader, 0)
    assert.ok(s.price <= 1000)
    assert.equal(
      s.cash.reduce((a, b) => a + b),
      4000 + result(s).net,
    )
  }
})
