import {
  startSix,
  sixView,
  actSix,
  settleSix,
  pickDefault,
  closeSix,
  chaos,
  verdict,
  type Season,
} from './season'
import { newParty, partyMove, projectParty, settle } from './party'
import {
  modes,
  venues,
  capacity,
  raises,
  minPrice,
  team,
  defaults,
  settings,
  faces,
  borrow,
  buy,
  type Settings,
} from '../src/rules'
import { bid, deal, initial, reducer, result, tick, tools, type State, type Tool } from '../src/game'
import { names, localBidder } from '../src/bidders'
import { items } from '../src/items'
import { phrases, type Member, type Request } from '../src/protocol'

const allSeats = [0, 1, 2, 3, 4, 5, 6, 7]
const botNames = ['Ace', ...names.slice(1), 'Hex', 'Pip', 'Sol', 'Kit']
// A bot taking over the host seat uses Vex's bidding strategy.
const roomBidder: typeof localBidder = {
  ...localBidder,
  decide: (table, c, r) =>
    localBidder.decide({ ...table, seat: table.seat ? 1 + ((table.seat - 1) % 3) : 1 }, c, r),
}
export class Room {
  config: Settings = defaults
  competitive = false
  private party?: ReturnType<typeof newParty>
  private six?: Season
  private afk: Record<number, number[]> = {}
  private active: Record<number, number> = {}
  changed = false
  private inspection = 0
  private get seats() {
    return allSeats.slice(
      0,
      this.game?.cash.length ??
        Math.max(this.config.mode === '1v1 Duel' ? 2 : 4, ...this.members.map((m) => m.seat + 1)),
    )
  }
  private signals: string[] = []
  private traitor = -1
  private jammed = ''
  private planted = false
  sabotage(seat: number) {
    if (!this.game || this.game.phase !== 'INSPECT') return
    this.game.passed[seat] = true
    this.jammed = this.labels[seat]
  }
  members: Member[] = []
  game: State | null = null
  private choices = new Map<number, Tool>()
  private lastLine = new Map<number, number>()
  private deadline = 0
  private lastTick = 0
  private labels = [...names]
  private botSeats: number[] = []
  // Persist only on the authoritative host. Never return this record to a bidder.
  save() {
    return {
      members: this.members,
      config: this.config,
      party: this.party,
      six: this.six,
      afk: this.afk,
      active: this.active,
      inspection: this.inspection,
      competitive: this.competitive,
      signals: this.signals,
      traitor: this.traitor,
      planted: this.planted,
      jammed: this.jammed,
      game: this.game,
      deadline: this.deadline,
      lastTick: this.lastTick,
      labels: this.labels,
      botSeats: this.botSeats,
      choices: [...this.choices],
      lastLine: [...this.lastLine],
    }
  }
  static load(data: ReturnType<Room['save']>): Room {
    return Object.assign(new Room(), {
      ...data,
      choices: new Map(data.choices),
      lastLine: new Map(data.lastLine),
    })
  }
  get host() {
    return this.members[0]?.seat
  }
  add(name: string, config?: Settings) {
    if (!this.members.length) this.config = settings(config)
    if (this.config.mode === 'Mystery Duo' && this.members.length >= 2)
      throw new Error('This Duo already has two partners.')
    if (this.config.mode === 'Boss Auction' && this.members.length >= 3)
      throw new Error('The Baron reserves seat four.')
    if (this.game) throw new Error('This auction is already in progress.')
    if (this.members.length >= capacity(this.config.mode)) throw new Error('Room full.')
    if (this.members.some((m) => m.name.toLowerCase() === name.toLowerCase()))
      throw new Error('That name is taken. Pick another.')
    const seat = allSeats.find((i) => !this.members.some((m) => m.seat === i))!
    delete this.active[seat]
    delete this.afk[seat]
    this.members.push({ seat, name, look: settings(config).look, ready: false })
    return seat
  }
  remove(seat: number, now: number) {
    this.signals = []
    for (const key of Object.keys(this.afk)) this.afk[+key] = this.afk[+key].filter((i) => i !== seat)
    this.members = this.members.filter((m) => m.seat !== seat)
    if (!this.game || !this.members.length) return
    if (this.game.phase !== 'GAME_OVER') {
      this.game.humans = this.members.map((m) => m.seat)
      if (this.party?.fuse === seat) this.party.fuse = this.host
      this.labels[seat] = botNames[seat]
      this.botSeats.push(seat)
      this.game.order.push(seat)
      this.game.chat = [
        ...this.game.chat.filter((m) => m.seat !== seat).slice(-2),
        { seat, text: 'Taking over for the rest of the game.' },
      ]
    }
    this.checkReady(now)
  }
  private resetVotes() {
    for (const m of this.members) m.ready = false
  }
  private round(now: number) {
    const prev = this.game
    const seats = this.seats
    const lot = deal(prev?.previous, localBidder, this.config.house?.bombs)
    while (lot.clues.length < seats.length) lot.clues.push({ ...lot.clues[Math.floor(Math.random() * 4)] })
    if (seats.length === 2) {
      lot.clues = lot.clues.slice(0, 2)
      lot.order = []
      lot.chat = []
    }
    const s = initial(lot, prev ?? undefined, this.config)
    s.phase = 'INSPECT'
    s.humans = this.members.map((m) => m.seat)
    if (!prev) {
      this.signals = []
      s.looks = seats.map((i) => this.members.find((m) => m.seat === i)?.look ?? i)
      this.labels = seats.map((i) => this.members.find((m) => m.seat === i)?.name ?? botNames[i])
      this.botSeats = seats.filter((i) => !this.members.some((m) => m.seat === i))
    }
    this.party = newParty(s)
    this.six = this.competitive ? undefined : startSix(s, prev ? this.six : undefined)
    this.inspection = now
    s.order = [...s.order.filter((i) => this.botSeats.includes(i)), ...this.botSeats.filter((i) => i > 3)]
    s.chat = s.chat
      .filter((m) => s.order.includes(m.seat))
      .map((m) => ({
        ...m,
        text: localBidder.speak(m.seat ? 1 + ((m.seat - 1) % 3) : 1, s.clues[m.seat], Math.random()),
      }))
    if (this.botSeats.includes(0)) {
      s.order.push(0)
      s.chat.push({ seat: 0, text: localBidder.speak(1, s.clues[0], Math.random()) })
    }
    if (s.mode === 'Boss Auction') this.labels[3] = 'Baron'
    this.planted = false
    this.traitor = ['Traitor', 'Impostor'].includes(s.mode)
      ? this.members[Math.floor(Math.random() * this.members.length)].seat
      : -1
    this.jammed = ''
    this.game = s
    this.choices.clear()
    this.lastLine.clear()
    this.resetVotes()
    this.deadline = now + 25000
  }
  startSolo(now: number) {
    if (this.members.length === 1 && !this.game && this.config.mode !== 'Mystery Duo') this.round(now)
  }
  private checkReady(now: number) {
    const s = this.game
    if (!s || (now < this.deadline && !this.members.every((m) => m.ready))) return
    this.resetVotes()
    if (s.phase === 'INSPECT') {
      if (this.six) pickDefault(s, this.six)
      this.game = reducer(s, { type: 'START' })
      this.lastTick = now
    } else if (s.phase === 'REVEAL' && s.opened) {
      if (result(s).over) {
        if (this.six) verdict(s, this.six, this.labels)
        this.game = reducer(s, { type: 'NEXT_END' })
        this.deadline = Number.MAX_SAFE_INTEGER
      } else this.round(now)
    } else if (s.phase === 'GAME_OVER') {
      this.game = null
      if (this.config.house?.auto && this.members.length >= 2 && !this.competitive) this.round(now)
    }
  }
  pauseFor(gap: number) {
    if (this.game?.phase !== 'GAME_OVER') this.deadline += gap
    if (this.six) {
      const x = this.six
      if (x.closing) x.closing += gap
      if (x.until) x.until += gap
      for (const a of x.people) for (const k of ['freeze', 'flash', 'next'] as const) if (a[k]) a[k] += gap
    }
    this.lastTick += gap
  }
  advance(now: number) {
    const s = this.game
    if (!s) return false
    if (s.phase === 'BIDDING' || (s.phase === 'REVEAL' && !s.opened)) {
      if (this.six?.closing && now < this.six.closing) return false
      const shield =
        s.phase === 'REVEAL' &&
        s.leader !== null &&
        this.party?.players[s.recipient ?? s.leader]?.save &&
        items[s.index].explodes
      this.game = tick(
        shield ? { ...s, saved: true } : s,
        Math.max(0, now - this.lastTick),
        Math.random(),
        roomBidder,
      )
      this.lastTick = now
      if (this.six && s.phase === 'BIDDING') {
        if (this.game.leader !== null && (this.game.leader !== s.leader || s.price !== this.game.price))
          this.six.bids.push({ seat: this.game.leader, amount: this.game.price })
        if (chaos(this.game, this.six, now)) this.changed = true
        if (this.game.phase === 'REVEAL') {
          closeSix(this.game, this.six, now)
          this.changed = true
        }
      }
      if (this.game.opened) {
        this.deadline = now + 14000
        const r = result(this.game)
        if (this.six) settleSix(this.game, this.six, this.labels)
        if (this.party) settle(this.game, this.party, this.labels, this.choices, r.item.actualValue, r.net)
        if (this.game.mode === 'King of the Table' && this.botSeats.includes(this.game.leader ?? -1))
          this.game.edict = Math.floor(Math.random() * 4)
      }
      return true
    }
    if (s.phase === 'GAME_OVER') return false
    this.checkReady(now)
    return true
  }
  act(seat: number, a: Request, now: number) {
    const m = this.members.find((m) => m.seat === seat)
    if (!m) return false
    const s = this.game
    const seats = this.seats
    if (!s) {
      this.active[seat] = now
      delete this.afk[seat]
      m.votes = 0
      if (a.type === 'KICK' && !this.competitive && a.target !== seat) {
        const other = this.members.find((x) => x.seat === a.target)
        if (!other) return false
        if (this.active[a.target] === undefined) this.active[a.target] = now
        const votes = (this.afk[a.target] ??= [])
        if (!votes.includes(seat)) votes.push(seat)
        other.votes = votes.length
        if (now - this.active[a.target] >= 30000 && votes.length >= this.members.length / 2)
          this.remove(a.target, now)
        return true
      }
      if (a.type === 'HOST' && !this.competitive && seat === this.host) {
        const target = this.members.findIndex((x) => x.seat === a.target)
        if (target <= 0) return false
        this.members.unshift(...this.members.splice(target, 1))
        this.resetVotes()
        return true
      }
      if (
        a.type === 'VOTE' &&
        !this.competitive &&
        modes.includes(a.mode) &&
        venues.includes(a.venue) &&
        capacity(a.mode) > Math.max(...this.members.map((x) => x.seat))
      ) {
        m.vote = { mode: a.mode, venue: a.venue }
      } else if (a.type === 'TOGGLE' && seat !== this.host) m.ready = !m.ready
      else if (
        a.type === 'BEGIN' &&
        seat === this.host &&
        this.members.length >= 2 &&
        this.members.slice(1).every((m) => m.ready)
      ) {
        if (!this.competitive) {
          const ranked = <T extends string>(values: readonly T[], list: (T | undefined)[], fallback: T) => {
            const count = (v: T) => list.filter((x) => x === v).length
            return values.reduce((a, b) => (count(b) > count(a) ? b : a), fallback)
          }
          const valid = modes.filter((mode) => capacity(mode) > Math.max(...this.members.map((m) => m.seat)))
          this.config = {
            ...this.config,
            mode: ranked(
              valid,
              this.members.map((m) => m.vote?.mode),
              this.config.mode,
            ),
            venue: ranked(
              venues,
              this.members.map((m) => m.vote?.venue),
              this.config.venue,
            ),
          }
          this.members.forEach((m) => delete m.vote)
        }
        this.round(now)
      } else return false
      return true
    }
    if (
      a.type === 'VOICE' &&
      this.members.length >= 2 &&
      typeof a.signal === 'string' &&
      a.signal.length < 10000
    ) {
      const to = a.to ?? 1 - seat
      if (!Number.isInteger(to) || to === seat || !this.members.some((m) => m.seat === to)) return false
      this.signals[seat * 8 + to] = a.signal
      return true
    }
    if (!('round' in a) || a.round !== s.round) return false
    if (a.type === 'SIX')
      return !!this.six && !this.competitive && actSix(s, this.six, seat, a, this.labels, now)
    if (this.six?.closing || (this.six && this.six.people[seat].freeze > now)) return false
    if (this.six && s.mode === 'Russian Auction' && !this.six.picked && a.type !== 'SAY') return false
    if (a.type === 'PARTY' && this.party && !this.competitive) {
      return partyMove(
        s,
        this.party,
        seat,
        a.move,
        a.target,
        now,
        this.labels,
        !s.teams && s.mode !== 'Mystery Duo' && s.mode !== 'Sudden Death' && s.mode !== '1v1 Duel',
        this.six?.people,
      )
    }
    if (
      a.type === 'FAKE' &&
      s.mode === 'Impostor' &&
      s.phase === 'INSPECT' &&
      seat === this.traitor &&
      !this.planted
    ) {
      const target = [seat, ...seats.filter((i) => i !== seat)][a.target]
      if (!Number.isInteger(a.target) || target === undefined || target === seat) return false
      const fake =
        items.find(
          (it) => it.explodes !== items[s.index].explodes && it.soundClue !== items[s.index].soundClue,
        ) ?? items.find((it) => it.soundClue !== items[s.index].soundClue)!
      const kind = s.clues[target].kind
      s.clues[target] =
        kind === 'Audio'
          ? { kind, value: fake.soundClue }
          : kind === 'Shadow'
            ? { kind, value: fake.shadowSilhouette }
            : { kind, value: fake.smellOrVibeClue }
      this.planted = s.faked[target] = true
      return true
    }
    if (a.type === 'LOAN' && !m.ready) {
      this.game = borrow(s, seat)
      return s !== this.game
    }
    if (a.type === 'BUY' && !m.ready) {
      const target = [seat, ...seats.filter((i) => i !== seat)][a.target]
      this.game = buy(s, seat, { kind: a.kind, target })
      return s !== this.game
    }
    if (
      a.type === 'REACT' &&
      Number.isInteger(a.face) &&
      faces[a.face] &&
      now - (this.lastLine.get(seat) ?? -Infinity) > 600
    ) {
      this.lastLine.set(seat, now)
      s.reaction = { seat, face: a.face, id: (s.reaction?.id ?? 0) + 1 }
      return true
    }
    if (
      (a.type === 'START' && s.phase === 'INSPECT') ||
      ((a.type === 'NEXT' || a.type === 'NEXT_END') && s.phase === 'REVEAL' && s.opened) ||
      (a.type === 'RESTART' && s.phase === 'GAME_OVER')
    ) {
      if (m.ready) return false
      m.ready = true
      this.checkReady(now)
      return true
    }
    if (s.phase !== 'INSPECT' && s.phase !== 'BIDDING') return false
    if (
      a.type === 'SAY' &&
      Number.isInteger(a.phrase) &&
      phrases[a.phrase] &&
      now - (this.lastLine.get(seat) ?? -Infinity) > 1100
    ) {
      this.lastLine.set(seat, now)
      s.chat = [...s.chat.slice(-2), { seat, text: phrases[a.phrase] }]
      return true
    }
    if (s.passed[seat]) return false
    if (a.type === 'USE' && s.event !== 'No tools' && tools.includes(a.tool) && !this.choices.has(seat)) {
      this.choices.set(seat, a.tool)
      return true
    }
    if (s.phase !== 'BIDDING' || team(s, seat, s.leader)) return false
    if (a.type === 'PASS') {
      s.passed[seat] = true
      return true
    }
    if (
      a.type === 'BID' &&
      (a.amount === s.cash[seat] ||
        (s.leader === null && a.amount === minPrice(s, seat)) ||
        [...raises(s), ...(s.mode === 'Sudden Death' ? [500] : [])].includes(a.amount - minPrice(s, seat)))
    ) {
      this.game = bid(s, seat, a.amount)
      if (this.game !== s && this.party) {
        if (this.six) this.six.bids.push({ seat, amount: a.amount })
        const m = this.party.players[seat]
        m.bids++
        m.max = Math.max(m.max, a.amount)
      }
      return this.game !== s
    }
    return false
  }
  // The UI keeps its local player at position zero. Only project public
  // fields and this connection's private inspection into that coordinate system.
  view(me: number, now: number): State | null {
    const s = this.game
    if (!s) return null
    const ids = [me, ...this.seats.filter((i) => i !== me)]
    const tool = this.choices.get(me) ?? null
    const item = items[s.index]
    return {
      phase: s.phase,
      ended: s.ended,
      lucky: s.lucky,
      recipient: s.recipient === undefined ? undefined : ids.indexOf(s.recipient),
      house: s.house,
      limit: s.limit,
      pot: s.pot,
      replica: s.opened ? s.replica : undefined,
      saved: s.opened ? s.saved : undefined,
      edict: s.edict,
      awards: s.phase === 'GAME_OVER' && s.awards ? ids.map((i) => s.awards![i]) : undefined,
      event: s.event,
      mode: s.mode,
      humans: s.humans?.map((i) => ids.indexOf(i)),
      teams: s.teams && ids.map((i) => s.teams![i]),
      cargo: s.opened ? s.cargo : undefined,
      venue: s.venue,
      match: s.match,
      tier: s.tier,
      strikes: ids.map((i) => s.strikes[i]),
      elimination: ids.map((i) => s.elimination[i]),
      looks: ids.map((i) => s.looks[i]),
      debt: ids.map((i) => s.debt[i]),
      insured: ids.map((i) => (i === me || s.opened ? s.insured[i] : false)),
      orders: ids.map((i) => (i === me ? s.orders[me] : null)),
      faked: ids.map((i) => s.opened && s.faked[i]),
      spies: ids.map((i) =>
        i === me && s.spies[i] ? { seat: ids.indexOf(s.spies[i]!.seat), clue: s.spies[i]!.clue } : null,
      ),
      reaction: s.reaction ? { ...s.reaction, seat: ids.indexOf(s.reaction.seat) } : undefined,
      round: s.round,
      price: s.price,
      time: s.time,
      opened: s.opened,
      tool,
      elapsed: 0,
      turn: 0,
      nextBot: 0,
      sinceRaise: 0,
      previous: [],
      order: [],
      paused: false,
      cash: ids.map((i) => s.cash[i]),
      passed: ids.map((i) => s.passed[i]),
      leader: s.leader === null ? null : ids.indexOf(s.leader),
      chat: s.chat.map((m) => ({ ...m, seat: ids.indexOf(m.seat) })),
      index: s.opened ? s.index : -1,
      clues:
        this.six && s.mode === 'Russian Auction' && !this.six.picked
          ? [{ kind: 'Scent', value: 'Pick a crate' }]
          : (s.opened ? ids : [me]).map((i) => s.clues[i]),
      online: {
        six: this.six && !this.competitive ? sixView(s, this.six, ids, this.labels, now) : undefined,
        gear: ids.map((i) => this.members.find((m) => m.seat === i)?.gear ?? []),
        party:
          this.party && !this.competitive
            ? projectParty(
                s,
                this.party,
                ids,
                now,
                !s.teams && s.mode !== 'Mystery Duo' && s.mode !== 'Sudden Death' && s.mode !== '1v1 Duel',
              )
            : undefined,
        garage:
          s.mode === 'Storage Wars 2.0' && s.phase === 'INSPECT' && now - this.inspection < 5000
            ? s.cargo
            : undefined,
        previewMs:
          s.mode === 'Storage Wars 2.0' && s.phase === 'INSPECT'
            ? Math.max(0, 5000 - now + this.inspection)
            : 0,
        signal: this.signals[(1 - me) * 8 + me],
        signals: Object.fromEntries(
          this.members.filter((m) => m.seat !== me).map((m) => [m.seat, this.signals[m.seat * 8 + me] ?? '']),
        ),
        peers: this.members.map((m) => m.seat).filter((i) => i !== me),
        impostor: s.mode === 'Impostor' && this.traitor === me && !this.planted && s.phase === 'INSPECT',
        secret:
          s.mode === 'Impostor'
            ? s.opened
              ? 'Impostor · ' + this.labels[this.traitor]
              : this.traitor === me
                ? this.planted
                  ? 'False clue planted'
                  : 'You are the impostor'
                : 'Impostor at the table'
            : this.traitor >= 0
              ? s.opened
                ? 'Traitor · ' + this.labels[this.traitor]
                : this.traitor === me
                  ? 'Inside tip · ' + item.name
                  : 'Traitor at the table'
              : undefined,
        jammed: this.jammed,
        names: ids.map((i) => this.labels[i]),
        seats: ids,
        ready: ids.map((i) => !!this.members.find((m) => m.seat === i)?.ready),
        wait: s.phase === 'GAME_OVER' ? 0 : Math.max(0, Math.ceil((this.deadline - now) / 1000)),
        icon: tool === 'Flashlight' || tool === 'X-Ray Strip' ? item.icon : undefined,
        reading: tool === 'Stethoscope' ? { weight: item.weight, soundClue: item.soundClue } : undefined,
      },
    }
  }
}
