// IndexedDB: the on-device source of truth for the UI. Firestore is only a remote copy,
// reached through the outbox in syncService.js. Records carry `userId` (a uid or 'local').
const NAME = 'recall'
let dbp

function open() {
  return (dbp ||= new Promise((resolve, reject) => {
    const r = indexedDB.open(NAME, 1)
    r.onupgradeneeded = () => {
      const d = r.result
      for (const s of ['memories', 'tasks']) d.createObjectStore(s, { keyPath: 'id' }).createIndex('userId', 'userId')
      d.createObjectStore('outbox', { keyPath: 'key' }).createIndex('uid', 'uid')
      d.createObjectStore('meta', { keyPath: 'key' })
    }
    r.onsuccess = () => resolve(r.result)
    r.onerror = () => reject(r.error)
  }))
}
const wrap = (req) => new Promise((res, rej) => { req.onsuccess = () => res(req.result); req.onerror = () => rej(req.error) })
async function store(name, mode = 'readonly') { return (await open()).transaction(name, mode).objectStore(name) }

export const getAll = async (s, uid) => wrap((await store(s)).index('userId').getAll(uid))
export const getOne = async (s, id) => wrap((await store(s)).get(id))
export const put = async (s, v) => wrap((await store(s, 'readwrite')).put(v))
export const del = async (s, id) => wrap((await store(s, 'readwrite')).delete(id))
export async function putMany(s, list) {
  const tx = (await open()).transaction(s, 'readwrite')
  list.forEach((v) => tx.objectStore(s).put(v))
  return new Promise((res, rej) => { tx.oncomplete = res; tx.onerror = () => rej(tx.error) })
}

// Outbox: one pending operation per document (later edits replace earlier ones).
// `rev` identifies the operation so a finished flush never removes a newer edit.
export const enqueue = async (op) => wrap((await store('outbox', 'readwrite')).put({ ...op, key: `${op.col}/${op.id}`, rev: (globalThis.crypto?.randomUUID?.() ?? `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`), at: Date.now() }))
export const listOutbox = async (uid) => (await wrap((await store('outbox')).index('uid').getAll(uid))).sort((a, b) => a.at - b.at)
export async function removeOutbox(key, rev) {
  const st = await store('outbox', 'readwrite')
  const cur = await wrap(st.get(key))
  if (cur && cur.rev === rev) await wrap(st.delete(key))
}

export const getMeta = async (key) => (await wrap((await store('meta')).get(key)))?.value
export const setMeta = async (key, value) => wrap((await store('meta', 'readwrite')).put({ key, value }))

// Removes everything stored for one user on this device (used on sign-out).
export async function clearOwner(uid) {
  const d = await open()
  const done = (tx) => new Promise((res, rej) => { tx.oncomplete = res; tx.onerror = () => rej(tx.error) })
  for (const s of ['memories', 'tasks']) {
    const keys = await wrap(d.transaction(s).objectStore(s).index('userId').getAllKeys(uid))
    const tx = d.transaction(s, 'readwrite'); keys.forEach((k) => tx.objectStore(s).delete(k)); await done(tx)
  }
  const tx = d.transaction(['outbox', 'meta'], 'readwrite')
  for (const o of await listOutbox(uid)) tx.objectStore('outbox').delete(o.key)
  tx.objectStore('meta').delete(`chat:${uid}`)
  await done(tx)
}
