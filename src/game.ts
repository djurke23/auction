import {
  rounds,
  scale,
  sudden,
  golden,
  team,
  floor,
  minPrice,
  balance,
  borrow,
  buy,
  newLot,
  defaults,
  type House,
  type Order,
  type Mode,
  type Venue,
  type Settings,
} from './rules'
import { items, type Item } from './items'
import { localBidder, type Clue, type Message, type Bidder } from './bidders'

export type Tool = 'Flashlight' | 'X-Ray Strip' | 'Stethoscope'
export const tools: Tool[] = ['Flashlight', 'X-Ray Strip', 'Stethoscope']
export const money = (n: number) => (n < 0 ? '−' : '') + '$' + Math.abs(n).toLocaleString('en-US')
export const pad = (n: number) => String(n).padStart(2, '0')
export type Phase = 'MENU' | 'INSPECT' | 'BIDDING' | 'REVEAL' | 'GAME_OVER'
export type Deal = { index: number; clues: Clue[]; chat: Message[]; order: number[] }
export type Online = {
  garage?: number[]
  previewMs?: number
  six?: import('./season').SixView
  party?: import('./party').PartyView
  gear?: number[][]
  names: string[]
  seats: number[]
  ready: boolean[]
  wait: number
  icon?: string
  signal?: string
  peers?: number[]
  signals?: Record<number, string>
  impostor?: boolean
  secret?: string
  jammed?: string
  cup?: string
  champion?: string
  reading?: Pick<Item, 'soundClue' | 'weight'>
}
export type State = Deal & {
  house?: House
  limit?: number
  stolen?: number[]
  lucky?: boolean
  recipient?: number
  ended?: boolean
  pot?: number
  replica?: boolean
  saved?: boolean
  edict?: number
  preview?: number
  awards?: import('./party').RecordBook[]
  cargo?: number[]
  teams?: number[]
  humans?: number[]
  bombRound?: number
  online?: Online
  event?: string
  mode: Mode
  venue: Venue
  looks: number[]
  match: string
  tier: number
  strikes: number[]
  elimination: number[]
  debt: number[]
  insured: boolean[]
  faked: boolean[]
  orders: (Order | null)[]
  spies: ({ seat: number; clue: Clue } | null)[]
  reaction?: { seat: number; face: number; id: number }
  phase: Phase
  round: number
  previous: number[]
  cash: number[]
  leader: number | null
  passed: boolean[]
  tool: Tool | null
  time: number
  elapsed: number
  nextBot: number
  turn: number
  price: number
  opened: boolean
  sinceRaise: number
  paused: boolean
}
export type Action =
  | { type: 'CONFIG'; config: Settings }
  | { type: 'BUY'; kind: number; target: number }
  | { type: 'LOAN' }
  | { type: 'REACT'; face: number }
  | { type: 'READY' | 'START' | 'PASS' | 'NEXT_END' | 'PAUSE' | 'RESUME' }
  | { type: 'USE'; tool: Tool }
  | { type: 'BID'; amount: number }
  | { type: 'TICK'; ms: number; r: number }
  | { type: 'NEXT' | 'RESTART' | 'HOME'; deal: Deal }
