import { Room } from './room'
import type { Frame, Request as Move } from '../src/protocol'

import { reward } from '../src/ranking'
import type { DB, SQL } from './database'
export type { DB } from './database'

type Seat = { owner?: string; ticket?: string; key: string; seat: number; seen: number; seq: number }
type Table = { solo?: boolean; players: Seat[]; room: ReturnType<Room['save']> }
type Row = { active?: string; revision: number; state: string }
type Packet = { key: string; code: string; seq: number; action?: Move | { type: 'LEAVE' } }
const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
const expiry = 60000
function newCode() {
  return Array.from(crypto.getRandomValues(new Uint8Array(6)), (n) => alphabet[n % 32]).join('')
}
function frame(room: Room, code: string, me: number, now: number): Frame {
  return {
    lobby: { code, me, host: room.host, members: room.members, config: room.config },
    game: room.view(me, now),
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
  const creating = action?.type === 'CREATE'
  const joining = action?.type === 'JOIN'
  let name = (creating || joining) && typeof action.name === 'string' ? action.name.trim() : ''
  const solo = creating && action.solo === true
  let bidder: { handle: string; look: number } | null = null
  if (creating || joining) {
    if (owner) bidder = await db.prepare('SELECT handle,look FROM bidders WHERE owner=?').bind(owner).first()
    if ((solo || action.ranked) && (!bidder || name !== bidder.handle))
      return { error: 'Profile changed. Sign in again before playing.' }
    if (solo && action.config?.mode === 'Mystery Duo') return { error: 'Duo needs a partner.' }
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
        look: bidder.look,
      }
    }
    if (!/^[\p{L}\d _-]{1,12}$/u.test(name)) return { error: 'Use 1–12 letters, numbers, spaces, _ or -.' }
    if (/^(you|vex|mira|gus|ace)$/i.test(name)) return { error: 'Reserved bidder name. Pick another.' }
  }
  const ticket = bidder ? crypto.randomUUID() : undefined
  if (creating) {
    await db.prepare('DELETE FROM rooms WHERE expires <= ?').bind(Date.now()).run()
    const room = new Room(),
      seat = room.add(name, action.config),
      now = Date.now()
    if (solo) room.startSolo(now)
    const state = JSON.stringify({
      solo,
      players: [{ owner: bidder ? owner : undefined, ticket, key, seat, seen: now, seq }],
      room: room.save(),
    })
    for (let i = 0; i < 5; i++) {
      const code = newCode()
      const insert = db
        .prepare('INSERT OR IGNORE INTO rooms(code, revision, state, expires) VALUES(?, 1, ?, ?)')
        .bind(code, state, now + expiry)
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
      if (row.meta.changes) return frame(room, code, seat, now)
    }
    return { error: 'Please create another room.' }
  }
  const code = joining ? action.code : packet.code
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
    if (!row) return missing
    const now = Date.now()
    const data: Table = JSON.parse(row.state)
    const room = Room.load(data.room)
    const initial = room.game
    const players = data.players.filter((p) => now - p.seen < 45000)
    if (!players.length) return missing
    let dirty = players.length !== data.players.length
    for (const p of data.players) if (!players.includes(p)) room.remove(p.seat, now)
    let me = players.find((p) => p.key === key)
    if (me?.owner && me.owner !== owner) return { error: 'Session expired. Sign in to continue.' }
    if (me?.ticket && row.active !== me.ticket) return { error: 'This account joined a different table.' }
    let claimed = false
    if (!me) {
      if (data.solo) return missing
      if (bidder && players.some((p) => p.owner === owner))
        return { error: 'You already have a seat at this table.' }
      if (!joining) return { error: 'Your seat has expired. Rejoin from the lobby.' }
      try {
        me = {
          owner: bidder ? owner : undefined,
          ticket,
          key,
          seat: room.add(name, action.config),
          seen: now,
          seq,
        }
        claimed = !!ticket
        players.push(me)
        dirty = true
      } catch (e) {
        return { error: (e as Error).message }
      }
    }
    if (now - me.seen > 8000) dirty = true
    me.seen = now
    const before = room.game
    room.advance(now)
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
      } else room.act(me.seat, action, now)
    }
    if (data.solo && !room.game && players.length) room.startSolo(now)
    if (dirty) {
      const query = players.length
        ? db
            .prepare('UPDATE rooms SET state=?,revision=revision+1,expires=? WHERE code=? AND revision=?')
            .bind(
              JSON.stringify({ solo: data.solo, players, room: room.save() }),
              now + expiry,
              code,
              row.revision,
            )
        : db.prepare('DELETE FROM rooms WHERE code=? AND revision=?').bind(code, row.revision)
      // The score writes and the move commit atomically. A competing poll
      // that lost the room revision cannot credit the same transition twice.
      const awards: SQL[] = []
      if (claimed && ticket)
        awards.push(
          db
            .prepare(
              'UPDATE bidders SET active=? WHERE owner=? AND EXISTS(SELECT 1 FROM rooms WHERE code=? AND revision=?)',
            )
            .bind(ticket, owner, code, row.revision),
        )
      const current = room.game
      const finished = current?.phase === 'GAME_OVER' && initial?.phase !== 'GAME_OVER'
      const events = []
      if (g?.opened && !initial?.opened && g.phase === 'REVEAL') events.push(g)
      if (finished && current) events.push(current)
      for (const event of events) {
        for (const player of players) {
          if (!player.owner || !player.ticket) continue
          const r = reward(event, player.seat)
          awards.push(
            db
              .prepare(
                `UPDATE bidders SET xp=xp+?,games=games+?,wins=wins+?,won=won+?,best=max(best,?),gain=?
            WHERE owner=? AND active=? AND EXISTS(SELECT 1 FROM rooms WHERE code=? AND revision=?)`,
              )
              .bind(
                r.gain,
                r.games,
                r.wins,
                r.won,
                r.best,
                r.gain,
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
    return frame(room, code, me.seat, now)
  }
  throw new Error('Room busy')
}
