import test from 'node:test'
import assert from 'node:assert/strict'
import { initial, deal, reducer, result, bid, type State } from '../src/game'
import { borrow, buy, loanAvailable, score, defaults, standings } from '../src/rules'
import { Room } from '../server/room'
import { items } from '../src/items'
const lot = (name: string) => items.findIndex((it) => it.name === name)
const start = (): State => ({ ...initial(deal()), phase: 'BIDDING', order: [] })
const tick = (s: State, ms: number) => reducer(s, { type: 'TICK', ms, r: 0.3 })
const sold = (s: State, i = 0, n = 100) => tick(tick(bid(s, i, n), 10001), 1500)
test('sudden death never limits a wallet, removes failed bidders and crowns the survivor', () => {
  let s = sold({ ...start(), mode: 'Sudden Death', index: lot('Empty Air') }, 0, 80000)
  assert.equal(s.cash[0], 1000)
  assert.equal(s.strikes[0], 1)
  for (const seat of [0, 1, 2]) {
    const next = initial(deal(), s)
    assert.equal(next.passed[0], seat !== 0)
    s = sold({ ...next, phase: 'BIDDING', index: lot(seat === 0 ? 'Empty Air' : 'Live Bomb') }, seat)
    assert.equal(result(s).over, seat === 2)
  }
  assert.equal(standings(s)[0], 3)
})
test('half-wallet floor is personal. The golden lot pays double or zero', () => {
  const s = { ...start(), cash: [801, 500, 1100, 700], round: 5, index: lot('Gold Bar') }
  assert.equal(bid(s, 0, 400), s)
  assert.equal(sold(s, 0, 401).cash[0], 1202)
  const first = bid(s, 1, 250)
  assert.equal(bid(first, 2, 450), first)
  assert.equal(sold({ ...s, index: lot('Empty Air') }, 2, 550).cash[2], 550)
})
test('purchased tricks persist for a single lot and never charge twice', () => {
  const r = sold({ ...start(), index: lot('Empty Air') })
  let after = buy(r, 0, { kind: 1, target: 1 })
  assert.equal(buy(after, 0, { kind: 2, target: 2 }), after)
  after = buy(after, 2, { kind: 0, target: 1 })
  after = buy(after, 1, { kind: 2, target: 0 })
  after = buy(after, 3, { kind: 3, target: 3 })
  const d = deal()
  const raw = d.clues[1]
  const next = initial(d, after)
  assert.notDeepEqual(next.clues[1], raw)
  assert.deepEqual(next.spies[0]?.clue, next.clues[1])
  assert.equal(next.passed[0], true)
  assert.equal(next.cash[0], 800)
  const paid = sold({ ...next, index: lot('Empty Air'), phase: 'BIDDING' }, 3, 300)
  assert.equal(result(paid).net, -150)
  assert.equal(initial(deal(), paid).insured[3], false)
})
test('round three loan revives the buyer once. Debt counts towards final net worth', () => {
  const r = sold({ ...start(), round: 3, index: lot('Empty Air') }, 0, 1000)
  assert.ok(loanAvailable(r, 0))
  const loan = borrow(r, 0)
  assert.equal(loan.cash[0], 500)
  assert.equal(loan.debt[0], 850)
  assert.equal(result(loan).over, false)
  assert.equal(borrow(loan, 0), loan)
  assert.equal(score({ ...loan, round: 5 }, 0), -350)
})
test('Duo limits seats, keeps clues distinct and settles one shared balance', () => {
  for (let n = 0; n < 30; n++) {
    const r = new Room()
    r.add('A', { ...defaults, look: 22, mode: 'Mystery Duo', venue: 'Docks' })
    r.add('B')
    assert.throws(() => r.add('C'))
    r.act(1, { type: 'TOGGLE' }, 0)
    r.act(0, { type: 'BEGIN' }, 0)
    assert.notEqual(r.view(0, 1)?.clues[0].kind, r.view(1, 1)?.clues[0].kind)
    assert.equal(r.view(1, 1)?.looks[1], 22)
    const s = { ...r.game!, phase: 'BIDDING' as const, index: lot('Empty Air') }
    const first = bid(s, 1, 100)
    assert.equal(bid(first, 0, 200), first)
    assert.deepEqual(sold(s, 1).cash, [900, 900, 1000, 1000])
  }
})
test('buy on credit charges the full installment to final standings', () => {
  const s = sold({ ...start(), index: lot('Empty Air'), cash: [200, 1000, 1000, 1000] })
  const insured = buy(s, 0, { kind: 3, target: 0 })
  assert.equal(insured.cash[0], 100)
  assert.equal(insured.debt[0], 180)
  assert.equal(score(insured, 0), -80)
})
