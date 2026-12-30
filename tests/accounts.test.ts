import test from 'node:test'
import assert from 'node:assert/strict'
import { memory } from './database'
import { account, identity } from '../server/accounts'
import { table } from '../server/table'
import worker from '../server/worker'
import type { Frame, Request as Move } from '../src/protocol'
import { items } from '../src/items'
import { rank, reward } from '../src/ranking'
import { initial, deal } from '../src/game'

function setup() {
  const { db, sql } = memory()
  const call = async (owner: string, action: string, body = {}) => account(db, { owner }, { action, ...body })
  const json = async (owner: string, action: string, body = {}) => (await call(owner, action, body)).json()
  const register = (owner: string, handle: string) =>
    json(owner, 'register', { handle, look: 11, xp: 999999 })
  return { db, sql, call, json, register }
}
test('anonymous guests cannot write, cross-origin posts rejected and identities never come from packets', async () => {
  const { db } = setup()
  const send = (headers: Record<string, string>) =>
    worker.fetch(
      new Request('https://example.org/api/account', {
        method: 'POST',
        headers: { 'content-type': 'application/json', ...headers },
        body: JSON.stringify({ owner: 'someone', handle: 'test', action: 'register', look: 0 }),
      }),
      { DB: db },
    )
  assert.equal((await send({})).status, 401)
  assert.equal((await send({ 'sec-fetch-site': 'cross-site' })).status, 403)
})
test('case-insensitive handles, isolated cosmetics, derived ranks and no client score writes', async () => {
  const { register, json } = setup()
  const p = await register('private', 'Simon')
  assert.equal(p.profile.xp, 0)
  assert.ok((await register('another', 'sIMON')).error)
  assert.ok((await register('another', 'Mira')).error)
  assert.ok((await register('another', '<script>')).error)
  assert.ok((await json('private', 'look', { handle: 'Simon', look: 48 })).error)
  await register('another', 'Pete')
  await json('another', 'look', { handle: 'Simon', look: 7 })
  assert.equal((await json('private', 'me')).profile.look, 11)
  await json('private', 'look', { handle: 'Simon', look: 47, xp: 9999 })
  assert.equal((await json('private', 'me')).profile.look, 47)
  assert.equal((await json('private', 'me')).profile.xp, 0)
  assert.equal(rank(600), 'Dealer · Lv 4')
})
test('device grant is one-use, expires and can be revoked by owner only', async () => {
  const { db, register, json, call, sql } = setup()
  await register('a', 'Peter')
  const { code } = await json('a', 'pair')
  const response = await call('', 'link', { code })
  const cookie = response.headers.get('set-cookie')!
  assert.match(cookie, /HttpOnly/)
  assert.ok((await json('', 'link', { code })).error)
  const read = () => identity(new Request('https://example.org/', { headers: { cookie } }), db)
  const who = await read()
  assert.equal(who.owner, 'a')
  assert.equal((await account(db, who, { action: 'pair' })).status, 400)
  await json('a', 'revoke')
  assert.equal((await read()).owner, '')
  const second = await json('a', 'pair')
  sql.exec('UPDATE bidder_devices SET expires=0')
  assert.ok((await json('', 'link', { code: second.code })).error)
})
test('search and friends preserve global placement, ties, own rank beyond top 50 and hide private data', async () => {
  const { sql, register, json } = setup()
  for (let i = 1; i <= 55; i++) {
    await register('owner' + i, 'Player' + i)
    sql
      .prepare('UPDATE bidders SET xp=?,best=?,wins=? WHERE owner=?')
      .run(i * 10, i === 2 ? 150 : 0, i === 5 ? 4 : 0, 'owner' + i)
  }
  const board = (opts = {}) => json('owner1', 'board', opts)
  const top = await board()
  assert.equal(top.rows.length, 51)
  assert.equal(top.rows[50].place, 55)
  assert.equal(top.rows[0].handle, 'Player55')
  assert.doesNotMatch(JSON.stringify(top), /owner|ticket|active|email/)
  await json('owner1', 'star', { handle: 'Player2', on: true })
  const followed = await board({ friends: true })
  assert.deepEqual(
    followed.rows.map((r: any) => r.place),
    [54, 55],
  )
  assert.equal((await board({ q: 'plAYER24' })).rows[0].place, 32)
  assert.equal((await board({ metric: 'best' })).rows[0].handle, 'Player2')
  assert.equal((await board({ metric: 'wins' })).rows[0].handle, 'Player5')
  assert.equal((await board({ metric: 'wins' })).rows[4].place, 2)
  assert.equal((await json('owner2', 'board', { friends: true })).rows.length, 1)
  await json('owner1', 'star', { handle: 'Player2', on: false })
  assert.equal((await board({ friends: true })).rows.length, 1)
  assert.equal((await json('', 'board')).rows.length, 50)
})
const ok = (f: Frame) => {
  if ('error' in f) throw Error(f.error)
  return f
}
test('ranked solo persists only authoritative opening and finish, retries cannot double count', async () => {
  const { db, sql, json, register } = setup()
  const owner = 'private-user'
  await register(owner, 'Peter')
  let code = ''
  const run = (seq: number, action?: Move) => table(db, { key: '1'.repeat(32), seq, code, action }, owner)
  const create: Move = { type: 'CREATE', name: 'Peter', code: '', solo: true }
  const first = ok(await run(1, create))
  code = first.lobby.code
  assert.doesNotMatch(JSON.stringify(first), /private-user|ticket/)
  assert.equal(first.game?.phase, 'INSPECT')
  assert.ok('error' in (await table(db, { key: '1'.repeat(32), seq: 2, code })))
  const row = sql.prepare('SELECT state FROM rooms WHERE code=?').get(code)!
  const state = JSON.parse(String(row.state))
  Object.assign(state.room.game, {
    phase: 'REVEAL',
    elapsed: 1500,
    index: items.findIndex((i) => i.name === 'Gold Bar'),
    round: 5,
    leader: 0,
    price: 500,
  })
  state.room.lastTick = Date.now()
  sql.prepare('UPDATE rooms SET state=? WHERE code=?').run(JSON.stringify(state), code)
  await Promise.all([run(2), run(2), run(2)])
  assert.equal((await json(owner, 'me')).profile.xp, 35)
  const end: Move = { type: 'NEXT_END', round: 5 }
  await Promise.all([run(3, end), run(3, end)])
  const p = (await json(owner, 'me')).profile
  assert.deepEqual([p.xp, p.games, p.wins, p.best, p.won], [135, 1, 1, 500, 1])
  assert.equal(ok(await run(4, { type: 'RESTART', round: 5 })).game?.round, 1)
  await run(5, create)
  assert.ok('error' in (await run(6)))
})
test('both partners earn team credit, duplicate seats rejected and concurrent polls pay once', async () => {
  const { db, sql, json, register } = setup()
  await register('a', 'Alice')
  await register('b', 'Brian')
  let code = ''
  const move = (owner: string, seq: number, action?: Move, key = owner) =>
    table(db, { key: key.repeat(32), seq, code, action }, owner)
  code = ok(
    await move('a', 1, {
      type: 'CREATE',
      name: 'Alice',
      code: '',
      config: { mode: 'Mystery Duo', venue: 'Vault', look: 9 },
    }),
  ).lobby.code
  assert.ok('error' in (await move('a', 1, { type: 'JOIN', name: 'Other', code }, 'c')))
  ok(await move('b', 1, { type: 'JOIN', name: 'Brian', code }))
  ok(await move('b', 2, { type: 'TOGGLE' }))
  ok(await move('a', 2, { type: 'BEGIN' }))
  const state = JSON.parse(String(sql.prepare('SELECT state FROM rooms').get()!.state))
  Object.assign(state.room.game, {
    phase: 'REVEAL',
    elapsed: 1500,
    index: items.findIndex((i) => i.name === 'Gold Bar'),
    round: 5,
    leader: 1,
    price: 500,
  })
  state.room.lastTick = Date.now()
  sql.prepare('UPDATE rooms SET state=?').run(JSON.stringify(state))
  await Promise.all([move('a', 3), move('b', 3)])
  for (const owner of ['a', 'b']) ok(await move(owner, 4, { type: 'NEXT_END', round: 5 }))
  for (const owner of ['a', 'b']) {
    const p = (await json(owner, 'me')).profile
    assert.deepEqual([p.xp, p.games, p.wins, p.best, p.won], [135, 1, 1, 500, 1])
  }
  const s = initial(deal())
  s.phase = 'GAME_OVER'
  assert.equal(reward(s, 0).wins, 0)
})
