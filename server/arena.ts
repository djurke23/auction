import { append } from './circle'
import { rounds } from '../src/rules'
import type { DB } from './database'
import { Room } from './room'
import { result } from '../src/game'
import type { Cup } from '../src/arenaTypes'

const alive = 7200000
export const makeCode = () =>
  Array.from(
    crypto.getRandomValues(new Uint8Array(6)),
    (n) => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[n % 32],
  ).join('')
export const valid = (id: unknown): id is string => typeof id === 'string' && /^[A-Z2-9]{6}$/.test(id)

export function stage(c: Cup, name: string) {
  const i = c.names.indexOf(name)
  if (i < 0 || c.names.length < c.size || c.winners.final) return
  const group = 'g' + Math.floor(i / 4)
  if (!c.winners[group]) return { group, size: 4 }
  if (c.winners[group] === name && Object.keys(c.winners).length === c.size / 4)
    return { group: 'final', size: c.size / 4 }
}
export async function getCup(db: DB, id: string) {
  const row = await db
    .prepare('SELECT data,rev FROM arena WHERE id=? AND expires>?')
    .bind(id, Date.now())
    .first<{ data: string; rev: number }>()
  return row && { cup: JSON.parse(row.data) as Cup, rev: row.rev }
}
export async function tournament(db: DB, name: string, input: Record<string, unknown>) {
  const { action, code } = input
  if (action === 'cupCreate') {
    const cup: Cup = { code: makeCode(), names: [name], size: input.size === 16 ? 16 : 8, winners: {} }
    await db.prepare('DELETE FROM arena WHERE expires<=?').bind(Date.now()).run()
    await db
      .prepare('INSERT INTO arena(id,data,rev,expires) VALUES(?,?,1,?)')
      .bind(cup.code, JSON.stringify(cup), Date.now() + alive)
      .run()
    return { cup }
  }
  if (!valid(code)) return { error: 'Enter a six-character tournament code.' }
  for (let i = 0; i < 8; i++) {
    const data = await getCup(db, code)
    if (!data) break
    const { cup, rev } = data
    const member = cup.names.includes(name)
    if (action === 'cupJoin' && !member) {
      if (cup.names.length === cup.size) return { error: 'Bracket is full.' }
      cup.names.push(name)
    } else if (action === 'cupLeave' && member && cup.names.length < cup.size) {
      cup.names = cup.names.filter((h) => h !== name)
    } else return member ? { cup, stage: stage(cup, name) } : { error: 'Join this cup first.' }
    const r = await db
      .prepare('UPDATE arena SET data=?,rev=rev+1 WHERE id=? AND rev=?')
      .bind(JSON.stringify(cup), code, rev)
      .run()
    if (r.meta.changes) return { cup, stage: stage(cup, name) }
  }
  return { error: 'Tournament unavailable or expired.' }
}

export async function watch(db: DB, owner: string, input: Record<string, unknown>) {
  const { code, target } = input
  if (!valid(code)) return { error: 'Check the room code.' }
  for (let i = 0; i < 6; i++) {
    const row = await db
      .prepare('SELECT state,revision FROM rooms WHERE code=? AND expires>?')
      .bind(code, Date.now())
      .first<{ state: string; revision: number }>()
    if (!row) break
    const data = JSON.parse(row.state)
    if (data.solo || !data.watch) return { error: 'The host has not enabled spectators.' }
    const room = Room.load(data.room)
    const g = room.game
    const names = room.view(0, Date.now())?.online?.names ?? room.members.map((m) => m.name)
    const viewers = data.votes ?? {}
    const voting =
      data.watch === 'stream' &&
      g &&
      g.mode === 'Classic' &&
      g.round < rounds(g) &&
      !g.opened &&
      g.phase !== 'REVEAL'
    const me = owner
      ? await db.prepare('SELECT handle FROM bidders WHERE owner=?').bind(owner).first<{ handle: string }>()
      : null
    const allowed = !!me && !names.includes(me.handle)
    const channel = 'spectate:' + code + ':' + (g?.match ?? 'lobby')
    if (typeof input.comment === 'string' && input.comment.trim()) {
      if (
        !allowed ||
        !me ||
        !(await append(
          db,
          channel,
          { by: me.handle, at: Date.now(), text: input.comment.trim().slice(0, 110) },
          Date.now() + alive,
        ))
      )
        return { error: 'Comments unavailable.' }
    }
    const chat = await db
      .prepare('SELECT data FROM arena WHERE id=? AND expires>?')
      .bind(channel, Date.now())
      .first<{ data: string }>()
    if (target !== undefined) {
      if (
        !allowed ||
        !voting ||
        input.round !== g?.round ||
        typeof target !== 'number' ||
        !Number.isInteger(target) ||
        !room.members.some((m) => m.seat === target)
      )
        return { error: 'Voting closed or not eligible.' }
      if (!Object.hasOwn(viewers, me.handle) && Object.keys(viewers).length < 500) {
        viewers[me.handle] = target + 1
        const written = await db
          .prepare('UPDATE rooms SET state=?,revision=revision+1 WHERE code=? AND revision=?')
          .bind(JSON.stringify({ ...data, votes: viewers }), code, row.revision)
          .run()
        if (!written.meta.changes) continue
      }
    }
    // Deliberately project no private clues, choices, ICE data, or inventory.
    return {
      feed: {
        names,
        looks: g?.looks ?? room.members.map((m) => m.look),
        cash: g?.cash,
        round: g?.round,
        phase: g?.phase ?? 'LOBBY',
        price: g?.price,
        time: g?.time,
        leader: g?.leader,
        item: g?.opened ? result(g).item.name : undefined,
        net: g?.opened ? result(g).net : undefined,
        humans: room.members.map((m) => m.seat),
        comments: JSON.parse(chat?.data ?? '[]').slice(-6),
        voting: !!voting,
        eligible: allowed,
        votes: names.map((_, i) => Object.values(viewers).filter((v) => v === i + 1).length),
        mine: me && Object.hasOwn(viewers, me.handle) ? viewers[me.handle] : 0,
      },
    }
  }
  return { error: 'Room closed or expired.' }
}
