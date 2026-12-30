import { Room } from './room'
import type { Frame, Request as Move } from '../src/protocol'

type Seat = { key: string; seat: number; seen: number; seq: number }
type Table = { players: Seat[]; room: ReturnType<Room['save']> }
type Row = { revision: number; state: string }
type SQL = {
  bind(...values: (number | string)[]): SQL
  first(): Promise<Row | null>
  run(): Promise<{ meta: { changes: number } }>
}
export type DB = { prepare(sql: string): SQL }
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
export async function table(db: DB, packet: Packet): Promise<Frame> {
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
  const name = (creating || joining) && typeof action.name === 'string' ? action.name.trim() : ''
  if (creating || joining) {
    if (!/^[\p{L}\d _-]{1,12}$/u.test(name)) return { error: 'Use 1–12 letters, numbers, spaces, _ or -.' }
    if (/^(you|vex|mira|gus|ace)$/i.test(name)) return { error: 'Reserved bidder name. Pick another.' }
  }
  if (creating) {
    await db.prepare('DELETE FROM rooms WHERE expires <= ?').bind(Date.now()).run()
    const room = new Room(),
      seat = room.add(name, action.config),
      now = Date.now()
    const state = JSON.stringify({ players: [{ key, seat, seen: now, seq }], room: room.save() })
    for (let i = 0; i < 5; i++) {
      const code = newCode()
      const row = await db
        .prepare('INSERT OR IGNORE INTO rooms(code, revision, state, expires) VALUES(?, 1, ?, ?)')
        .bind(code, state, now + expiry)
        .run()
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
      .prepare('SELECT revision,state FROM rooms WHERE code=? AND expires>?')
      .bind(code, Date.now())
      .first()
    if (!row) return missing
    const now = Date.now()
    const data: Table = JSON.parse(row.state)
    const room = Room.load(data.room)
    const players = data.players.filter((p) => now - p.seen < 45000)
    if (!players.length) return missing
    let dirty = players.length !== data.players.length
    for (const p of data.players) if (!players.includes(p)) room.remove(p.seat, now)
    let me = players.find((p) => p.key === key)
    if (!me) {
      if (!joining) return { error: 'Your seat has expired. Rejoin from the lobby.' }
      try {
        me = { key, seat: room.add(name, action.config), seen: now, seq }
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
    if (dirty) {
      const query = players.length
        ? db
            .prepare('UPDATE rooms SET state=?,revision=revision+1,expires=? WHERE code=? AND revision=?')
            .bind(JSON.stringify({ players, room: room.save() }), now + expiry, code, row.revision)
        : db.prepare('DELETE FROM rooms WHERE code=? AND revision=?').bind(code, row.revision)
      const saved = await query.run()
      if (!saved.meta.changes) continue
    }
    if (action?.type === 'LEAVE') return { error: 'Left room.' }
    return frame(room, code, me.seat, now)
  }
  throw new Error('Room busy')
}
