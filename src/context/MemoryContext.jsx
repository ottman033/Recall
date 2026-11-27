import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import * as db from '../services/localDb'
import { flush, applyRemote } from '../services/syncService'
import { loadLocal, newId, remote, subscribeMemories, subscribeTasks } from '../services/memoryService'
import { useAuth } from './AuthContext'

const Ctx = createContext(null)
export const useMemories = () => useContext(Ctx)

// IndexedDB is the source of truth for the UI. When signed in, every write also adds an
// outbox entry that syncService replays to Firestore; Firestore snapshots are merged back in.
export function MemoryProvider({ children }) {
  const { user, logout } = useAuth()
  const uid = user?.uid
  const cloud = Boolean(uid)
  const owner = uid || 'local'

  const [memories, setMemories] = useState([])
  const [tasks, setTasks] = useState([])
  const [ready, setReady] = useState(false)
  const [snapReady, setSnapReady] = useState(false)
  const [error, setError] = useState(null)
  const [activity, setActivity] = useState([])
  const [gaveUp, setGaveUp] = useState(false)
  const [online, setOnline] = useState(() => navigator.onLine)
  const [sync, setSync] = useState({ pending: 0, syncing: false, lastSync: null, conflicts: 0, error: null })

  const data = useRef({ memories, tasks }); data.current = { memories, tasks }
  const flags = useRef({}); flags.current = { snapReady, online, cloud }
  const running = useRef(false), again = useRef(false)
  const stamp = () => new Date().toISOString()
  const log = (text) => setActivity((a) => [{ id: newId(), text, at: stamp() }, ...a].slice(0, 20))

  const refreshPending = useCallback(async () => {
    const pending = cloud ? (await db.listOutbox(owner)).length : 0
    setSync((s) => ({ ...s, pending }))
  }, [cloud, owner])

  const reload = useCallback(async () => {
    const [m, t] = await Promise.all([db.getAll('memories', owner), db.getAll('tasks', owner)])
    setMemories(m); setTasks(t); await refreshPending()
  }, [owner, refreshPending])

  // Initial load; first local run is seeded from the old localStorage copy or sample data.
  useEffect(() => {
    let off = false
    setReady(false)
    ;(async () => {
      if (!cloud && !(await db.getMeta('seeded'))) {
        const seed = loadLocal()
        await db.putMany('memories', seed.memories.map((m) => ({ ...m, userId: 'local' })))
        await db.putMany('tasks', seed.tasks.map((t) => ({ ...t, userId: 'local' })))
        await db.setMeta('seeded', true)
      }
      await reload()
    })().catch((e) => { console.error(e); setError('This browser blocked local storage, so changes cannot be saved offline.') })
      .finally(() => !off && setReady(true))
    return () => { off = true }
  }, [owner, cloud, reload])

  useEffect(() => {
    setGaveUp(false)
    const t = setTimeout(() => setGaveUp(true), 8000)
    return () => clearTimeout(t)
  }, [uid])

  useEffect(() => {
    const on = () => setOnline(true), offl = () => setOnline(false)
    window.addEventListener('online', on); window.addEventListener('offline', offl)
    return () => { window.removeEventListener('online', on); window.removeEventListener('offline', offl) }
  }, [])

  const runFlush = useCallback(async () => {
    const f = flags.current
    if (!f.cloud || !f.snapReady || !f.online) return
    if (running.current) { again.current = true; return }
    running.current = true
    setSync((s) => ({ ...s, syncing: true }))
    try {
      do {
        again.current = false
        const r = await flush(uid, remote)
        await reload()
        if (!r.skipped) setSync((s) => ({ ...s, conflicts: s.conflicts + r.conflicts, error: r.error ? 'Some changes could not be synced yet. They are saved on this device.' : null, lastSync: r.error ? s.lastSync : Date.now() }))
        if (r.error) { console.error(r.error); break }
      } while (again.current)
    } finally { running.current = false; setSync((s) => ({ ...s, syncing: false })) }
  }, [uid, reload])

  // Firestore -> IndexedDB. The first snapshot reconciles; later ones apply incremental changes.
  useEffect(() => {
    setSnapReady(false)
    if (!uid) return
    setError(null)
    const first = { memories: true, tasks: true }, got = { memories: false, tasks: false }
    const handle = (col) => async (rows, info) => {
      if (info.fromCache) return
      try {
        await applyRemote(col, uid, rows, info, first[col])
        first[col] = false; got[col] = true
        await reload()
        if (got.memories && got.tasks) setSnapReady(true)
      } catch (e) { console.error(e) }
    }
    const onErr = (e) => setError(e.code === 'permission-denied' ? 'Firestore denied access. Check your security rules and App Check setup.' : 'Could not reach Firestore. Your changes are saved on this device.')
    const a = subscribeMemories(uid, handle('memories'), onErr)
    const b = subscribeTasks(uid, handle('tasks'), onErr)
    return () => { a(); b() }
  }, [uid, reload])

  useEffect(() => { if (cloud && snapReady && online) runFlush() }, [cloud, snapReady, online, runFlush])

  // Optimistic UI update, then IndexedDB, then outbox.
  const persist = useCallback(async (col, rec) => {
    try {
      await db.put(col, rec)
      if (cloud) await db.enqueue({ col, id: rec.id, op: 'put', uid })
      await refreshPending(); runFlush()
    } catch (e) { console.error(e); setError('Could not save on this device.') }
  }, [cloud, uid, refreshPending, runFlush])

  const addMemory = useCallback((input) => {
    const now = stamp()
    const m = { summary: '', tags: [], isFavorite: false, isArchived: false, isPinned: false, ...input, id: input.id || newId(), userId: owner, createdAt: now, updatedAt: now }
    setMemories((x) => [m, ...x]); persist('memories', m); log(`Created "${m.title}"`)
    return m
  }, [owner, persist])

  const updateMemory = useCallback((id, patch, note) => {
    const cur = data.current.memories.find((m) => m.id === id)
    if (!cur) return
    const next = { ...cur, ...patch, updatedAt: stamp() }
    setMemories((x) => x.map((m) => (m.id === id ? next : m))); persist('memories', next)
    if (note) log(note)
  }, [persist])

  const toggle = useCallback((id, field) => {
    const m = data.current.memories.find((x) => x.id === id)
    if (m) updateMemory(id, { [field]: !m[field] })
  }, [updateMemory])

  const deleteMemory = useCallback(async (id) => {
    const m = data.current.memories.find((x) => x.id === id)
    setMemories((x) => x.filter((y) => y.id !== id)); log(`Deleted "${m?.title}"`)
    try {
      await db.del('memories', id)
      if (cloud) await db.enqueue({ col: 'memories', id, op: 'delete', uid })
      await refreshPending(); runFlush()
    } catch (e) { console.error(e); setError('Could not delete on this device.') }
  }, [cloud, uid, refreshPending, runFlush])

  const addTasks = useCallback((list, sourceMemoryId) => {
    const now = stamp()
    const rows = list.map((t) => ({ description: '', priority: 'medium', dueDate: null, ...t, id: newId(), userId: owner, completed: false, sourceMemoryId: sourceMemoryId || null, createdAt: now, updatedAt: now }))
    setTasks((x) => [...rows, ...x]); rows.forEach((r) => persist('tasks', r))
    if (rows.length) log(`Added ${rows.length} task${rows.length > 1 ? 's' : ''} from AI`)
  }, [owner, persist])

  const addTask = useCallback((input) => {
    const now = stamp()
    const t = { description: '', priority: 'medium', dueDate: null, sourceMemoryId: null, ...input, id: newId(), userId: owner, completed: false, createdAt: now, updatedAt: now }
    setTasks((x) => [t, ...x]); persist('tasks', t); log(`Added task "${t.title}"`)
  }, [owner, persist])

  const updateTask = useCallback((id, patch) => {
    const cur = data.current.tasks.find((t) => t.id === id)
    if (!cur) return
    const next = { ...cur, ...patch, updatedAt: stamp() }
    setTasks((x) => x.map((t) => (t.id === id ? next : t))); persist('tasks', next)
    if (patch.completed !== undefined) log(`${patch.completed ? 'Completed' : 'Reopened'} "${cur.title}"`)
  }, [persist])

  const deleteTask = useCallback(async (id) => {
    setTasks((x) => x.filter((t) => t.id !== id))
    try {
      await db.del('tasks', id)
      if (cloud) await db.enqueue({ col: 'tasks', id, op: 'delete', uid })
      await refreshPending(); runFlush()
    } catch (e) { console.error(e); setError('Could not delete on this device.') }
  }, [cloud, uid, refreshPending, runFlush])

  const signOut = useCallback(async () => {
    if (!uid) return
    const pending = (await db.listOutbox(uid)).length
    if (pending && !window.confirm(`${pending} change${pending > 1 ? 's have' : ' has'} not synced yet and will be lost if you sign out. Sign out anyway?`)) return
    await logout()
    await db.clearOwner(uid).catch(console.error)
  }, [uid, logout])

  const loading = !ready || (cloud && online && !snapReady && !error && !gaveUp && memories.length === 0)
  const value = useMemo(() => ({ memories, tasks, activity, loading, error, cloud, online, sync, syncNow: runFlush, signOut, addMemory, addTasks, addTask, updateTask, deleteTask, updateMemory, deleteMemory, toggle }),
    [memories, tasks, activity, loading, error, cloud, online, sync, runFlush, signOut, addMemory, addTasks, addTask, updateTask, deleteTask, updateMemory, deleteMemory, toggle])
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}
