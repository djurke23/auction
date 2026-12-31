import type { State } from './game'
import type { Clue } from './bidders'
import { items } from './items'
export const modes = [
  'Classic',
  'Storage Wars',
  'Russian Roulette',
  'Millionaire',
  'Team Battle',
  'Endless Auction',
  'Boss Auction',
  'Impostor',
  'Sudden Death',
  'Mystery Duo',
  'Night Shift',
  'Traitor',
] as const
export const venues = ['Vault', 'Casino', 'Bunker', 'Docks'] as const
export const tiers = ['Common', 'Rare', 'Epic', 'Legendary', 'Mythic']
export const hues = ['#c7b194', '#4bbcff', '#cd73ff', '#ffbc25', '#ff4987']
export type Mode = (typeof modes)[number]
export type Venue = (typeof venues)[number]
export type Settings = { mode: Mode; venue: Venue; look: number }
export const defaults: Settings = { mode: 'Classic', venue: 'Vault', look: 0 }
export const settings = (v?: Partial<Settings>): Settings => ({
  mode: v?.mode && modes.includes(v.mode) ? v.mode : 'Classic',
  venue: v?.venue && venues.includes(v.venue) ? v.venue : 'Vault',
  look: typeof v?.look === 'number' && Number.isInteger(v.look) && v.look >= 0 && v.look < 48 ? v.look : 0,
})
export const tricks = [
  { name: 'False tip', price: 75, description: 'Replace a rival’s clue with a misleading one.' },
  { name: 'Spyglass', price: 100, description: 'Read a rival’s private clue at inspection.' },
  { name: 'Forced pass', price: 250, description: 'Block one rival from bidding on the next lot.' },
  { name: 'Insurance', price: 120, description: 'Recover half a loss. Bombs still eliminate you.' },
]
export type Order = { kind: number; target: number }
export const faces = ['😂', '😱', '🤑', '🤡', '🔥', '💀']
export const sudden = (s: State) => s.mode === 'Sudden Death'
export const descriptions: Partial<Record<Mode, string>> = {
  'Storage Wars':
    'Bid on the entire locker. One clue points to the front item. Keep all three finds and their combined value.',
  'Russian Roulette': 'Six lots. Exactly one live bomb. Pass at the right moment to survive.',
  Millionaire: 'Start with $100,000. Every lot and raise is worth 100× as much.',
  'Team Battle': 'Two teams of two. Adjacent seats share a wallet and cannot outbid each other.',
  'Endless Auction':
    'Survive as many lots as possible. Rivals restock when broke. A human bankruptcy or bomb ends the run.',
  'Boss Auction': 'Three seats share $1,500 against the Baron and his $2,200 bankroll.',
  Impostor: 'One secret impostor per round can plant a false clue on a rival before bidding.',
}
export const rounds = (s: State) =>
  s.mode === 'Russian Roulette' ? 6 : s.mode === 'Endless Auction' || sudden(s) ? Infinity : 5
export const scale = (s: State) => (s.mode === 'Millionaire' ? 100 : 1)
export const raises = (s: State) => [50, 100, 250].map((n) => n * scale(s))
export const golden = (s: State) =>
  !['Storage Wars', 'Russian Roulette', 'Endless Auction', 'Sudden Death'].includes(s.mode) && s.round === 5
export const team = (s: State, i: number, j: number | null) =>
  j !== null &&
  (i === j || (!!s.teams && s.teams[i] === s.teams[j]) || (s.mode === 'Mystery Duo' && i < 2 && j < 2))
export const floor = (s: State, i: number) =>
  golden(s)
    ? Math.max(1, Math.ceil(s.cash[i] / 2))
    : s.event?.startsWith('High stakes')
      ? 200
      : 100 * scale(s)
export const minPrice = (s: State, i: number) => Math.max(s.leader === null ? 0 : s.price, floor(s, i))
export const balance = (s: State, i: number) => (sudden(s) ? Number.MAX_SAFE_INTEGER : s.cash[i])
export const loanAvailable = (s: State, i: number) =>
  s.phase === 'REVEAL' &&
  s.opened &&
  s.round === 3 &&
  !sudden(s) &&
  s.cash[i] <= 0 &&
  !items[s.index]?.explodes
