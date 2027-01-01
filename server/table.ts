import { dayOf, seasonOf } from '../src/rewards'
import { getCup, stage, valid } from './arena'
import { needsFriends, score, standings } from '../src/rules'
import { result } from '../src/game'
import type { LotLog } from '../src/ranking'
import { Room } from './room'
import type { Frame, Request as Move } from '../src/protocol'

import { reward } from '../src/ranking'
import type { DB, SQL } from './database'
export type { DB } from './database'

type Seat = {
  elo?: number
  owner?: string
  ticket?: string
  key: string
  seat: number
  seen: number
  seq: number
}
type Options = {
  logs?: LotLog[]
  queued?: number
  settled?: boolean
  searched?: number
  pool?: string
  target?: number
  watch?: 'watch' | 'stream'
  votes?: Record<string, number>
  winner?: string
}
type Table = Options & { solo?: boolean; players: Seat[]; room: ReturnType<Room['save']> }
type Row = { active?: string; revision: number; state: string }
type Packet = { key: string; code: string; seq: number; action?: Move | { type: 'LEAVE' } }
const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
const grace = 120000
const expiry = 130000
const soloExpiry = 86400000
function newCode() {
  return Array.from(crypto.getRandomValues(new Uint8Array(6)), (n) => alphabet[n % 32]).join('')
}
function frame(room: Room, code: string, me: number, now: number, opts: Options = {}): Frame {
  const game = room.view(me, now)
  if (game?.online && opts.pool && opts.pool !== 'rank') {
    game.online.cup = opts.pool.slice(0, 6)
    game.online.champion = opts.winner
  }
  return {
    lobby: {
      code,
      me,
      host: room.host,
      members: room.members,
      config: room.config,
      watch: opts.watch,
      pool: opts.pool,
      target: opts.target,
    },
    game,
  }
}
export async function table(db: DB, packet: Packet, owner = ''): Promise<Frame> {
  if (!packet || typeof packet !== 'object') return { error: 'Invalid request.' }
  const { action, key, seq } = packet
  if (
    typeof key !== 'string' ||
    !/^[a-f0-9]{32}$/.test(key) ||
    !Number.isSafeInteger(seq) ||
    seq < 0 ||
    (action !== undefined && (!action || typeof action !== 'object' || typeof action.type !== 'string'))
  )
    return { error: 'Invalid request.' }
  let creating = action?.type === 'CREATE'
  let joining = action?.type === 'JOIN'
  let name =
    (action?.type === 'CREATE' || action?.type === 'JOIN') && typeof action.name === 'string'
      ? action.name.trim()
      : ''
  const solo = action?.type === 'CREATE' && action.solo === true
  let bidder: { handle: string; look: number; elo: number; gear: string | null } | null = null
  if (action?.type === 'CREATE' || action?.type === 'JOIN') {
    if (owner)
      bidder = await db
        .prepare(
          "SELECT handle,elo,look+style*48 AS look,json_extract(vault,'$.gear') gear FROM bidders WHERE owner=?",
        )
        .bind(owner)
        .first()
    if ((solo || action.ranked) && (!bidder || name !== bidder.handle))
      return { error: 'Profile changed. Sign in again before playing.' }
    if (solo && needsFriends(action.config?.mode)) return { error: 'This mode needs a partner.' }
    if (
      !bidder &&
      /^[a-z0-9_]{3,12}$/i.test(name) &&
      (await db.prepare('SELECT 1 FROM bidders WHERE slug=?').bind(name.toLowerCase()).first())
    ) {
      return { error: 'That name belongs to a ranked bidder. Sign in or pick a guest name.' }
    }
    if (bidder) {
      name = bidder.handle
      action.config = {
        mode: action.config?.mode ?? 'Classic',
        venue: action.config?.venue ?? 'Vault',
        house: solo ? undefined : action.config?.house,
        look: bidder.look,
      }
    }
    if (!/^[\p{L}\d _-]{1,12}$/u.test(name)) return { error: 'Use 1–12 letters, numbers, spaces, _ or -.' }
    if (/^(you|vex|mira|gus|ace)$/i.test(name)) return { error: 'Reserved bidder name. Pick another.' }
  }
  const opts: Options = {}
  let assigned = ''
  if (action?.type === 'CREATE' && !solo) {
    if (action.pool) {
      if (!bidder) return { error: 'Sign in for ranked play.' }
      if (action.pool === 'rank') {
        opts.pool = 'rank'
        opts.queued = Date.now()
        opts.target = 2
      } else if (valid(action.pool)) {
        const entry = await getCup(db, action.pool)
        const current = entry && stage(entry.cup, name)
        if (!current) return { error: 'No open bracket for your profile.' }
        opts.pool = action.pool + ':' + current.group
        opts.target = current.size
      } else return { error: 'Invalid queue.' }
      action.config = { mode: 'Classic', venue: 'Vault', look: bidder.look }
    } else if (action.watch === 'watch' || action.watch === 'stream') {
      opts.watch = action.config?.mode === 'Classic' || !action.config?.mode ? action.watch : 'watch'
    }
  }
  const ticket = bidder ? crypto.randomUUID() : undefined
  const eligible =
    "expires>? AND json_extract(state,'$.pool')=? AND json_extract(state,'$.room.game') IS NULL AND (?<>'rank' OR abs(coalesce(json_extract(state,'$.players[0].elo'),1200)-?) <= 150+max(0,?-coalesce(json_extract(state,'$.queued'),0))/100)"
  const filter = (now: number) => [now, opts.pool!, opts.pool!, bidder?.elo ?? 1200, now]
  if (creating) {
    await db.prepare('DELETE FROM rooms WHERE expires <= ?').bind(Date.now()).run()
    const existing = await db
      .prepare(
        "SELECT code FROM rooms,json_each(rooms.state,'$.players') AS p WHERE json_extract(p.value,'$.key')=? AND json_extract(p.value,'$.seq')=? AND expires>? AND coalesce(json_extract(state,'$.room.game.phase'),'')<>'GAME_OVER' LIMIT 1",
      )
      .bind(key, seq, Date.now())
      .first<{ code: string }>()
    if (existing) return table(db, { key, code: existing.code, seq }, owner)
    if (opts.pool) {
      if (
        opts.pool !== 'rank' &&
        (await db
          .prepare(
            "SELECT 1 FROM rooms WHERE expires>? AND json_extract(state,'$.pool')=? AND json_extract(state,'$.room.game') IS NOT NULL",
          )
          .bind(Date.now(), opts.pool)
          .first())
      )
        return { error: 'Your bracket table is already in progress.' }
      const waiting = await db
        .prepare(
          'SELECT code FROM rooms WHERE ' +
            eligible +
            " ORDER BY abs(coalesce(json_extract(state,'$.players[0].elo'),1200)-?) LIMIT 1",
        )
        .bind(...filter(Date.now()), bidder?.elo ?? 1200)
        .first<{ code: string }>()
      if (waiting) {
        assigned = waiting.code
        creating = false
        joining = true
      }
    }
  }
  if (creating && action?.type === 'CREATE') {
    const room = new Room(),
      seat = room.add(name, action.config),
      now = Date.now()
    if (bidder) Object.assign(room.members[0], { look: bidder.look, gear: JSON.parse(bidder.gear ?? '[]') })
    room.competitive = !!opts.pool || solo
    if (solo) room.startSolo(now)
    const state = JSON.stringify({
      solo,
      ...opts,
      players: [{ elo: bidder?.elo, owner: bidder ? owner : undefined, ticket, key, seat, seen: now, seq }],
      room: room.save(),
    })
    for (let i = 0; i < 5; i++) {
      const code = newCode()
      const insert = opts.pool
        ? db
            .prepare(
              'INSERT OR IGNORE INTO rooms(code,revision,state,expires) SELECT ?,1,?,? WHERE NOT EXISTS(SELECT 1 FROM rooms WHERE ' +
                eligible +
                ')',
            )
            .bind(code, state, now + expiry, ...filter(now))
        : db
            .prepare('INSERT OR IGNORE INTO rooms(code, revision, state, expires) VALUES(?, 1, ?, ?)')
            .bind(code, state, now + (solo ? soloExpiry : expiry))
      const row = ticket
        ? (
            await db.batch([
              insert,
              db
                .prepare(
                  "UPDATE bidders SET active=? WHERE owner=? AND EXISTS(SELECT 1 FROM rooms WHERE code=? AND json_extract(state,'$.players[0].ticket')=?)",
                )
                .bind(ticket, owner, code, ticket),
            ])
          )[0]
        : await insert.run()
      if (row.meta.changes) return frame(room, code, seat, now, opts)
      if (opts.pool) return table(db, packet, owner)
    }
    return { error: 'Please create another room.' }
  }
  let code = assigned || (action?.type === 'JOIN' ? action.code : packet.code)
  const missing = { error: 'Room not found. Check the code and try again.' }
  if (typeof code !== 'string' || !/^[A-Z0-9]{6}$/.test(code)) return missing
  // Conditional writes serialize competing moves without relying on Worker affinity.
  for (let attempt = 0; attempt < 8; attempt++) {
    const row = await db
      .prepare(
        'SELECT revision,state,(SELECT active FROM bidders WHERE owner=?) AS active FROM rooms WHERE code=? AND expires>?',
      )
      .bind(owner, code, Date.now())
      .first<Row>()
    if (!row) {
      // A wider Elo match may have moved the waiting seat while a poll was in flight.
      if (!action && owner) {
        const moved = await db
          .prepare(
            "SELECT code FROM rooms,json_each(state,'$.players') p WHERE expires>? AND json_extract(state,'$.pool')='rank' AND json_extract(p.value,'$.key')=? AND json_extract(p.value,'$.owner')=? LIMIT 1",
          )
          .bind(Date.now(), key, owner)
          .first<{ code: string }>()
        if (moved) {
          code = moved.code
          continue
        }
      }
      return missing
    }
    const now = Date.now()
    const data: Table = JSON.parse(row.state)
    const room = Room.load(data.room)
    room.competitive = !!data.pool || !!data.solo
    const initial = room.game
    const players = data.players.filter((p) => now - p.seen < (data.solo ? soloExpiry : grace))
    if (!players.length) return missing
    let dirty = players.length !== data.players.length
    for (const p of data.players) if (!players.includes(p)) room.remove(p.seat, now)
    let me = players.find((p) => p.key === key)
    if (me?.owner && me.owner !== owner) return { error: 'Session expired. Sign in to continue.' }
    if (me?.ticket && row.active !== me.ticket) return { error: 'This account joined a different table.' }
    let claimed = false
    if (!me) {
      if (data.pool !== opts.pool) return missing
      if (data.solo) return missing
      if (bidder && players.some((p) => p.owner === owner))
        return { error: 'You already have a seat at this table.' }
      if (!joining) return { error: 'Your seat has expired. Rejoin from the lobby.' }
      try {
        me = {
          elo: bidder?.elo,
          owner: bidder ? owner : undefined,
          ticket,
          key,
          seat: room.add(
            name,
            action?.type === 'JOIN' || action?.type === 'CREATE' ? action.config : undefined,
          ),
          seen: now,
          seq,
        }
        if (bidder)
          Object.assign(
            room.members.find((m) => m.seat === me!.seat)!,
            { look: bidder.look, gear: JSON.parse(bidder.gear ?? '[]') },
          )
        claimed = !!ticket
        players.push(me)
        if (data.target === players.length) {
          for (const m of room.members) m.ready = true
          room.act(room.host, { type: 'BEGIN' }, now)
        }
        dirty = true
      } catch (e) {
        return { error: (e as Error).message }
      }
    }
    if (
      data.pool === 'rank' &&
      !room.game &&
      !action &&
      data.queued &&
      now - (data.searched ?? data.queued) > 5000
    ) {
      data.searched = now
      dirty = true
      const other = await db
        .prepare(
          'SELECT code,revision,state FROM rooms WHERE ' +
            eligible +
            " AND code<>? AND json_extract(state,'$.queued')<? ORDER BY abs(json_extract(state,'$.players[0].elo')-?) LIMIT 1",
        )
        .bind(now, 'rank', 'rank', me.elo ?? 1200, now, code, data.queued, me.elo ?? 1200)
        .first<Row & { code: string }>()
      if (other) {
        const target: Table = JSON.parse(other.state)
        const host = Room.load(target.room)
        const member = room.members[0]
        if (target.players[0].owner !== me.owner && now - target.players[0].seen < grace) {
          const seat = host.add(member.name)
          host.members[1].look = member.look
          host.members[1].gear = member.gear
          for (const m of host.members) m.ready = true
          host.act(host.host, { type: 'BEGIN' }, now)
          target.players.push({ ...me, seen: now, seat })
          target.room = host.save()
          const [paired] = await db.batch([
            db
              .prepare(
                'UPDATE rooms SET state=?,revision=revision+1,expires=? WHERE code=? AND revision=? AND EXISTS(SELECT 1 FROM rooms WHERE code=? AND revision=?)',
              )
              .bind(JSON.stringify(target), now + expiry, other.code, other.revision, code, row.revision),
            db
              .prepare(
                "DELETE FROM rooms WHERE code=? AND revision=? AND EXISTS(SELECT 1 FROM rooms WHERE code=? AND json_extract(state,'$.players[1].key')=?)",
              )
              .bind(code, row.revision, other.code, key),
          ])
          if (paired.meta.changes) return frame(host, other.code, seat, now, target)
          continue
        }
      }
    }
    if (data.solo && now - me.seen > 3500) {
      room.pauseFor(now - me.seen)
      dirty = true
    }
    if (now - me.seen > (data.solo ? 1500 : 8000)) dirty = true
    me.seen = now
    const before = room.game
    room.advance(now)
    if (room.changed) dirty = true
    const g = room.game
    // Clock-only polls can be projected from the most recent saved move.
    if (
      g?.phase !== before?.phase ||
      g?.turn !== before?.turn ||
      g?.opened !== before?.opened ||
      (before && g && before.time > 2600 && g.time <= 2600)
    )
      dirty = true
    if (action && seq > me.seq) {
      dirty = true
      me.seq = seq
      if (action.type === 'LEAVE') {
        room.remove(me.seat, now)
        players.splice(players.indexOf(me), 1)
      } else if (
        !data.pool ||
        !['RESTART', 'TOGGLE', 'BEGIN', 'VOTE', 'PARTY', 'BUY', 'SIX', 'HOST', 'KICK'].includes(action.type)
      )
        room.act(me.seat, action, now)
    }
    for (let k = players.length - 1; k >= 0; k--)
      if (!room.members.some((m) => m.seat === players[k].seat)) players.splice(k, 1)
    if (data.solo && !room.game && players.length) room.startSolo(now)
    const current = room.game
    const finished = current?.phase === 'GAME_OVER' && initial?.phase !== 'GAME_OVER'
    const options: Options = {
      searched: data.searched,
      queued: data.queued,
      settled: data.settled,
      logs: current && initial?.match === current.match ? data.logs : [],
      pool: data.pool,
      target: data.target,
      watch: data.watch,
      votes: data.votes,
      winner: data.winner,
    }
    if (current && current.round !== initial?.round && current.phase === 'INSPECT') {
      const counts = current.cash.map(
        (_, i) => Object.values(data.votes ?? {}).filter((v) => v === i + 1).length,
      )
      const high = Math.max(...counts)
      if (initial && high > 0 && counts.indexOf(high) === counts.lastIndexOf(high))
        room.sabotage(counts.indexOf(high))
      options.votes = {}
    }
    if (finished && current && data.pool && data.pool !== 'rank') {
      const first = standings(current).find((i) => players.some((p) => p.seat === i))
      options.winner = room.members.find((m) => m.seat === first)?.name
    }
    if (dirty) {
      const deltas = new Map<number, number>()
      if (
        data.pool === 'rank' &&
        !data.settled &&
        initial &&
        data.players.length === 2 &&
        (finished || players.length === 1)
      ) {
        const [a, b] = data.players
        const outcome =
          players.length === 1
            ? Number(players[0] === a)
            : score(current!, a.seat) === score(current!, b.seat)
              ? 0.5
              : Number(score(current!, a.seat) > score(current!, b.seat))
        const expected = 1 / (1 + 10 ** (((b.elo ?? 1200) - (a.elo ?? 1200)) / 400))
        const delta = Math.round(32 * (outcome - expected))
        deltas.set(a.seat, delta)
        deltas.set(b.seat, -delta)
        options.settled = true
      }
      if (g?.opened && !initial?.opened && g.phase === 'REVEAL') {
        const reveal = result(g)
        options.logs = [
          ...(options.logs ?? []).slice(-49),
          {
            round: g.round,
            items: g.cargo ?? [g.index],
            seat: g.leader,
            price: g.leader === null ? 0 : g.price,
            value: reveal.item.actualValue,
            net: reveal.net,
            badge: reveal.badge,
          },
        ]
      }
      const query = players.length
        ? db
            .prepare('UPDATE rooms SET state=?,revision=revision+1,expires=? WHERE code=? AND revision=?')
            .bind(
              JSON.stringify({ ...options, solo: data.solo, players, room: room.save() }),
              now + (data.solo ? soloExpiry : expiry),
              code,
              row.revision,
            )
        : db.prepare('DELETE FROM rooms WHERE code=? AND revision=?').bind(code, row.revision)
      // The score writes and the move commit atomically. A competing poll
      // that lost the room revision cannot credit the same transition twice.
      const awards: SQL[] = []
      for (const player of data.players) {
        if (!player.owner || !player.ticket) continue
        const delta = deltas.get(player.seat)
        if (delta !== undefined)
          awards.push(
            db
              .prepare(
                'UPDATE bidders SET elo=elo+? WHERE owner=? AND EXISTS(SELECT 1 FROM rooms WHERE code=? AND revision=?)',
              )
              .bind(delta, player.owner, code, row.revision),
          )
        if (current && (finished || delta !== undefined)) {
          const entry = {
            mode: current.mode,
            marks: current.awards?.[player.seat],
            stolen: current.stolen?.[player.seat],
            win: reward(current, player.seat).wins,
            venue: current.venue,
            names: data.room.labels,
            seat: player.seat,
            cash: current.cash.map((n, i) => n - current.debt[i]),
            logs: options.logs ?? [],
            delta,
            forfeit: !finished,
          }
          awards.push(
            db
              .prepare(
                'INSERT OR IGNORE INTO history(owner,match,ended,data) SELECT ?,?,?,? WHERE EXISTS(SELECT 1 FROM rooms WHERE code=? AND revision=?)',
              )
              .bind(player.owner, current.match, now, JSON.stringify(entry), code, row.revision),
          )
        }
      }
      if (claimed && ticket)
        awards.push(
          db
            .prepare(
              'UPDATE bidders SET active=? WHERE owner=? AND EXISTS(SELECT 1 FROM rooms WHERE code=? AND revision=?)',
            )
            .bind(ticket, owner, code, row.revision),
        )
      if (finished && options.winner && data.pool) {
        const [cup, group] = data.pool.split(':')
        const path = '$.winners.' + group
        const guard = ' AND EXISTS(SELECT 1 FROM rooms WHERE code=? AND revision=?)'
        if (group === 'final')
          awards.push(
            db
              .prepare(
                'UPDATE bidders SET cups=cups+1 WHERE handle=? AND EXISTS(SELECT 1 FROM arena WHERE id=? AND json_extract(data,?) IS NULL)' +
                  guard,
              )
              .bind(options.winner, cup, path, code, row.revision),
          )
        awards.push(
          db
            .prepare(
              'UPDATE arena SET data=json_set(data,?,?),rev=rev+1 WHERE id=? AND json_extract(data,?) IS NULL' +
                guard,
            )
            .bind(path, options.winner, cup, path, code, row.revision),
        )
      }
      const events = []
      if (g?.opened && !initial?.opened && g.phase === 'REVEAL') events.push(g)
      if (finished && current) events.push(current)
      for (const event of events) {
        for (const player of players) {
          if (!player.owner || !player.ticket) continue
          const r = reward(event, player.seat)
          const day = dayOf(now),
            season = seasonOf(now)
          const paths = (event.cargo ?? [event.index]).map((i) => '$."' + i + '"')
          const addLoot = paths.map(() => '?,coalesce(json_extract(loot,?),0)+1').join(',')
          awards.push(
            db
              .prepare(
                `UPDATE bidders SET xp=xp+?,games=games+?,wins=wins+?,won=won+?,best=max(best,?),gain=?,
            coins=coins+?,points=CASE WHEN season=? THEN points ELSE 0 END+?,season=?,
            lots=CASE WHEN day=? THEN lots ELSE 0 END+?,buys=CASE WHEN day=? THEN buys ELSE 0 END+?,
            finishes=CASE WHEN day=? THEN finishes ELSE 0 END+?,day=?,
            loot=CASE WHEN ?=1 THEN json_set(loot,${addLoot}) ELSE loot END
            WHERE owner=? AND active=? AND EXISTS(SELECT 1 FROM rooms WHERE code=? AND revision=?)`,
              )
              .bind(
                r.gain,
                r.games,
                r.wins,
                r.won,
                r.best,
                r.gain,
                r.games ? (r.wins ? 50 : 15) : r.best ? 15 : 5,
                season,
                r.gain,
                season,
                day,
                1 - r.games,
                day,
                r.won,
                day,
                r.games,
                day,
                event.recipient === undefined ? r.won : Number(!r.games && event.recipient === player.seat),
                ...paths.flatMap((path) => [path, path]),
                player.owner,
                player.ticket,
                code,
                row.revision,
              ),
          )
        }
      }
      const saved = awards.length ? (await db.batch([...awards, query]))[awards.length] : await query.run()
      if (!saved.meta.changes) continue
    }
    if (action?.type === 'LEAVE') return { error: 'Left room.' }
    return frame(room, code, me.seat, now, options)
  }
  throw new Error('Room busy')
}
