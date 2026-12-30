import test from 'node:test'
import assert from 'node:assert/strict'
import { memory } from './database'
import { table } from '../server/table'
import type { Frame, Request as Move } from '../src/protocol'
test('cloud table survives separate requests, concurrent bids, retry and leave', async () => {
  const { db, sql } = memory()
  let code = ''
  const call = async (n: number, seq: number, action?: Move | { type: 'LEAVE' }) =>
    table(db, { key: String(n).repeat(32), code, seq, action })
  const ok = (data: Frame) => {
    if ('error' in data) throw Error(data.error)
    return data
  }
  const first = ok(await call(1, 1, { type: 'CREATE', name: 'Sam', code: '' }))
  code = first.lobby.code
  assert.match(code, /^[A-Z2-9]{6}$/)
  // A joining browser has no assigned room until the first server response.
  const join = await table(db, {
    key: '2'.repeat(32),
    seq: 1,
    code: '',
    action: { type: 'JOIN', name: 'Mark', code },
  })
  assert.equal(ok(join).lobby.me, 1)
  assert.ok('error' in (await call(3, 1)))
  await call(2, 2, { type: 'TOGGLE' })
  assert.ok(ok(await call(2, 2, { type: 'TOGGLE' })).lobby.members[1].ready)
  await call(1, 2, { type: 'BEGIN' })
  await call(2, 3, { type: 'USE', tool: 'Stethoscope', round: 1 })
  assert.ok(ok(await call(2, 3)).game?.online?.reading)
  assert.equal(ok(await call(1, 2)).game?.online?.reading, undefined)
  await Promise.all([call(1, 3, { type: 'START', round: 1 }), call(2, 4, { type: 'START', round: 1 })])
  await Promise.all([
    call(1, 4, { type: 'BID', round: 1, amount: 100 }),
    call(2, 5, { type: 'BID', round: 1, amount: 100 }),
  ])
  const host = ok(await call(1, 4)),
    guest = ok(await call(2, 5))
  assert.equal(host.game?.phase, 'BIDDING')
  assert.notEqual(host.game?.leader, guest.game?.leader)
  assert.equal(host.game?.index, -1)
  assert.equal(host.game?.clues.length, 1)
  await call(1, 5, { type: 'LEAVE' })
  assert.equal(ok(await call(2, 5)).lobby.host, 1)
  await call(2, 6, { type: 'LEAVE' })
  assert.ok('error' in (await call(2, 7)))
  sql.close()
})
