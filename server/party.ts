import type { State } from '../src/game'
import { items } from '../src/items'
import { attacks, edicts, missions, noises, type PartyView } from '../src/party'
import { team } from '../src/rules'

function player(role: number) {
  return {
    role,
    bids: 0,
    max: 0,
    link: -1,
    steal: false,
    used: '',
    mirror: false,
    save: false,
    reverse: 0,
    dark: 0,
    claim: 0,
    called: -1,
    lastSound: 0,
  }
}
export function newParty(s: State) {
  const roles = missions.map((_, i) => i)
  const humans = s.humans ?? [0]
  return {
    players: s.cash.map(() => player(roles.splice(Math.floor(Math.random() * roles.length), 1)[0])),
    fuse: s.mode === 'Hot Potato' ? humans[Math.floor(Math.random() * humans.length)] : -1,
    unlock: 0,
    news: '',
    effects: [] as string[],
    sound: undefined as PartyView['sound'],
  }
}
type Party = ReturnType<typeof newParty>
export function partyMove(
  s: State,
  p: Party,
  seat: number,
  move: string,
  target: number,
  now: number,
  names: string[],
  dirty: boolean,
  defenses?: { guard: boolean; reverse: boolean }[],
) {
  const me = p.players[seat]
  if (!Number.isInteger(target)) return false
  if (
    move === 'edict' &&
    s.mode === 'King of the Table' &&
    seat === s.leader &&
    s.phase === 'REVEAL' &&
    s.opened &&
    edicts[target]
  ) {
    s.edict = target
    p.news = 'Next lot · ' + edicts[target]
    return true
  }
  if (!['INSPECT', 'BIDDING'].includes(s.phase) || s.strikes[seat] >= 2) return false
  if (move === 'sound' && noises[target] && (!me.lastSound || now - me.lastSound >= 2800)) {
    me.lastSound = now
    p.sound = { id: (p.sound?.id ?? 0) + 1, seat, index: target }
    return true
  }
  const ids = [seat, ...p.players.map((_, i) => i).filter((i) => i !== seat)]
  let to = ids[target]
  if (to === undefined) return false
  const rival = p.players[to]
  if (
    move === 'toss' &&
    s.phase === 'BIDDING' &&
    p.fuse === seat &&
    now >= p.unlock &&
    to !== seat &&
    s.humans?.includes(to)
  ) {
    p.fuse = to
    p.unlock = now + 1150
    p.news = names[seat] + ' → ' + names[to]
    return true
  }
  if (s.mode === 'Trust Issues') {
    if (
      move === 'pair' &&
      s.phase === 'INSPECT' &&
      seat !== to &&
      s.humans?.includes(to) &&
      p.players[me.link]?.link !== seat &&
      p.players[rival.link]?.link !== to
    ) {
      me.link = to
      return true
    }
    if (move === 'steal' && s.phase === 'BIDDING' && p.players[me.link]?.link === seat) {
      me.steal = !me.steal
      return true
    }
  }
  if (!dirty) return false
  if ((move === 'rich' || move === 'junk') && !me.claim) {
    me.claim = move === 'rich' ? 1 : -1
    s.chat = [
      ...s.chat.slice(-2),
      { seat, text: me.claim === 1 ? 'Worth $500 or more!' : 'Worth under $500!' },
    ]
    return true
  }
  if (me.used || !attacks.includes(move) || s.phase !== 'BIDDING') return false
  if (move === 'Mirror') me.mirror = true
  else if (move === 'Second chance') me.save = true
  else if (move === 'Fake bid') {
    s.chat = [...s.chat.slice(-2), { seat, text: 'BID · $' + (s.price + 250) }]
    p.news = names[seat] + ' · $' + (s.price + 250)
  } else {
    if (to === seat || team(s, seat, to) || s.strikes[to] >= 2) return false
    if (move === 'Call bluff') {
      if (!rival.claim) return false
      me.called = to
    } else {
      if (defenses?.[to]?.guard) return false
      if (defenses?.[to]?.reverse) {
        defenses[to].reverse = false
        to = seat
      } else if (rival.mirror) {
        rival.mirror = false
        to = seat
      }
      const victim = p.players[to]
      if (move === 'Reverse') victim.reverse = now + 4500
      if (move === 'Blackout') victim.dark = now + 3000
      if (move === 'Pickpocket') {
        const recipient = to === seat ? ids[target] : seat
        const amount = Math.max(0, Math.min(75, s.cash[to] - (s.leader === to ? s.price : 1)))
        if (s.stolen) s.stolen[recipient] += amount
        s.cash = s.cash.map((n, i) => n + (team(s, i, to) ? -amount : team(s, i, recipient) ? amount : 0))
      }
      p.news = move + ' → ' + names[to]
    }
  }
  me.used = move
  return true
}
export function projectParty(s: State, p: Party, ids: number[], now: number, dirty: boolean): PartyView {
  const seat = ids[0],
    me = p.players[seat]
  const pair = p.players[me.link]?.link === seat
  return {
    mission: s.mode === 'Secret Roles' ? me.role : undefined,
    fuse: p.fuse < 0 ? undefined : ids.indexOf(p.fuse),
    cooldown: Math.max(0, p.unlock - now),
    paired: pair ? ids.indexOf(me.link) : undefined,
    requests: ids.flatMap((i, k) => (p.players[i].link === seat ? [k] : [])),
    steal: me.steal,
    dirty,
    claims: ids.map((i) => p.players[i].claim),
    used: me.used,
    reversed: me.reverse > now,
    dark: me.dark > now,
    news: p.news,
    effects: s.opened ? p.effects : [],
    sound: p.sound ? { ...p.sound, seat: ids.indexOf(p.sound.seat) } : undefined,
  }
}
export function settle(
  s: State,
  p: Party,
  labels: string[],
  tools: Map<number, unknown>,
  value: number,
  net: number,
) {
  const notes = p.effects
  const adjust = (seat: number, amount: number, reason: string) => {
    s.cash = s.cash.map((n, i) => (team(s, i, seat) ? n + amount : n))
    notes.push(labels[seat] + ' · ' + reason + ' ' + (amount >= 0 ? '+' : '−') + '$' + Math.abs(amount))
  }
  if (p.fuse >= 0) adjust(p.fuse, -450, 'Fuse')
  p.players.forEach((m, i) => {
    if (s.mode === 'Secret Roles' && s.humans?.includes(i)) {
      const won = s.leader === i
      const done = [
        won && net > 0,
        s.passed[i],
        m.bids >= 2,
        won,
        s.passed[i] && tools.has(i),
        m.max >= 500,
        !won && m.bids > 0,
        won && s.price < 400,
      ][m.role]
      if (done) adjust(i, 200, missions[m.role].split(' · ')[0])
    }
    const partner = p.players[m.link]
    if (partner?.link === i) {
      const amount = m.steal ? (partner.steal ? -150 : 400) : partner.steal ? -150 : 200
      adjust(i, amount, m.steal ? 'Steal' : 'Share')
    }
    if (m.used === 'Fake bid') notes.push(labels[i] + ' · Fake bid')
    if (m.claim) {
      const lie = value >= 500 !== m.claim > 0
      notes.push(labels[i] + (lie ? ' · Bluff' : ' · Truth'))
      if (lie && !p.players.some((x) => x.called === i)) s.awards![i][5]++
      p.players.forEach((other, j) => {
        if (other.called === i) adjust(j, lie ? 150 : -100, 'Call bluff')
      })
    }
    if (m.used && attacks.slice(0, 4).includes(m.used)) s.awards![i][1]++
    if (m.used === 'Fake bid' && s.leader !== i && s.price > 100) s.awards![i][5]++
  })
  if (s.leader !== null && items[s.index].explodes && s.saved) notes.push(labels[s.leader] + ' · Survived')
}
