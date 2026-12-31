import { valid, tournament } from './arena'
import type { DB } from './database'
export type Push = {
  APNS_KEY?: string
  APNS_KEY_ID?: string
  APNS_TEAM_ID?: string
  APNS_SANDBOX?: string
  AUCTION_VAPID?: string
}
const encode = (a: Uint8Array) =>
  btoa(String.fromCharCode(...a))
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
const decode = (v: string) =>
  Array.from(atob(v.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0))
const publicKey = (key: JsonWebKey) => encode(new Uint8Array([4, ...decode(key.x!), ...decode(key.y!)]))
function allowed(endpoint: unknown): endpoint is string {
  if (typeof endpoint !== 'string' || endpoint.length > 2000) return false
  try {
    const u = new URL(endpoint)
    return (
      u.protocol === 'https:' &&
      !u.username &&
      !u.password &&
      !u.port &&
      !u.hash &&
      ['fcm.googleapis.com', 'updates.push.services.mozilla.com', 'web.push.apple.com'].includes(
        u.hostname,
      ) &&
      (u.hostname !== 'fcm.googleapis.com' ||
        u.pathname.startsWith('/fcm/send/') ||
        u.pathname.startsWith('/wp/'))
    )
  } catch {
    return false
  }
}
const native = (env: Push) => Boolean(env.APNS_KEY && env.APNS_KEY_ID && env.APNS_TEAM_ID)
const iosEndpoint = (e: unknown): e is string => typeof e === 'string' && /^apns:[a-f0-9]{64,256}$/.test(e)
async function apple(db: DB, owner: string, env: Push) {
  if (!native(env)) return
  const devices = await db
    .prepare("SELECT endpoint FROM alerts WHERE owner=? AND endpoint LIKE 'apns:%' LIMIT 5")
    .bind(owner)
    .all<{ endpoint: string }>()
  if (!devices.results.length) return
  const bytes = (s: string) => new TextEncoder().encode(s)
  const key = await crypto.subtle.importKey(
    'pkcs8',
    new Uint8Array(decode(env.APNS_KEY!.replace(/-----[^-]+-----|\s/g, ''))),
    { name: 'ECDSA', namedCurve: 'P-256' },
    false,
    ['sign'],
  )
  const msg =
    encode(bytes(JSON.stringify({ alg: 'ES256', kid: env.APNS_KEY_ID }))) +
    '.' +
    encode(bytes(JSON.stringify({ iss: env.APNS_TEAM_ID, iat: Math.floor(Date.now() / 1000) })))
  const signature = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, bytes(msg))
  const host = env.APNS_SANDBOX === '1' ? 'api.sandbox.push.apple.com' : 'api.push.apple.com'
  for (const { endpoint } of devices.results) {
    if (!iosEndpoint(endpoint)) continue
    const r = await fetch('https://' + host + '/3/device/' + endpoint.slice(5), {
      method: 'POST',
      redirect: 'error',
      headers: {
        authorization: 'bearer ' + msg + '.' + encode(new Uint8Array(signature)),
        'apns-topic': 'com.djurke23.silentauction',
        'apns-push-type': 'alert',
        'apns-expiration': String(Math.floor(Date.now() / 1000) + 90),
      },
      body: JSON.stringify({
        aps: { alert: 'A friend invited you to an auction. Open Arena to join.', sound: 'default' },
      }),
    })
    if (r.status === 410)
      await db.prepare('DELETE FROM alerts WHERE owner=? AND endpoint=?').bind(owner, endpoint).run()
  }
}
// RFC 8292. Empty pushes carry no names, invitation codes or game data.
async function notify(db: DB, owner: string, env: Push) {
  if (!env.AUCTION_VAPID) return
  const jwk = JSON.parse(env.AUCTION_VAPID)
  const { results } = await db
    .prepare('SELECT endpoint FROM alerts WHERE owner=? LIMIT 5')
    .bind(owner)
    .all<{ endpoint: string }>()
  if (!results.length) return
  const key = await crypto.subtle.importKey('jwk', jwk, { name: 'ECDSA', namedCurve: 'P-256' }, false, [
    'sign',
  ])
  const bytes = (s: string) => new TextEncoder().encode(s)
  await Promise.allSettled(
    results.map(async ({ endpoint }) => {
      if (!allowed(endpoint)) return
      const claims = {
        aud: new URL(endpoint).origin,
        exp: Math.floor(Date.now() / 1000) + 1800,
        sub: 'https://silent-auction.longether512.chatgpt.site/',
      }
      const msg = encode(bytes('{"typ":"JWT","alg":"ES256"}')) + '.' + encode(bytes(JSON.stringify(claims)))
      const sig = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, bytes(msg))
      const r = await fetch(endpoint, {
        method: 'POST',
        redirect: 'error',
        headers: {
          TTL: '60',
          Authorization: 'vapid t=' + msg + '.' + encode(new Uint8Array(sig)) + ', k=' + publicKey(jwk),
        },
        body: new Uint8Array(),
      })
      if (r.status === 410 || r.status === 404)
        await db.prepare('DELETE FROM alerts WHERE owner=? AND endpoint=?').bind(owner, endpoint).run()
    }),
  )
}
export const sw = `
self.addEventListener('push',event=>event.waitUntil(self.registration.showNotification('Silent Auction',{body:'A friend invited you to a room. Open Friends to join.',tag:'auction-invite'})))
self.addEventListener('notificationclick',event=>{event.notification.close();event.waitUntil(clients.openWindow('/?friends'))})
`
export async function social(
  db: DB,
  owner: string,
  input: Record<string, unknown>,
  env: Push = {},
  wait?: (p: Promise<unknown>) => void,
) {
  const me = await db
    .prepare('SELECT handle FROM bidders WHERE owner=?')
    .bind(owner)
    .first<{ handle: string }>()
  if (!me) return { error: 'Create a profile first.' }
  const { action, handle, code, endpoint } = input
  const now = Date.now()
  if (String(action).startsWith('cup')) return tournament(db, me.handle, input)
  if (action === 'subscribe' || action === 'unsubscribe') {
    if (!(iosEndpoint(endpoint) && native(env)) && (!allowed(endpoint) || !env.AUCTION_VAPID))
      return { error: 'This push provider is unavailable.' }
    if (action === 'subscribe') {
      await db
        .prepare(
          'INSERT OR REPLACE INTO alerts(owner,endpoint) SELECT ?,? WHERE (SELECT count(*) FROM alerts WHERE owner=?)<5',
        )
        .bind(owner, endpoint, owner)
        .run()
    } else await db.prepare('DELETE FROM alerts WHERE owner=? AND endpoint=?').bind(owner, endpoint).run()
    return { ok: true }
  }
  if (action !== 'contacts') {
    if (typeof handle !== 'string') return { error: 'Enter a bidder name.' }
    const other = await db
      .prepare('SELECT owner FROM bidders WHERE slug=?')
      .bind(handle.trim().toLowerCase())
      .first<{ owner: string }>()
    if (!other || owner === other.owner) return { error: 'Choose another registered bidder.' }
    const [a, b] = [owner, other.owner].sort()
    if (action === 'request') {
      const sent = await db
        .prepare(
          'INSERT OR IGNORE INTO links(a,b,sender,accepted) SELECT ?,?,?,0 WHERE (SELECT count(*) FROM links WHERE sender=? AND accepted=0)<30',
        )
        .bind(a, b, owner, owner)
        .run()
      if (!sent.meta.changes) return { error: 'Check existing friends and pending requests.' }
    } else if (action === 'accept') {
      await db.prepare('UPDATE links SET accepted=1 WHERE a=? AND b=? AND sender<>?').bind(a, b, owner).run()
    } else if (action === 'remove') {
      await db.prepare('DELETE FROM links WHERE a=? AND b=?').bind(a, b).run()
    } else if (action === 'invite' && valid(code)) {
      const sent = await db
        .prepare(
          `UPDATE links SET inviter=?,code=?,sent=? WHERE a=? AND b=? AND accepted=1 AND sent<?
 AND EXISTS(SELECT 1 FROM rooms r,json_each(r.state,'$.players') p WHERE r.code=? AND r.expires>? AND json_extract(p.value,'$.owner')=? AND json_extract(r.state,'$.pool') IS NULL AND json_extract(r.state,'$.room.game') IS NULL)`,
        )
        .bind(owner, code, now, a, b, now - 15000, code, now, owner)
        .run()
      if (!sent.meta.changes) return { error: 'Invite unavailable. Wait 15 seconds or check your lobby.' }
      if (wait) wait(Promise.allSettled([notify(db, other.owner, env), apple(db, other.owner, env)]))
    } else return { error: 'Check your invitation.' }
  }
  await db
    .prepare('UPDATE bidders SET seen=? WHERE owner=? AND seen<?')
    .bind(now, owner, now - 15000)
    .run()
  const list = await db
    .prepare(
      `SELECT p.handle,p.look+p.style*48 AS look,p.seen>? AS online,l.accepted,l.sender<>? AS incoming,
 CASE WHEN l.inviter<>? AND l.sent>? AND EXISTS(SELECT 1 FROM rooms r WHERE r.code=l.code AND expires>? AND json_extract(r.state,'$.room.game') IS NULL) THEN l.code END AS invite
 FROM links l JOIN bidders p ON p.owner=CASE WHEN l.a=? THEN l.b ELSE l.a END WHERE l.a=? OR l.b=? ORDER BY invite DESC,accepted,online DESC,p.handle`,
    )
    .bind(now - 55000, owner, owner, now - 120000, now, owner, owner, owner)
    .all()
  return {
    nativePush: native(env),
    contacts: list.results,
    key: env.AUCTION_VAPID ? publicKey(JSON.parse(env.AUCTION_VAPID)) : null,
  }
}
