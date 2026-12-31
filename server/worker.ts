import { table, type DB } from './table'
import { account, identity } from './accounts'
import { social, sw, type Push } from './social'
import { watch } from './arena'
declare const GAME_HTML: string
const json = (data: unknown, status = 200) =>
  Response.json(data, { status, headers: { 'cache-control': 'private, no-store' } })
export default {
  async fetch(
    req: Request,
    env: { DB: DB; TURN_SECRET?: string; TURN_URL?: string } & Push,
    ctx?: { waitUntil: (p: Promise<unknown>) => void },
  ) {
    const url = new URL(req.url)
    if (url.pathname === '/alerts.js')
      return new Response(sw, { headers: { 'Content-Type': 'text/javascript', 'Cache-Control': 'no-cache' } })
    if (url.pathname === '/' || url.pathname === '/index.html')
      return new Response(GAME_HTML, {
        headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-cache' },
      })
    if (!['/api/table', '/api/account'].includes(url.pathname) || req.method !== 'POST')
      return new Response('Not found', { status: 404 })
    if (
      !req.headers.get('content-type')?.startsWith('application/json') ||
      req.headers.get('sec-fetch-site') === 'cross-site'
    )
      return json({ error: 'Invalid origin.' }, 403)
    if (Number(req.headers.get('content-length')) > 12500) return json({ error: 'Request too large.' }, 413)
    let packet
    try {
      const raw = await req.text()
      if (raw.length > 12500) throw new Error()
      packet = JSON.parse(raw)
      if (!packet || typeof packet !== 'object' || Array.isArray(packet)) throw new Error()
    } catch {
      return json({ error: 'Invalid message.' }, 400)
    }
    try {
      const user = await identity(req, env.DB)
      if (url.pathname === '/api/account') {
        if (packet.action === 'ice') {
          if (!user.owner || !env.TURN_SECRET || !env.TURN_URL) return json({})
          const username = Math.floor(Date.now() / 1000 + 3600) + ':' + crypto.randomUUID()
          const encode = new TextEncoder()
          const key = await crypto.subtle.importKey(
            'raw',
            encode.encode(env.TURN_SECRET),
            { name: 'HMAC', hash: 'SHA-1' },
            false,
            ['sign'],
          )
          const signature = await crypto.subtle.sign('HMAC', key, encode.encode(username))
          return json({
            ice: {
              urls: env.TURN_URL.split(','),
              username,
              credential: btoa(String.fromCharCode(...new Uint8Array(signature))),
            },
          })
        }
        if (packet.action === 'watch') return json(await watch(env.DB, user.owner, packet))
        if (
          user.owner &&
          [
            'contacts',
            'request',
            'accept',
            'remove',
            'invite',
            'subscribe',
            'unsubscribe',
            'cupCreate',
            'cupJoin',
            'cupLeave',
            'cupStatus',
          ].includes(packet.action)
        )
          return json(
            await social(
              env.DB,
              user.owner,
              packet,
              env,
              ctx ? (promise) => ctx.waitUntil(promise) : undefined,
            ),
          )
        return await account(env.DB, user, packet)
      }
      return json(await table(env.DB, packet, user.owner))
    } catch {
      return json({ error: 'Table temporarily unavailable.' }, 503)
    }
  },
}
