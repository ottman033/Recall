// Task helpers (no storage here: persistence goes through MemoryContext -> IndexedDB -> sync).
export const PRIORITIES = ['high', 'medium', 'low']
const RANK = { high: 3, medium: 2, low: 1 }

export const todayKey = () => new Date().toLocaleDateString('en-CA') // YYYY-MM-DD in local time
export const dueKey = (t) => (!t.dueDate ? null : t.dueDate.length === 10 ? t.dueDate : new Date(t.dueDate).toLocaleDateString('en-CA'))

export function bucket(t) {
  if (t.completed) return 'done'
  const d = dueKey(t)
  if (!d) return 'nodate'
  const today = todayKey()
  return d < today ? 'overdue' : d === today ? 'today' : 'upcoming'
}

export const sortTasks = (a, b) => (dueKey(a) || '9999').localeCompare(dueKey(b) || '9999') || RANK[b.priority] - RANK[a.priority]

export function validateTask({ title }) {
  const errors = {}
  if (!title?.trim()) errors.title = 'Give the task a name.'
  else if (title.length > 140) errors.title = 'Keep the title under 140 characters.'
  return errors
}