function shuffle<T>(a: T[]) {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}
export function deal(used: number[] = [], bots: Bidder = localBidder, bombs = 8): Deal {
  const available = items.map((_, i) => i).filter((i) => !used.includes(i))
  const bomb = Math.random() < bombs / 100
  const pool = available.filter((i) => !!items[i].explodes === bomb)
  const index = shuffle(pool.length ? pool : available)[0] ?? Math.floor(Math.random() * items.length)
  const item = items[index]
  const choices: Clue[] = [
    { kind: 'Audio', value: item.soundClue },
    { kind: 'Scent', value: item.smellOrVibeClue },
    { kind: 'Shadow', value: item.shadowSilhouette },
  ]
  const clues = shuffle([...choices, choices[Math.floor(Math.random() * 3)]])
  const order = shuffle([1, 2, 3])
  return {
    index,
    clues,
    order,
    chat: order.map((seat) => ({ seat, text: bots.speak(seat, clues[seat], Math.random()) })),
  }
}
export function initial(d: Deal, prev?: State, config: Settings = defaults): State {
  const n = Math.random()
  const size = d.clues.length
  const list = <T>(v: T): T[] => Array(size).fill(v)
  const house = prev?.house ?? config.house
  const tier = n < 0.42 ? 0 : n < 0.7 ? 1 : n < 0.86 ? 2 : n < 0.96 ? 3 : 4
  const lot = newLot(
    {
      house,
      pot: prev?.mode === 'Jackpot' ? (prev.pot ?? 0) : 0,
      stolen: prev?.stolen ?? list(0),
      awards: prev?.awards ?? Array.from({ length: size }, () => [0, 0, 0, 0, 0, 0]),
      mode: prev?.mode ?? config.mode,
      venue: prev?.venue ?? config.venue,
      looks: prev?.looks ?? [config.look, 1, 2, 3],
      tier,
      match: prev?.match ?? Math.random().toString(36).slice(2),
      strikes: prev?.strikes ?? list(0),
      elimination: prev?.elimination ?? list(0),
      debt: prev?.debt ?? list(0),
      insured: list(false),
      faked: list(false),
      orders: list(null),
      spies: list(null),
      ...d,
      phase: prev ? 'INSPECT' : 'MENU',
      round: (prev?.round ?? 0) + 1,
      previous: [...(prev?.previous ?? []).slice(1 - items.length), d.index],
      cash: prev?.cash ?? list(house?.cash ?? 1000),
      leader: null,
      passed: list(false),
      price: 100,
      tool: null,
      time: (house?.seconds ?? 10) * 1000,
      elapsed: 0,
      turn: 0,
      nextBot: 1350,
      opened: false,
      sinceRaise: 0,
      paused: false,
    },
    prev,
  )
  if (lot.mode === 'Storage Wars 2.0') lot.preview = 5000
  if (lot.replica || lot.index !== d.index || golden(lot) || lot.faked.some(Boolean))
    lot.chat = lot.order.map((seat) => ({
      seat,
      text: localBidder.speak(1 + ((seat + 2) % 3), lot.clues[seat], Math.random()),
    }))
  return lot
}
export function result(s: State) {
  const base = items[s.index],
    sold = s.leader !== null
  const value = (i: number) =>
    Math.round(items[i].actualValue * (items[i].actualValue > 0 ? 1 + s.tier * 0.1 : 1) * scale(s))
  const jackpot = s.mode === 'Jackpot' && s.round === rounds(s) ? (s.pot ?? 0) : 0
  const normal = s.replica
    ? 20
    : golden(s)
      ? base.actualValue > 0
        ? s.price * 2
        : 0
      : (s.cargo ?? [s.index]).reduce((n, i) => n + value(i), 0) + jackpot
  const actualValue = s.lucky ? normal * 7 : normal
  const item = {
    ...base,
    actualValue,
    ...(s.replica
      ? { revealReaction: 'Counterfeit. The certificate is fake too.' }
      : jackpot
        ? { revealReaction: 'Includes ' + money(jackpot) + ' jackpot' }
        : {}),
    ...(s.cargo
      ? { name: 'Locker ' + pad(s.round), revealReaction: s.cargo.map((i) => items[i].name).join(' · ') }
      : {}),
  }
  const loss = sold ? (s.recipient === undefined ? actualValue : 0) - s.price : 0
  const covered =
    sold && s.insured.some((yes, i) => yes && team(s, i, s.leader)) && loss < 0 && !item.explodes
  const net = covered ? Math.ceil(loss / 2) : loss
  const boom = sold && item.explodes && !s.saved
  const badge = !sold
    ? 'UNSOLD'
    : boom
      ? 'BOOM'
      : net >= 500
        ? 'JACKPOT'
        : net > 0
          ? 'CLUTCH STEAL'
          : net === 0
            ? 'BREAK EVEN'
            : net <= -300
              ? 'SCAMMED'
              : 'BUST'
  return {
    item,
    net,
    boom,
    badge: s.saved ? 'SECOND CHANCE' : s.replica ? 'FAKE' : covered ? 'INSURED' : badge,
    over:
      s.ended || (s.mode === 'Debt Simulator' && s.cash.some((n, i) => n >= s.debt[i]))
        ? true
        : sudden(s)
          ? s.strikes.filter((v) => v < 2).length <= 1
          : s.mode === 'Endless Auction'
            ? (s.humans ?? [0]).some((i) => s.cash[i] <= 0 || (boom && s.leader === i))
            : s.round >= rounds(s) || boom || s.cash.some((n) => n <= 0),
  }
}
export function bid(s: State, seat: number, amount: number): State {
  if (
    s.phase !== 'BIDDING' ||
    s.passed[seat] ||
    team(s, seat, s.leader) ||
    amount > balance(s, seat) ||
    amount < minPrice(s, seat) ||
    !Number.isSafeInteger(amount)
  )
    return s
  if (s.leader !== null && amount - s.price < 50 && (amount === s.price || amount !== s.cash[seat])) return s
  return {
    ...s,
    price: amount,
    leader: seat,
    pot: s.mode === 'Jackpot' ? (s.pot ?? 0) + Math.floor(amount * 0.1) : s.pot,
    time: Math.min(s.limit ?? 10000, s.time + 1200),
    sinceRaise: 0,
  }
}
export function tick(s: State, ms: number, r: number, bots: Bidder): State {
  const elapsed = s.elapsed + ms
  if (s.phase === 'REVEAL' && !s.opened) {
    if (elapsed < 1500) return { ...s, elapsed }
    const { net, boom } = result(s)
    const awards = s.cash.map((n, i) => {
      const row = [...(s.awards?.[i] ?? [0, 0, 0, 0, 0, 0])]
      if (s.leader === i) {
        row[0] = Math.max(row[0], -net)
        row[2] = Math.max(row[2], net)
        if (boom) row[4]++
        if (n + net <= 0) row[7] = Math.max(1, 100 - s.round)
        if (!boom) row[8] = Math.max(row[8] ?? 0, 10000 - Math.abs(net))
        row[9] = Math.max(row[9] ?? 0, n + net)
      }
      if (s.passed[i] && s.strikes[i] < 2) row[3]++
      return row
    })
    const strikes = s.strikes.map((n, i) =>
      sudden(s) && i === s.leader ? (boom ? 2 : n + Number(net < 0)) : n,
    )
    return {
      ...s,
      elapsed,
      awards,
      opened: true,
      strikes,
      elimination: s.elimination.map((r, i) => r || (strikes[i] >= 2 ? s.round : 0)),
      cash: s.cash.map((n, i) =>
        s.recipient === i
          ? s.saved
            ? Math.max(1, n + result(s).item.actualValue)
            : n + result(s).item.actualValue
          : !sudden(s) && team(s, i, s.leader)
            ? s.saved
              ? Math.max(1, n + net)
              : n + net
            : n,
      ),
    }
  }
  if (s.phase === 'INSPECT' && s.preview) return { ...s, preview: Math.max(0, s.preview - ms) }
  if (s.phase !== 'BIDDING') return s
  let t = { ...s, time: Math.max(0, s.time - ms), elapsed, sinceRaise: s.sinceRaise + ms }
  if (t.time <= 0) {
    if (sudden(t) && t.leader === null) {
      const live = t.cash.map((_, i) => i).filter((i) => t.strikes[i] < 2)
      t.leader = live[(t.round - 1) % live.length]
      t.passed = t.passed.map((v, i) => i !== t.leader && v)
    }
    return { ...t, phase: 'REVEAL', elapsed: 0 }
  }
  if (t.order.length && elapsed >= t.nextBot && t.sinceRaise >= 850) {
    const seat = t.order[t.turn % t.order.length]
    t.turn++
    t.nextBot = elapsed + (!t.passed[seat] && !team(t, seat, t.leader) ? 1250 + r * 800 : 320)
    if (!t.passed[seat] && !team(t, seat, t.leader)) {
      const factor = scale(t) * (t.cargo ? 1.8 : t.mode === 'Boss Auction' && seat === 3 ? 1.5 : 1)
      const { raise, line } = bots.decide(
        {
          seat,
          cash: balance(t, seat) / factor,
          price: minPrice(t, seat) / factor,
          leader: t.leader,
          time: t.time,
        },
        t.clues[seat],
        r,
      )
      if (line) t.chat = [...t.chat.slice(-2), { seat, text: line }]
      if (raise) t = bid(t, seat, Math.round(raise * factor))
      else t.passed = t.passed.map((p, i) => i === seat || p)
    }
  }
  if (t.passed.every((p, i) => p || team(t, i, t.leader))) t.time = Math.min(t.time, 2600)
  return t
}
export function reducer(s: State, a: Action): State {
  if (a.type === 'CONFIG' && s.phase === 'MENU') return initial(deal(), undefined, a.config)
  if (a.type === 'HOME') return initial(a.deal)
  if (a.type === 'RESTART')
    return {
      ...initial(a.deal, undefined, { mode: s.mode, venue: s.venue, look: s.looks[0] }),
      phase: 'INSPECT',
    }
  if (a.type === 'RESUME') return { ...s, paused: false }
  if (a.type === 'BUY') return buy(s, 0, a)
  if (a.type === 'LOAN') return borrow(s, 0)
  if (a.type === 'REACT') return { ...s, reaction: { seat: 0, face: a.face, id: (s.reaction?.id ?? 0) + 1 } }
  if (s.paused) return s
  switch (a.type) {
    case 'PAUSE':
      return { ...s, paused: true }
    case 'CONFIG':
      return s
    case 'READY':
      return s.phase === 'MENU' ? { ...s, phase: 'INSPECT' } : s
    case 'USE':
      return s.event !== 'No tools' && !s.tool && !s.passed[0] && ['INSPECT', 'BIDDING'].includes(s.phase)
        ? { ...s, tool: a.tool }
        : s
    case 'START':
      return s.phase === 'INSPECT' ? { ...s, preview: 0, phase: 'BIDDING' } : s
    case 'BID':
      return bid(s, 0, a.amount)
    case 'PASS':
      return s.phase === 'BIDDING' && s.leader !== 0 ? { ...s, passed: [true, ...s.passed.slice(1)] } : s
    case 'TICK':
      return tick(s, a.ms, a.r, localBidder)
    case 'NEXT':
      return s.opened && !result(s).over ? initial(a.deal, s) : s
    case 'NEXT_END':
      return s.opened && result(s).over ? { ...s, phase: 'GAME_OVER' } : s
  }
}
