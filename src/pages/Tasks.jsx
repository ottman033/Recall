import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Plus, Circle, CheckCircle2, Pencil, Trash2, AlarmClock, ListChecks } from 'lucide-react'
import { useMemories } from '../context/MemoryContext'
import { bucket, sortTasks, dueKey } from '../services/taskService'
import { fmtDate } from '../utils/format'
import Modal from '../components/common/Modal'
import EmptyState from '../components/common/EmptyState'
import TaskForm from '../components/tasks/TaskForm'
import TaskSuggestions from '../components/tasks/TaskSuggestions'

const SECTIONS = [['overdue', 'Overdue'], ['today', 'Due today'], ['upcoming', 'Upcoming'], ['nodate', 'No due date'], ['done', 'Completed']]
const TABS = [['all', 'All', null], ['overdue', 'Overdue', ['overdue']], ['upcoming', 'Upcoming', ['today', 'upcoming']], ['done', 'Completed', ['done']]]
const PRI = { high: 'bg-red-500/15 text-red-300', medium: 'bg-amber-500/15 text-amber-300', low: 'bg-white/10 text-white/60' }

export default function Tasks() {
  const { tasks, memories, addTask, addTasks, updateTask, deleteTask } = useMemories()
  const [tab, setTab] = useState('all')
  const [editing, setEditing] = useState(null) // task, or 'new'
  const [confirm, setConfirm] = useState(null)

  const groups = useMemo(() => {
    const g = Object.fromEntries(SECTIONS.map(([k]) => [k, []]))
    tasks.forEach((t) => g[bucket(t)].push(t))
    Object.values(g).forEach((l) => l.sort(sortTasks))
    return g
  }, [tasks])
  const visible = TABS.find(([k]) => k === tab)[2]
  const memoryOf = (id) => memories.find((m) => m.id === id)

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold tracking-tight">Tasks & Reminders</h1>
        <button className="btn-primary" onClick={() => setEditing('new')}><Plus size={16} /> New task</button>
      </div>
      <TaskSuggestions memories={memories} onAccept={addTasks} />

      <div className="flex flex-wrap gap-2" role="tablist">
        {TABS.map(([k, label, keys]) => {
          const n = keys ? keys.reduce((s, b) => s + groups[b].length, 0) : tasks.length
          return <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className={`rounded-full px-3.5 py-1.5 text-sm ${tab === k ? 'bg-accent-600/30 text-white' : 'text-white/60 hover:bg-white/5'}`}>{label} <span className="text-white/40">{n}</span></button>
        })}
      </div>

      {tasks.length === 0 ? <EmptyState icon={ListChecks} title="No tasks yet" text="Add one yourself, or extract tasks from a memory with AI." action={<button className="btn-primary" onClick={() => setEditing('new')}>New task</button>} /> :
        SECTIONS.filter(([k]) => (!visible || visible.includes(k)) && groups[k].length).map(([k, label]) => (
          <section key={k}>
            <h2 className={`mb-2 flex items-center gap-2 text-sm font-semibold ${k === 'overdue' ? 'text-red-300' : 'text-white/60'}`}>{k === 'overdue' && <AlarmClock size={14} />}{label} · {groups[k].length}</h2>
            <ul className="space-y-2">{groups[k].map((t) => {
              const src = t.sourceMemoryId && memoryOf(t.sourceMemoryId)
              return (
                <li key={t.id} className="card flex items-start gap-3 p-4">
                  <button onClick={() => updateTask(t.id, { completed: !t.completed })} aria-label={t.completed ? 'Mark as not done' : 'Mark as done'} className="mt-0.5 text-accent-400">{t.completed ? <CheckCircle2 size={20} /> : <Circle size={20} />}</button>
                  <div className="min-w-0 flex-1">
                    <p className={`font-medium ${t.completed ? 'text-white/40 line-through' : ''}`}>{t.title}</p>
                    {t.description && <p className="mt-0.5 text-sm text-white/60">{t.description}</p>}
                    <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
                      <span className={`rounded-full px-2 py-0.5 ${PRI[t.priority]}`}>{t.priority}</span>
                      {dueKey(t) && <span className={k === 'overdue' ? 'text-red-300' : 'text-white/60'}>Due {fmtDate(dueKey(t))}</span>}
                      {src && <Link to={`/memories/${src.id}/edit`} className="text-accent-400 hover:underline">From: {src.title}</Link>}
                    </div>
                  </div>
                  <button onClick={() => setEditing(t)} aria-label="Edit task" className="rounded-lg p-1.5 text-white/40 hover:bg-white/10"><Pencil size={16} /></button>
                  <button onClick={() => setConfirm(t)} aria-label="Delete task" className="rounded-lg p-1.5 text-white/40 hover:bg-white/10"><Trash2 size={16} /></button>
                </li>)
            })}</ul>
          </section>))}
      {tasks.length > 0 && visible && visible.every((b) => !groups[b].length) && <p className="text-sm text-white/60">Nothing in this view.</p>}

      {editing && (
        <Modal title={editing === 'new' ? 'New task' : 'Edit task'} onClose={() => setEditing(null)}>
          <TaskForm initial={editing === 'new' ? null : editing} onCancel={() => setEditing(null)} onSave={(data) => { editing === 'new' ? addTask(data) : updateTask(editing.id, data); setEditing(null) }} />
        </Modal>
      )}
      {confirm && (
        <Modal title="Delete this task?" onClose={() => setConfirm(null)}>
          <p className="text-sm text-white/60">"{confirm.title}" will be deleted.</p>
          <div className="mt-5 flex justify-end gap-2">
            <button className="btn-ghost" onClick={() => setConfirm(null)}>Cancel</button>
            <button className="btn bg-red-600 text-white hover:bg-red-500" onClick={() => { deleteTask(confirm.id); setConfirm(null) }}>Delete task</button>
          </div>
        </Modal>
      )}
    </div>
  )
}
