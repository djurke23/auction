import type { DB } from './database'
import { makeCode, valid } from './arena'
import { logos, type ChatLine, type Club, type CircleData } from '../src/circle'
import { pieces, type Vault, dayOf } from '../src/rewards'
import type { MatchLog } from '../src/ranking'
type Bidder = { owner: string; handle: string; vault: string; loot: string }
type Row = { id: string; data: string; rev: number }
const forever = 253402300799000
const clean = (x: unknown, n: number) =>
  typeof x === 'string'
    ? x
        .replace(/[\u0000-\u001f\u007f]/g, ' ')
        .trim()
        .slice(0, n)
    : ''
const unavailable = { error: 'Not available. Refresh and try again.' }
export async function append(db: DB, id: string, line: ChatLine, expires: number) {
  for (let i = 0; i < 4; i++) {
    const row = await db.prepare('SELECT data,rev FROM arena WHERE id=?').bind(id).first<Row>()
    const list: ChatLine[] = row ? JSON.parse(row.data) : []
    if (list.some((m) => m.by === line.by && m.at > line.at - 1100)) return false
    const json = JSON.stringify([...list.slice(-39), line])
    const r = row
      ? await db
          .prepare('UPDATE arena SET data=?,rev=rev+1,expires=? WHERE id=? AND rev=?')
          .bind(json, expires, id, row.rev)
          .run()
      : await db.prepare('INSERT OR IGNORE INTO arena VALUES(?,?,1,?)').bind(id, json, expires).run()
    if (r.meta.changes) return true
  }
  return false
}
export async function circle(
  db: DB,
  owner: string,
  input: Record<string, unknown>,
): Promise<{ error: string; circle?: never } | { circle: CircleData; error?: never }> {
  const { op, to, kind, code, id } = input,
    now = Date.now()
  const me = await db
    .prepare('SELECT owner,handle,vault,loot FROM bidders WHERE owner=?')
    .bind(owner)
    .first<Bidder>()
  if (!me) return unavailable
  const friends = (
    await db
      .prepare(
        'SELECT owner,handle FROM bidders WHERE owner IN (SELECT CASE WHEN a=? THEN b ELSE a END FROM links WHERE accepted=1 AND (a=? OR b=?)) ORDER BY handle',
      )
      .bind(owner, owner, owner)
      .all<Bidder>()
  ).results
  const name = me.handle
  const friend = friends.find((f) => f.handle === to)
  const key = friend ? 'dm:' + [name, friend.handle].sort().join(':') : ''
  const msg = { by: name, text: clean(input.text, 160), at: now }
  const personal: Vault = JSON.parse(me.vault)
  if (op === 'dm') {
    if (!key || !msg.text || !(await append(db, key, msg, now + 86400000 * 90))) return unavailable
  }
  if (op === 'gift') {
    if (
      !friend ||
      typeof id !== 'number' ||
      !Number.isInteger(id) ||
      !pieces[id - 1] ||
      !personal.collection?.includes(id)
    )
      return unavailable
    const other = await db
      .prepare('SELECT vault FROM bidders WHERE owner=?')
      .bind(friend.owner)
      .first<Bidder>()
    if (!other) return unavailable
    const theirs: Vault = JSON.parse(other.vault)
    if (theirs.collection?.includes(id)) return { error: 'Already owned.' }
    theirs.collection = [...(theirs.collection ?? []), id]
    personal.collection = personal.collection.filter((n) => n !== id)
    personal.gear = personal.gear?.map((n) => (n === id ? 0 : n))
    const token = 'gift:' + crypto.randomUUID()
    const q = await db.batch([
      db
        .prepare(
          'INSERT INTO arena(id,data,rev,expires) SELECT ?,?,1,? WHERE (SELECT vault FROM bidders WHERE owner=?)=? AND (SELECT vault FROM bidders WHERE owner=?)=? AND EXISTS(SELECT 1 FROM links WHERE a=min(?,?) AND b=max(?,?) AND accepted=1)',
        )
        .bind(
          token,
          '{}',
          now + 60000,
          owner,
          me.vault,
          friend.owner,
          other.vault,
          owner,
          friend.owner,
          owner,
          friend.owner,
        ),
      ...[
        [owner, personal],
        [friend.owner, theirs],
      ].map(([who, data]) =>
        db
          .prepare('UPDATE bidders SET vault=? WHERE owner=? AND EXISTS(SELECT 1 FROM arena WHERE id=?)')
          .bind(JSON.stringify(data), String(who), token),
      ),
      db.prepare('DELETE FROM arena WHERE id=?').bind(token),
    ])
    if (!q[0].meta.changes) return unavailable
  }
  if (kind === 'clan' || kind === 'crew') {
    const prefix = kind + ':'
    if (op === 'create') {
      const title = clean(input.name, 18)
      if (!title || !logos.includes(String(input.logo))) return unavailable
      const c: Club = {
        name: title,
        logo: String(input.logo),
        code: makeCode(),
        members: [name],
        chat: [],
        joined: { [name]: now },
      }
      const r = await db
        .prepare(
          "INSERT OR IGNORE INTO arena(id,data,rev,expires) SELECT ?,?,1,? WHERE NOT EXISTS(SELECT 1 FROM arena c,json_each(c.data,'$.members') m WHERE c.id LIKE ? AND m.value=?)",
        )
        .bind(prefix + c.code, JSON.stringify(c), forever, prefix + '%', name)
        .run()
      if (!r.meta.changes) return unavailable
    } else if (op === 'join' || op === 'leave' || op === 'chat') {
      if (!valid(code)) return unavailable
      const row = await db
        .prepare('SELECT * FROM arena WHERE id=?')
        .bind(prefix + code)
        .first<Row>()
      if (!row) return unavailable
      const c: Club = JSON.parse(row.data)
      if (op === 'join') {
        if (c.members.includes(name) || c.members.length >= (kind === 'clan' ? 24 : 8)) return unavailable
        c.members.push(name)
        c.joined[name] = now
      } else if (!c.members.includes(name)) return unavailable
      else if (op === 'leave') {
        c.members = c.members.filter((v) => v !== name)
        delete c.joined[name]
      } else {
        if (!msg.text || c.chat.some((m) => m.by === name && now - m.at < 1100)) return unavailable
        c.chat = [...c.chat.slice(-24), msg]
      }
      const write = await (
        c.members.length
          ? db
              .prepare(
                "UPDATE arena SET data=?,rev=rev+1 WHERE id=? AND rev=? AND NOT EXISTS(SELECT 1 FROM arena a,json_each(a.data,'$.members') m WHERE a.id LIKE ? AND a.id<>? AND m.value=?)",
              )
              .bind(JSON.stringify(c), row.id, row.rev, prefix + '%', row.id, name)
          : db.prepare('DELETE FROM arena WHERE id=? AND rev=?').bind(row.id, row.rev)
      ).run()
      if (!write.meta.changes) return unavailable
    }
  }
  const clubs = await db
    .prepare(
      "SELECT data,id FROM arena WHERE (id LIKE 'crew:%' OR id LIKE 'clan:%') AND EXISTS(SELECT 1 FROM json_each(data,'$.members') m WHERE m.value=?)",
    )
    .bind(name)
    .all<Row>()
  const monday = (Math.floor((dayOf(now) + 3) / 7) * 7 - 3) * 86400000
  const wars = await db
    .prepare(
      `SELECT json_extract(c.data,'$.name') name,json_extract(c.data,'$.logo') logo,count(h.match) points
 FROM arena c JOIN json_each(c.data,'$.joined') m JOIN bidders b ON b.handle=m.key LEFT JOIN history h ON h.owner=b.owner AND h.ended>=max(?,m.value) AND json_extract(h.data,'$.win')=1 AND json_extract(h.data,'$.forfeit')=0
 WHERE c.id LIKE 'clan:%' GROUP BY c.id ORDER BY points DESC,name LIMIT 20`,
    )
    .bind(monday)
    .all<CircleData['wars'][number]>()
  const out: CircleData = {
    name,
    friends: friends.map((f) => f.handle),
    wars: wars.results,
    gear: personal.collection ?? [],
  }
  for (const c of clubs.results) out[c.id.startsWith('crew:') ? 'crew' : 'clan'] = JSON.parse(c.data)
  if (friend) {
    const loot = await db.prepare('SELECT loot FROM bidders WHERE owner=?').bind(friend.owner).first<Bidder>()
    const chat = await db
      .prepare('SELECT data FROM arena WHERE id=? AND expires>?')
      .bind(key, now)
      .first<Row>()
    const history = await db
      .prepare(
        'SELECT l.data a,r.data b FROM history l JOIN history r ON l.match=r.match WHERE l.owner=? AND r.owner=? ORDER BY l.ended DESC LIMIT 100',
      )
      .bind(owner, friend.owner)
      .all<{ a: string; b: string }>()
    const stats = [
      [0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0],
    ]
    for (const row of history.results)
      for (const [i, data] of [row.a, row.b].entries()) {
        const game: MatchLog & { win: number; marks?: number[]; stolen?: number } = JSON.parse(data)
        const t = stats[i]
        t[0] += game.win ?? 0
        t[1] += game.stolen ?? 0
        t[2] += game.marks?.[5] ?? 0
        t[3] += game.marks?.[4] ?? 0
        t[4] += game.marks?.[6] ?? 0
        for (const l of game.logs ?? []) if (l.seat === game.seat) t[5] = Math.max(l.net, t[5])
      }
    out.rival = {
      chat: JSON.parse(chat?.data ?? '[]'),
      items: Object.keys(JSON.parse(loot?.loot ?? '{}')).map(Number),
      games: history.results.length,
      stats,
    }
  }
  return { circle: out }
}