export function borrow(s: State, i: number): State {
  if (!loanAvailable(s, i)) return s
  return {
    ...s,
    cash: s.cash.map((n, k) => (team(s, i, k) ? n + 500 : n)),
    debt: s.debt.map((n, k) => (team(s, i, k) ? 850 + n : n)),
  }
}
export function buy(s: State, i: number, order: Order): State {
  if (
    !s.opened ||
    s.phase !== 'REVEAL' ||
    sudden(s) ||
    s.round >= rounds(s) ||
    s.orders[i] ||
    s.cash.some((n) => n <= 0) ||
    (items[s.index].explodes && s.leader !== null)
  )
    return s
  const { kind, target } = order
  if (
    !Number.isInteger(kind) ||
    !tricks[kind] ||
    !Number.isInteger(target) ||
    target < 0 ||
    target > 3 ||
    (kind !== 3 && team(s, i, target))
  )
    return s
  const fee = tricks[kind].price * scale(s)
  const onCredit = s.cash[i] <= fee
  return {
    ...s,
    debt: s.debt.map((n, k) => (team(s, i, k) && onCredit ? n + Math.ceil(fee * 1.5) : n)),
    cash: s.cash.map((n, k) => (team(s, i, k) && !onCredit ? n - fee : n)),
    orders: s.orders.map((v, k) => (i === k ? { kind, target } : v)),
  }
}
export function newLot(s: State, prev?: State) {
  if (s.mode === 'Night Shift' && !golden(s)) {
    const i = Math.floor(Math.random() * 3)
    s.event = ['Rush · 6 seconds', 'Gold fever · Mythic', 'High stakes · $200 floor'][i]
    if (i === 0) s.time = 6000
    if (i === 1) s.tier = 4
    if (i === 2) s.price = 200
  }
  if (s.mode === 'Team Battle') s.teams = [0, 0, 1, 1]
  if (s.mode === 'Boss Auction') s.teams = [0, 0, 0, 1]
  if (!prev) {
    if (s.mode === 'Boss Auction') s.cash = [1500, 1500, 1500, 2200]
    if (s.mode === 'Millionaire') s.cash = s.cash.map((x) => x * 100)
  }
  if (s.mode === 'Endless Auction' && prev)
    s.cash = s.cash.map((x, i) => (x <= 0 || (prev.leader === i && items[prev.index].explodes) ? 1000 : x))
  s.price = floor(s, 0)
  const d = s.mode === 'Mystery Duo' || !!s.teams
  if (d && s.clues[0].kind === s.clues[1].kind) [s.clues[1], s.clues[2]] = [s.clues[2], s.clues[1]]
  if (s.mode === 'Russian Roulette') {
    s.bombRound = prev?.bombRound ?? 1 + Math.floor(Math.random() * 6)
    if (s.round === s.bombRound) s.index = items.findIndex((it) => it.explodes)
    else if (items[s.index].explodes) s.index = items.findIndex((it) => !it.explodes)
    s.event = 'Six crates · One bomb'
  }
  if (s.mode === 'Storage Wars') {
    const stock = items.map((_, i) => i).filter((i) => !items[i].explodes)
    const pick = () => stock.splice(Math.floor(Math.random() * stock.length), 1)[0]
    if (items[s.index].explodes) s.index = pick()
    else stock.splice(stock.indexOf(s.index), 1)
    s.cargo = [s.index, pick(), pick()]
    s.event = 'Locker ' + String(s.round).padStart(2, '0') + ' · 3 finds'
  }
  if (golden(s)) {
    s.tier = 3
    s.price = 0
    const prize = items.findIndex((it) => it.name === (s.index % 2 ? 'Gold Bar' : 'Empty Air'))
    s.index = prize
  }
  s.previous[s.previous.length - 1] = s.index
  if (golden(s) || s.mode === 'Russian Roulette' || s.cargo) {
    const item = items[s.index]
    s.clues = s.clues.map((c): Clue =>
      c.kind === 'Audio'
        ? { kind: 'Audio', value: item.soundClue }
        : c.kind === 'Shadow'
          ? { kind: 'Shadow', value: item.shadowSilhouette }
          : { kind: 'Scent', value: item.smellOrVibeClue },
    )
  }
  s.passed = s.strikes.map((n) => n >= 2)
  prev?.orders.forEach((o, i) => {
    if (!o) return
    if (o.kind === 0) {
      const c = s.clues[o.target]
      s.clues[o.target] =
        c.kind === 'Audio'
          ? { kind: 'Audio', value: c.value === 'tick' ? 'chime' : 'tick' }
          : c.kind === 'Shadow'
            ? { kind: 'Shadow', value: items[s.index === 0 ? 1 : 0].shadowSilhouette }
            : { kind: 'Scent', value: c.value === 'Burnt wiring' ? 'Expensive perfume' : 'Burnt wiring' }
      s.faked[o.target] = true
    }
    if (o.kind === 2) s.passed[o.target] = true
    if (o.kind === 3) s.insured[i] = true
  })
  prev?.orders.forEach((o, i) => {
    if (o?.kind === 1) s.spies[i] = { seat: o.target, clue: s.clues[o.target] }
  })
  return s
}
export function score(s: State, i: number) {
  if (sudden(s)) return s.elimination[i] || Number.MAX_SAFE_INTEGER
  if (s.leader !== null && items[s.index]?.explodes && team(s, i, s.leader)) return -Infinity
  return s.cash[i] - s.debt[i]
}
export function standings(s: State) {
  return [0, 1, 2, 3]
    .filter((i) => ![0, 1, 2, 3].some((j) => j < i && team(s, i, j)))
    .sort((a, b) => score(s, b) - score(s, a))
}
