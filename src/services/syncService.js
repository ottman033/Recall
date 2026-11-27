// Sync engine. Pure logic over localDb plus an injected `remote` adapter
// (get/set/remove), so it can be tested without Firebase.
//
// Strategy:
//  - Local writes go to IndexedDB first and add one outbox entry per document.
//  - flush() replays the outbox when online. Ids are client-generated and writes are
//    setDoc, so a retry overwrites instead of creating a duplicate.
//  - Conflicts are resolved per document, last writer wins by `updatedAt`:
//    if the remote copy is newer than ours, the remote copy wins and our edit is dropped
//    (counted as a conflict). A local delete loses to a remote edit made after the delete.
//  - applyRemote() never overwrites a document that still has a pending local operation.
import * as db from './localDb.js'

const stamp = (x) => x?.updatedAt || x?.createdAt || ''

export async function flush(uid, remote, isOnline = () => navigator.onLine) {
  if (!isOnline()) return { skipped: true, synced: 0, conflicts: 0, error: null }
  let synced = 0, conflicts = 0
  for (const op of await db.listOutbox(uid)) {
    try {
      const theirs = await remote.get(op.col, op.id)
      if (op.op === 'put') {
        const mine = await db.getOne(op.col, op.id)
        if (!mine) { await db.removeOutbox(op.key, op.rev); continue }
        if (theirs && stamp(theirs) > stamp(mine)) { await db.put(op.col, theirs); conflicts++ }
        else { await remote.set(op.col, mine); synced++ }
      } else if (theirs && stamp(theirs) > new Date(op.at).toISOString()) {
        await db.put(op.col, theirs); conflicts++ // edited elsewhere after we deleted: keep it
      } else {
        if (theirs) await remote.remove(op.col, op.id)
        synced++
      }
      await db.removeOutbox(op.key, op.rev)
    } catch (error) {
      return { synced, conflicts, error } // keep remaining operations and retry later
    }
  }
  return { synced, conflicts, error: null }
}

/**
 * Applies a Firestore snapshot to IndexedDB.
 * first=true: full reconcile (also removes local documents that no longer exist remotely).
 * first=false: only the incremental changes in info.changes.
 */
export async function applyRemote(col, uid, rows, info, first) {
  if (info?.fromCache) return
  const pending = new Set((await db.listOutbox(uid)).filter((o) => o.col === col).map((o) => o.id))
  if (first) {
    const ids = new Set(rows.map((r) => r.id))
    for (const l of await db.getAll(col, uid)) if (!pending.has(l.id) && !ids.has(l.id)) await db.del(col, l.id)
    for (const r of rows) if (!pending.has(r.id)) await db.put(col, r)
    return
  }
  for (const c of info.changes) {
    if (pending.has(c.doc.id)) continue
    if (c.type === 'removed') await db.del(col, c.doc.id)
    else await db.put(col, c.doc)
  }
}
