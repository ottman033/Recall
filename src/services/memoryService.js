// Seed/validation helpers plus the Firestore adapter used by syncService.
import { collection, doc, onSnapshot, query, where, getDoc, setDoc, deleteDoc } from 'firebase/firestore'
import { db } from './firebase'
import { sampleMemories, sampleTasks } from '../utils/sampleData'

// Local mode seed: migrates the Stage 1-3 localStorage copy if present, otherwise sample data.
export function loadLocal() {
  try {
    const raw = localStorage.getItem('recall.local.v1')
    if (raw) return JSON.parse(raw)
  } catch { /* use samples */ }
  return { memories: sampleMemories, tasks: sampleTasks }
}

export function validateMemory({ title, content }) {
  const errors = {}
  if (!title?.trim()) errors.title = 'Add a title so you can find this later.'
  else if (title.length > 120) errors.title = 'Keep the title under 120 characters.'
  if (!content?.trim()) errors.content = 'Write something to remember.'
  return errors
}

export const newId = () => (globalThis.crypto?.randomUUID?.() ?? `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`)

// ---- Firestore ----
const withTimeout = (p, ms = 15000) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error('Firestore request timed out')), ms))])

export const remote = {
  async get(col, id) { const s = await withTimeout(getDoc(doc(db, col, id))); return s.exists() ? { ...s.data(), id: s.id } : null },
  set: (col, rec) => withTimeout(setDoc(doc(db, col, rec.id), JSON.parse(JSON.stringify(rec)))),
  remove: (col, id) => withTimeout(deleteDoc(doc(db, col, id))),
}

function subscribe(col, uid, onData, onError) {
  return onSnapshot(query(collection(db, col), where('userId', '==', uid)), (snap) => {
    const row = (d) => ({ ...d.data(), id: d.id })
    onData(snap.docs.map(row), { fromCache: snap.metadata.fromCache, changes: snap.docChanges().map((c) => ({ type: c.type, doc: row(c.doc) })) })
  }, onError)
}
export const subscribeMemories = (uid, onData, onError) => subscribe('memories', uid, onData, onError)
export const subscribeTasks = (uid, onData, onError) => subscribe('tasks', uid, onData, onError)
