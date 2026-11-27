import { useState } from 'react'
import { PRIORITIES, validateTask } from '../../services/taskService'

export default function TaskForm({ initial, onSave, onCancel }) {
  const [f, setF] = useState({ title: initial?.title || '', description: initial?.description || '', priority: initial?.priority || 'medium', dueDate: initial?.dueDate ? initial.dueDate.slice(0, 10) : '' })
  const [errors, setErrors] = useState({})
  const submit = (e) => {
    e.preventDefault()
    const errs = validateTask(f); setErrors(errs)
    if (!Object.keys(errs).length) onSave({ ...f, title: f.title.trim(), description: f.description.trim(), dueDate: f.dueDate || null })
  }
  return (
    <form onSubmit={submit} className="space-y-3">
      <div>
        <input className="input" placeholder="Task title" aria-label="Task title" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} autoFocus />
        {errors.title && <p className="mt-1 text-xs text-red-400">{errors.title}</p>}
      </div>
      <textarea className="input" rows={2} placeholder="Description (optional)" aria-label="Description" value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} />
      <div className="grid gap-3 sm:grid-cols-2">
        <select className="input" aria-label="Priority" value={f.priority} onChange={(e) => setF({ ...f, priority: e.target.value })}>{PRIORITIES.map((p) => <option key={p} value={p}>{p[0].toUpperCase() + p.slice(1)} priority</option>)}</select>
        <input type="date" className="input" aria-label="Due date" value={f.dueDate} onChange={(e) => setF({ ...f, dueDate: e.target.value })} />
      </div>
      <div className="flex justify-end gap-2">
        <button type="button" className="btn-ghost" onClick={onCancel}>Cancel</button>
        <button className="btn-primary">{initial ? 'Save task' : 'Add task'}</button>
      </div>
    </form>
  )
}
