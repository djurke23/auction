import { circle } from './circle'
import { exchange } from './exchange'
import { wallet } from './wallet'
import type { DB } from './database'
import type { Bidder, Ranked } from '../src/ranking'

const fields = 'handle,look,xp,games,wins,won,best,gain,elo'
const json = (data: unknown, status = 200, cookie?: string) =>
  Response.json(data, {
    status,
    headers: {
      'cache-control': 'private, no-store',
      ...(cookie ? { 'set-cookie': cookie } : {}),
    },
  })
const error = (message: string, status = 400) => json({ error: message }, status)
const cookieName = '__Host-auction-device'
const cookie = (token: string, seconds: number) =>
  cookieName + '=' + token + '; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age=' + seconds
const random = (length: number) =>
  Array.from(
    crypto.getRandomValues(new Uint8Array(length)),
    (n) => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[n % 32],
  ).join('')
async function digest(value: string) {
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value))
  return Array.from(new Uint8Array(bytes), (v) => v.toString(16).padStart(2, '0')).join('')
}
export type Identity = { owner: string; device?: string }
// Only Sites dispatch supplies the signed-in identity. Never take it from game packets.
// The installed iOS wrapper restricts navigation to this origin. A signed-in
// browser can delegate gameplay to that device without sharing login credentials.
export async function identity(req: Request, db: DB): Promise<Identity> {
  const owner = req.headers.get('oai-authenticated-user-id')
  if (owner && req.headers.get('oai-authenticated-user-email')) return { owner }
  const token = req.headers
    .get('cookie')
    ?.split(';')
    .map((s) => s.trim())
    .find((s) => s.startsWith(cookieName + '='))
    ?.slice(cookieName.length + 1)
  if (token && /^[A-Z2-9]{40}$/.test(token)) {
    const device = await digest(token)
    const granted = await db
      .prepare('SELECT owner FROM bidder_devices WHERE digest=? AND pending=0 AND expires>?')
      .bind(device, Date.now())
      .first<{ owner: string }>()
    if (granted) return { ...granted, device }
  }
  return { owner: '' }
}

