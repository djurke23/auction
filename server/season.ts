import { contracts, cards, events, type Offer6, type SixMove, type SixView } from '../src/season'
import { items } from '../src/items'
import { result, type State } from '../src/game'

import type { Clue } from '../src/bidders'
const choose = (n: number) => Math.floor(Math.random() * n)
function hand() {
  const deck = cards.map((_, i) => i)
  return Array.from({ length: 3 }, () => deck.splice(choose(deck.length), 1)[0])
}
type Bid6 = { seat: number; amount: number }
type Person = {
  hand: number[]
  offers: Offer6[]
  signed?: Offer6
  betray: boolean
  vote: number
  target: number
  hint?: Clue
  freeze: number
  guard: boolean
  scan: boolean
  flash: number
  reverse: boolean
  phoenix: boolean
  collected: number
  hidden: boolean
  next: number
  peek?: string
}
export type Season = {
  people: Person[]
  mole: number
  bank: number
  office: number
  boxes: number[]
  bomb: number
  picked: number
  log: string[]
  news: string
  last: number
  serial: number
  bids: Bid6[]
  closing: number
  sold: boolean
  nextEvent: number
  event?: number
  until: number
  finished: boolean
  enabled: boolean
}
export function startSix(s: State, prev?: Season): Season {
  const people = s.humans ?? [0]
  const office = people[(s.round - 1) % people.length]
  const enabled = !s.teams && !['Mystery Duo', 'Sudden Death', '1v1 Duel'].includes(s.mode)
  const seat = (i: number): Person => ({
    hand: prev?.people[i]?.hand ?? (enabled && s.house?.cards !== false ? hand() : []),
    offers: [],
    betray: false,
    vote: -1,
    target: people.find((k) => k !== i) ?? -1,
    freeze: 0,
    guard: false,
    scan: false,
    flash: 0,
    reverse: false,
    phoenix: false,
    collected: 0,
    hidden: false,
    next: 0,
  })
  const x: Season = {
    people: s.cash.map((_, i) => seat(i)),
    mole: prev?.mole ?? people[choose(people.length)],
    bank: prev?.bank ?? 0,
    office,
    boxes: prev?.boxes ?? [1, 2, 3, 4, 5, 6],
    bomb: prev?.bomb ?? choose(6) + 1,
    picked: 0,
    log: [],
    news: '',
    last: -1,
    serial: 0,
    bids: [],
    closing: 0,
    sold: false,
    nextEvent:
      s.mode === 'Absolute Chaos'
        ? 5000
        : enabled && Math.random() < (s.house?.frequency ?? 0) / 100
          ? 3000
          : 0,
    until: 0,
    finished: false,
    enabled,
  }
  if (s.mode === 'Dictator') s.passed[office] = true
  if (s.mode === 'Absolute Chaos') {
    s.time = Math.max(s.time, 16000)
    s.limit = s.time
  }
  return x
}
function pick(s: State, x: Season, n: number) {
  if (!x.boxes.includes(n) || x.picked) return false
  x.picked = n
  x.boxes = x.boxes.filter((i) => i !== n)
  const bomb = n === x.bomb
  if (bomb || items[s.index].explodes) s.index = items.findIndex((i) => !!i.explodes === bomb)
  s.previous[s.previous.length - 1] = s.index
  const it = items[s.index]
  s.clues = s.clues.map((c) =>
    c.kind === 'Audio'
      ? { kind: 'Audio', value: it.soundClue }
      : { kind: c.kind, value: c.kind === 'Shadow' ? it.shadowSilhouette : it.smellOrVibeClue },
  )
  x.news = 'Crate #' + n
  return true
}
export function pickDefault(s: State, x: Season) {
  if (s.mode === 'Russian Auction' && !x.picked) pick(s, x, x.boxes[0])
}
export function sixView(s: State, x: Season, ids: number[], names: string[], now: number): SixView {
  const i = ids[0],
    a = x.people[i]
  const local = (o: Offer6) => ({ ...o, from: ids.indexOf(o.from), to: ids.indexOf(o.to) })
  const deciding = s.mode === 'Russian Auction' && !x.picked
  return {
    hand: a.hand,
    frozen: a.freeze > now,
    guard: a.guard,
    safe: a.phoenix,
    flash: a.flash > now,
    scan: a.scan ? items[s.index].icon : undefined,
    news: x.news,
    log: x.log,
    hint: a.hint,
    offers: a.offers.map(local),
    signed: a.signed && local(a.signed),
    betray: a.betray,
    closing: Math.max(0, x.closing - now),
    role:
      s.mode === 'Dictator'
        ? i === x.office
          ? 'Silas · ' + items[s.index].name
          : 'Silas · ' + names[x.office]
        : s.mode === 'The Mole'
          ? s.phase === 'GAME_OVER'
            ? 'Mole · ' + names[x.mole]
            : x.mole === i
              ? 'You are the mole'
              : 'Find the mole'
          : deciding
            ? 'Pick · ' + names[x.office]
            : '',
    target: ids.indexOf(a.target),
    vote: ids.indexOf(a.vote),
    pot: s.mode === 'The Mole' && x.mole !== i ? 0 : x.bank,
    boxes: deciding ? x.boxes : [],
    picker: deciding && x.office === i,
    event: x.event,
    left: Math.max(0, x.until - now),
    collected: a.collected,
    next: x.nextEvent,
    peek: a.peek,
  }
}
function pay(s: State, from: number, to: number, n: number) {
  if (n <= 0 || s.cash[from] - n < (from === s.leader ? s.price : 1)) return false
  s.cash[from] -= n
  s.cash[to] += n
  return true
}
export function actSix(s: State, x: Season, i: number, m: SixMove, names: string[], now: number) {
  const a = x.people[i],
    humans = s.humans ?? [],
    ids = [i, ...s.cash.map((_, k) => k).filter((k) => k !== i)]
  const { op, n = -1, amount = 0, to = 0 } = m
  if (![n, to, amount].every(Number.isSafeInteger) || !x.enabled || s.phase === 'GAME_OVER') return false
  const j = ids[to],
    valid = humans.includes(j) && i !== j
  if (op === 'vote' && s.mode === 'The Mole' && s.opened && result(s).over && valid) {
    a.vote = j
    return true
  }
  if (!['INSPECT', 'BIDDING'].includes(s.phase) || a.freeze > now) return false
  if (s.mode === 'Russian Auction' && !x.picked) return op === 'pick' && i === x.office && pick(s, x, n)
  if (x.closing && op !== 'offer' && op !== 'accept' && op !== 'decline' && op !== 'keep') return false
  if (op === 'keep' && x.closing && i === s.leader) {
    x.closing = now
    return true
  }
  if (op === 'gift' && s.mode === 'Gift of Death' && valid) {
    a.target = j
    return true
  }
  if (op === 'run' && s.mode === 'Bank Heist') {
    a.betray = !a.betray
    return true
  }
  if (op === 'betray' && a.signed?.trust && a.signed.from === i && s.mode !== 'Bank Heist') {
    a.betray = !a.betray
    return true
  }
  if (op === 'hide' && x.event === 0 && now < x.until) {
    a.hidden = true
    a.peek = 'Cash hidden'
    return true
  }
  if (op === 'collect' && x.event === 2 && now < x.until && a.collected < 5 && now >= a.next) {
    a.next = now + 250
    a.collected++
    s.cash[i] += 25
    return true
  }
  if (
    op === 'offer' &&
    valid &&
    !a.signed &&
    contracts[n] &&
    now >= a.next &&
    amount >= 50 &&
    amount <= 5000 &&
    amount % 50 === 0
  ) {
    if (
      (s.mode === 'Deal or Steal' && !x.closing) ||
      (n === 4) !== !!x.closing ||
      (n === 4 && s.leader !== i) ||
      x.people[j].signed ||
      x.people[j].offers.length >= 7
    )
      return false
    const b = x.people[j]
    b.offers = [
      ...b.offers.filter((o) => o.from !== i),
      { id: ++x.serial, from: i, to: j, kind: n, amount, trust: m.trust === true && n !== 4 },
    ]
    a.peek = 'Offer sent'
    a.next = now + 650
    return true
  }
  if (op === 'decline' || op === 'accept') {
    const o = a.offers.find((o) => o.id === n)
    if (!o || !humans.includes(o.from)) return false
    a.offers = a.offers.filter((k) => k !== o)
    if (op === 'decline') return true
    const b = x.people[o.from]
    if (o.kind === 3 && i === s.leader) return false
    if (a.signed || b.signed || !!x.closing !== (o.kind === 4)) return false
    if (o.kind === 4) {
      if (s.leader !== o.from || s.cash[i] < o.amount || x.sold) return false
      s.cash[o.from] += o.amount - s.price
      s.leader = i
      s.price = o.amount
      x.sold = true
      x.closing = now
      x.log.push(names[o.from] + ' → ' + names[i] + ' · $' + o.amount)
    } else if (o.kind === 0) {
      if (s.leader === i || s.passed[i] || (!o.trust && !pay(s, o.from, i, o.amount))) return false
      s.passed[i] = true
    } else if (o.kind === 1) {
      if (!o.trust && !pay(s, o.from, i, o.amount)) return false
      b.hint = s.clues[i]
    } else if (o.kind === 3) {
      if (s.cash[o.from] < o.amount || s.leader === o.from) return false
      if (!o.trust) {
        s.cash[o.from] -= o.amount
        s.passed[o.from] = true
      }
    }
    a.signed = b.signed = o
    for (const seat of x.people)
      seat.offers = seat.offers.filter((k) => ![o.from, i].includes(k.from) && ![o.from, i].includes(k.to))
    return true
  }
  if (op !== 'card' || !a.hand.includes(n) || a.freeze > now || !cards[n]) return false
  let c = n === 8 ? x.last : n
  if (c < 0 || c === 8) return false
  let b = x.people[j]
  if ([1, 4, 5, 7].includes(c)) {
    if (!valid) return false
    if (b.guard) return false
    if (b.reverse) {
      b.reverse = false
      b = a
      if (c === 7) {
        a.hand.splice(a.hand.indexOf(n), 1)
        x.last = c
        return true
      }
    }
  }
  switch (c) {
    case 0:
      a.reverse = true
      break
    case 1:
      b.freeze = now + 3000
      break
    case 2: {
      if (s.phase !== 'BIDDING' || !x.bids.length || s.mode === '1v1 Duel') return false
      x.bids.pop()
      const bid = x.bids.filter((b) => !s.passed[b.seat] && s.cash[b.seat] >= b.amount).at(-1)
      s.leader = bid?.seat ?? null
      s.price = bid?.amount ?? 100
      break
    }
    case 3:
      a.guard = true
      break
    case 4:
      a.peek = names[j] + ' · $' + s.cash[j] + ' · ' + b.hand.map((id) => cards[id]).join(', ')
      break
    case 5:
      b.flash = now + 1300
      break
    case 6:
      a.scan = true
      break
    case 7:
      if (b === a || b.guard || !b.hand.length) return false
      a.hand.push(...b.hand.splice(choose(b.hand.length), 1))
      break
    case 9:
      a.phoenix = true
      break
  }
  a.hand.splice(a.hand.indexOf(n), 1)
  x.last = c
  x.news = names[i] + ' · ' + cards[n]
  return true
}
export function chaos(s: State, x: Season, now: number) {
  if (x.closing) return false
  if (x.event === 0 && x.until && (now >= x.until || s.phase === 'REVEAL')) {
    x.people.forEach((p, i) => {
      if (!p.hidden) s.cash[i] -= Math.max(0, Math.min(100, s.cash[i] - (s.leader === i ? s.price : 1)))
      p.hidden = false
    })
    x.until = 0
    x.log.push('Police Raid')
    return true
  }
  if (!x.nextEvent || s.elapsed < x.nextEvent || s.phase !== 'BIDDING') return false
  const e = choose(events.length)
  x.event = e
  x.news = events[e]
  x.nextEvent = s.mode === 'Absolute Chaos' ? x.nextEvent + 5000 : 0
  x.until = now + (e === 1 ? 4000 : 5000)
  x.people.forEach((a) => (a.collected = 0))
  if (e === 3 && !s.cargo) {
    const junk = items.flatMap((it, i) => (!it.explodes && i !== s.index && it.actualValue < 0 ? [i] : []))
    s.cargo = [s.index, junk[choose(junk.length)]]
  }
  if (e === 6) {
    const richest = s.cash.indexOf(Math.max(...s.cash))
    if (!x.people[richest].guard)
      s.cash[richest] -= Math.max(0, Math.min(200, s.cash[richest] - (s.leader === richest ? s.price : 1)))
  }
  if (e === 7) s.lucky = true
  if (e === 8) s.time = Math.min(2000, s.time)
  return true
}
export function closeSix(s: State, x: Season, now: number) {
  for (const [i, p] of x.people.entries()) {
    const contract = p.signed
    if (contract?.from === i && contract.kind === 3 && !contract.trust) s.cash[i] += contract.amount
  }
  if (
    s.mode === 'Deal or Steal' &&
    s.leader !== null &&
    !x.closing &&
    !x.sold &&
    s.humans?.includes(s.leader)
  ) {
    x.closing = now + 10000
    s.phase = 'BIDDING'
    s.time = 0
    x.people.forEach((a) => {
      a.offers = []
      a.signed = undefined
    })
    return
  }
  x.closing = 0
  if (x.event === 5 && x.bids.length && !x.sold) {
    const best = x.bids.filter((b) => s.cash[b.seat] >= b.amount).sort((a, b) => a.amount - b.amount)[0]
    if (best) {
      s.leader = best.seat
      s.price = best.amount
    }
  }
  const buyer = s.leader
  if (buyer === null) return
  const person = x.people[buyer],
    o = person.signed
  if (o?.kind === 3 && o.to === buyer && s.price <= o.amount) {
    if (!x.people[o.from].betray && s.cash[o.from] >= s.price) {
      s.leader = o.from
      x.log.push('Buy for me')
    } else x.log.push('Betrayal')
  }
  if (s.mode === 'Gift of Death' && person.target >= 0 && person.target !== s.leader) {
    s.recipient = person.target
  } else if (x.event === 4 && items[s.index].explodes) s.recipient = (s.leader! + 1) % s.cash.length
  if (x.people[s.recipient ?? s.leader!].phoenix && items[s.index].explodes) s.saved = true
}
export function settleSix(s: State, x: Season, names: string[]) {
  const { net, item } = result(s)
  const buyer = s.leader
  if (buyer !== null) {
    if (s.mode === 'Dictator') {
      const tip = Math.floor(s.price / 4)
      s.cash[x.office] += tip
      x.log.push(names[x.office] + ' +$' + tip)
    }
    if (s.mode === 'The Mole' && net < 0 && buyer !== x.mole) {
      x.bank += 200
    }
    if (s.mode === 'Bank Heist' && net > 0) x.bank += 300
    if (s.recipient !== undefined)
      x.log.push(names[buyer] + ' → ' + names[s.recipient] + ' · $' + item.actualValue)
  }
  x.people.forEach((a, i) => {
    const o = a.signed
    if (!o || o.from !== i) return
    if (a.betray && o.trust) {
      s.awards![i][6] = (s.awards![i][6] ?? 0) + 1
      x.log.push(names[i] + ' · Betrayal')
      return
    }
    const money =
      o.kind === 2 && buyer === i ? Math.max(0, Math.floor(net / 2)) : o.trust && o.kind < 2 ? o.amount : 0
    if (money) {
      const paid = Math.max(0, Math.min(s.cash[i], money))
      s.cash[i] -= paid
      s.cash[o.to] += paid
      x.log.push(names[o.to] + ' +$' + paid)
    }
  })
  if (s.mode === 'Bank Heist' && result(s).over) {
    const humans = s.humans ?? [],
      thieves = humans.filter((i) => x.people[i].betray)
    const crew = thieves.length === 1 ? thieves : humans.filter((i) => !thieves.includes(i))
    for (const i of crew) s.cash[i] += Math.floor(x.bank / crew.length)
    x.log.push('Vault $' + x.bank + ' · ' + crew.map((i) => names[i]).join(', '))
    x.finished = true
    s.ended = true
  }
}
export function verdict(s: State, x: Season, names: string[]) {
  if (s.mode !== 'The Mole' || x.finished) return
  const votes = x.people.filter((a) => a.vote === x.mole).length
  if (votes >= (s.humans ?? []).length / 2) {
    x.log.push('Caught · ' + names[x.mole])
  } else {
    s.cash[x.mole] += x.bank
    x.log.push(names[x.mole] + ' +$' + x.bank)
  }
  s.ended = true
  x.finished = true
}
