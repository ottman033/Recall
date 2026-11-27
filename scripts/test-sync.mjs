import 'fake-indexeddb/auto'
import assert from 'node:assert/strict'
import * as db from '../src/services/localDb.js'
import { flush, applyRemote } from '../src/services/syncService.js'

const store = new Map() // fake Firestore
const remote = {
  get: async (c, id) => store.get(`${c}/${id}`) ?? null,
  set: async (c, r) => { store.set(`${c}/${r.id}`, { ...r }) },
  remove: async (c, id) => { store.delete(`${c}/${id}`) },
}
const U = 'u1'
const mem = (id, updatedAt, title = id) => ({ id, userId: U, title, content: 'x', tags: [], updatedAt, createdAt: updatedAt })
const write = async (m) => { await db.put('memories', m); await db.enqueue({ col: 'memories', id: m.id, op: 'put', uid: U }) }
let n = 0
const t = async (name, fn) => { store.clear(); for (const o of await db.listOutbox(U)) await db.removeOutbox(o.key, o.rev); await fn(); console.log('ok', ++n, name) }

await t('offline flush is skipped and keeps the outbox', async () => {
  await write(mem('a', '2026-01-01T00:00:00.000Z'))
  const r = await flush(U, remote, () => false)
  assert.equal(r.skipped, true); assert.equal((await db.listOutbox(U)).length, 1); assert.equal(store.size, 0)
})
await t('online flush uploads once; repeating does not duplicate', async () => {
  await write(mem('a', '2026-01-01T00:00:00.000Z'))
  await flush(U, remote, () => true); await flush(U, remote, () => true)
  assert.equal(store.size, 1); assert.equal((await db.listOutbox(U)).length, 0)
})
await t('several offline edits coalesce into one operation', async () => {
  await write(mem('a', '2026-01-01T00:00:00.000Z', 'v1')); await write(mem('a', '2026-01-02T00:00:00.000Z', 'v2'))
  assert.equal((await db.listOutbox(U)).length, 1)
  await flush(U, remote, () => true); assert.equal(store.get('memories/a').title, 'v2')
})
await t('conflict: newer remote edit wins over older local edit', async () => {
  store.set('memories/a', mem('a', '2026-02-01T00:00:00.000Z', 'remote'))
  await write(mem('a', '2026-01-15T00:00:00.000Z', 'local'))
  const r = await flush(U, remote, () => true)
  assert.equal(r.conflicts, 1); assert.equal((await db.getOne('memories', 'a')).title, 'remote'); assert.equal(store.get('memories/a').title, 'remote')
})
await t('conflict: newer local edit wins over older remote copy', async () => {
  store.set('memories/a', mem('a', '2026-01-01T00:00:00.000Z', 'remote'))
  await write(mem('a', '2026-03-01T00:00:00.000Z', 'local'))
  const r = await flush(U, remote, () => true)
  assert.equal(r.conflicts, 0); assert.equal(store.get('memories/a').title, 'local')
})
await t('delete is sent, but loses to a remote edit made after it', async () => {
  await db.put('memories', mem('d', '2026-01-01T00:00:00.000Z')); store.set('memories/d', mem('d', '2026-01-01T00:00:00.000Z'))
  await db.del('memories', 'd'); await db.enqueue({ col: 'memories', id: 'd', op: 'delete', uid: U })
  await flush(U, remote, () => true); assert.equal(store.has('memories/d'), false)
  store.set('memories/e', mem('e', '2999-01-01T00:00:00.000Z', 'edited later'))
  await db.enqueue({ col: 'memories', id: 'e', op: 'delete', uid: U })
  const r = await flush(U, remote, () => true); assert.equal(r.conflicts, 1); assert.equal((await db.getOne('memories', 'e')).title, 'edited later')
})
await t('a failed remote call keeps operations for retry', async () => {
  await write(mem('a', '2026-01-01T00:00:00.000Z'))
  const bad = { ...remote, get: async () => { throw new Error('network') } }
  const r = await flush(U, bad, () => true); assert.ok(r.error); assert.equal((await db.listOutbox(U)).length, 1)
})
await t('applyRemote does not overwrite documents with pending local changes', async () => {
  await write(mem('p', '2026-04-01T00:00:00.000Z', 'mine'))
  await applyRemote('memories', U, [mem('p', '2026-05-01T00:00:00.000Z', 'theirs'), mem('q', '2026-05-01T00:00:00.000Z')], { fromCache: false, changes: [] }, true)
  assert.equal((await db.getOne('memories', 'p')).title, 'mine'); assert.ok(await db.getOne('memories', 'q'))
  await applyRemote('memories', U, [], { fromCache: false, changes: [] }, true) // q deleted remotely, p still pending
  assert.equal(await db.getOne('memories', 'q'), undefined); assert.ok(await db.getOne('memories', 'p'))
})
console.log('all sync tests passed')