export async function account(db: DB, who: Identity, input: Record<string, unknown>) {
  const { owner, device } = who
  const { action, look, handle } = input
  const now = Date.now()
  if (action === 'board') {
    const metric =
      input.metric === 'elo' || input.metric === 'wins' || input.metric === 'best' ? input.metric : 'xp'
    const q = typeof input.q === 'string' ? input.q.trim().toLowerCase().slice(0, 12) : ''
    // Compute global places before filtering. Always include the current bidder.
    const rows = await db
      .prepare(
        `WITH ladder AS (
      SELECT handle,look+style*48 AS look,xp,games,wins,won,best,gain,elo,slug,owner=? AS mine,
        rank() OVER(ORDER BY ${metric} DESC) AS place,
        EXISTS(SELECT 1 FROM rivals r WHERE r.owner=? AND r.slug=b.slug) AS starred
      FROM bidders b WHERE xp>0
    ), visible AS (
      SELECT * FROM ladder WHERE instr(slug,?)>0 AND (?=0 OR starred OR mine)
      ORDER BY place,slug LIMIT 50
    )
    SELECT ${fields},place,starred,mine FROM visible
    UNION ALL SELECT ${fields},place,starred,mine FROM ladder
      WHERE mine AND NOT EXISTS(SELECT 1 FROM visible WHERE mine)
    ORDER BY place, handle`,
      )
      .bind(owner, owner, q, Number(input.friends === true))
      .all<Ranked>()
    return json({ rows: rows.results })
  }
  if (action === 'link' && !owner) {
    const code = typeof input.code === 'string' ? input.code.toUpperCase().replace(/[ -]/g, '') : ''
    if (!/^[A-Z2-9]{16}$/.test(code)) return error('Enter all 16 characters.')
    const token = random(40),
      life = 30 * 86400
    const used = await db
      .prepare(
        'UPDATE bidder_devices SET digest=?,pending=0,expires=? WHERE digest=? AND pending=1 AND expires>?',
      )
      .bind(await digest(token), now + life * 1000, await digest(code), now)
      .run()
    return used.meta.changes
      ? json({ ok: true }, 200, cookie(token, life))
      : error('Invalid or expired code. Generate a new one.')
  }
  if (action === 'unlink') {
    if (device) await db.prepare('DELETE FROM bidder_devices WHERE digest=?').bind(device).run()
    return json({ ok: true }, 200, cookie('', 0))
  }
  if (!owner)
    return action === 'me'
      ? json({ signed: false, linked: false, profile: null })
      : error('Sign in to continue.', 401)
  if (action === 'circle') return json(await circle(db, owner, input))
  if (['offers', 'acceptOffer', 'cancelOffer', 'offer'].includes(String(action)))
    return json(await exchange(db, owner, input))
  if (action === 'history') {
    const rows = await db
      .prepare('SELECT ended,data FROM history WHERE owner=? ORDER BY ended DESC LIMIT 25')
      .bind(owner)
      .all<{ ended: number; data: string }>()
    return json({ matches: rows.results.map((row) => ({ ...JSON.parse(row.data), ended: row.ended })) })
  }
  if (
    [
      'login6',
      'league',
      'bonus',
      'wear',
      'case',
      'sell',
      'salvage',
      'craft',
      'wallet',
      'claim',
      'spin',
      'equip',
      'purchase',
    ].includes(String(action))
  )
    return json(await wallet(db, owner, input))
  if (action === 'register' || action === 'look') {
    if (typeof look !== 'number' || !Number.isInteger(look) || look < 0 || look > 47)
      return error('Invalid outfit.')
    if (action === 'register') {
      if (
        typeof handle !== 'string' ||
        !/^[a-z0-9_]{3,12}$/i.test(handle) ||
        /^(you|vex|mira|gus|ace|silas)$/i.test(handle)
      )
        return error('Choose another name with 3–12 letters, numbers or underscores.')
      const created = await db
        .prepare('INSERT OR IGNORE INTO bidders(owner,handle,slug,look) VALUES(?,?,?,?)')
        .bind(owner, handle, handle.toLowerCase(), look)
        .run()
      if (!created.meta.changes)
        return error('Name or profile already in use. Try another name or refresh.', 409)
    } else {
      const saved = await db
        .prepare('UPDATE bidders SET look=? WHERE owner=? AND handle=?')
        .bind(look, owner, String(handle))
        .run()
      if (!saved.meta.changes) return error('Profile changed. Refresh to continue.', 409)
    }
  } else if (action === 'star' && typeof handle === 'string' && typeof input.on === 'boolean') {
    const slug = handle.toLowerCase()
    const changed = input.on
      ? await db
          .prepare(
            `INSERT OR IGNORE INTO rivals(owner,slug)
        SELECT ?,slug FROM bidders WHERE slug=? AND owner<>? AND xp>0
        AND EXISTS(SELECT 1 FROM bidders WHERE owner=?)
        AND (SELECT count(*) FROM rivals WHERE owner=?)<49`,
          )
          .bind(owner, slug, owner, owner, owner)
          .run()
      : await db.prepare('DELETE FROM rivals WHERE owner=? AND slug=?').bind(owner, slug).run()
    if (input.on && !changed.meta.changes)
      return error('Cannot add bidder. Check your list or remove a favorite first.')
    return json({ ok: true })
  } else if (action === 'pair' && !device) {
    const code = random(16)
    const [, created] = await db.batch([
      db.prepare('DELETE FROM bidder_devices WHERE expires<=? OR (owner=? AND pending=1)').bind(now, owner),
      db
        .prepare(
          `INSERT INTO bidder_devices(digest,owner,expires,pending)
        SELECT ?,owner,?,1 FROM bidders WHERE owner=? AND (SELECT count(*) FROM bidder_devices WHERE owner=?)<5`,
        )
        .bind(await digest(code), now + 300000, owner, owner),
    ])
    return created.meta.changes ? json({ code }) : error('Create a profile or unlink devices first.')
  } else if (action === 'revoke' && !device) {
    await db.prepare('DELETE FROM bidder_devices WHERE owner=?').bind(owner).run()
    return json({ ok: true })
  } else if (action !== 'me') return error('Unknown account action.')
  const profile = await db
    .prepare(
      `SELECT ${fields},style,coins,cups,json_extract(vault,'$.gear[4]') banner, CASE WHEN xp>0 THEN
    1+(SELECT count(*) FROM bidders other WHERE other.xp>b.xp) ELSE 0 END AS place
    FROM bidders b WHERE owner=?`,
    )
    .bind(owner)
    .first<Bidder>()
  return json({ signed: true, linked: !!device, profile })
}
