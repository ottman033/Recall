import { useRef, useState } from 'react'
import { useNavigate, useParams, Link } from 'react-router-dom'
import { ArrowLeft, X } from 'lucide-react'
import { useMemories } from '../context/MemoryContext'
import { validateMemory } from '../services/memoryService'
import { CATEGORIES } from '../utils/sampleData'
import { newId } from '../services/memoryService'
import AIPanel from '../components/ai/AIPanel'

export function EditorForm() {
  const { id } = useParams()
  const nav = useNavigate()
  const { memories, addMemory, addTasks, updateMemory } = useMemories()
  const newMemoryId = useRef(newId())
  const [pendingTasks, setPendingTasks] = useState([])
  const existing = memories.find((m) => m.id === id)
  const [f, setF] = useState(() => existing ? { title: existing.title, content: existing.content, category: existing.category, tags: existing.tags, summary: existing.summary || '' } : { title: '', content: '', category: CATEGORIES[0], tags: [], summary: '' })
  const [tagInput, setTagInput] = useState('')
  const [errors, setErrors] = useState({})

  if (id && !existing) return <p className="text-white/60">This memory no longer exists. <Link to="/memories" className="text-accent-400">Back to memories</Link></p>

  const addTag = () => {
    const t = tagInput.trim().toLowerCase().replace(/^#/, '')
    if (t && !f.tags.includes(t)) setF({ ...f, tags: [...f.tags, t] })
    setTagInput('')
  }
  const save = (e) => {
    e.preventDefault()
    const errs = validateMemory(f)
    setErrors(errs)
    if (Object.keys(errs).length) return
    const data = { ...f, title: f.title.trim(), content: f.content.trim() }
    const memoryId = existing ? id : newMemoryId.current
    existing ? updateMemory(id, data, `Edited "${data.title}"`) : addMemory({ ...data, id: memoryId })
    if (pendingTasks.length) addTasks(pendingTasks, memoryId)
    nav('/memories')
  }

  return (
    <form onSubmit={save} className="mx-auto max-w-3xl space-y-5">
      <Link to="/memories" className="inline-flex items-center gap-1.5 text-sm text-white/60 hover:text-white"><ArrowLeft size={16} /> Back</Link>
      <h1 className="text-2xl font-bold tracking-tight">{existing ? 'Edit memory' : 'New memory'}</h1>
      <div>
        <label htmlFor="title" className="mb-1.5 block text-sm font-medium">Title</label>
        <input id="title" className="input" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} placeholder="What should you remember?" />
        {errors.title && <p className="mt-1 text-xs text-red-400">{errors.title}</p>}
      </div>
      <div>
        <label htmlFor="content" className="mb-1.5 block text-sm font-medium">Content</label>
        <textarea id="content" rows={10} className="input resize-y leading-relaxed" value={f.content} onChange={(e) => setF({ ...f, content: e.target.value })} placeholder="Write the details here" />
        {errors.content && <p className="mt-1 text-xs text-red-400">{errors.content}</p>}
      </div>
      <div>
        <label htmlFor="summary" className="mb-1.5 block text-sm font-medium">Summary <span className="font-normal text-white/40">(optional)</span></label>
        <textarea id="summary" rows={2} className="input resize-y" value={f.summary} onChange={(e) => setF({ ...f, summary: e.target.value })} placeholder="Write one, or let AI draft it below" />
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="cat" className="mb-1.5 block text-sm font-medium">Category</label>
          <select id="cat" className="input" value={f.category} onChange={(e) => setF({ ...f, category: e.target.value })}>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select>
        </div>
        <div>
          <label htmlFor="tags" className="mb-1.5 block text-sm font-medium">Tags</label>
          <input id="tags" className="input" value={tagInput} placeholder="Type a tag and press Enter" onChange={(e) => setTagInput(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ',') { e.preventDefault(); addTag() } }} onBlur={addTag} />
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        {f.tags.map((t) => (
          <span key={t} className="inline-flex items-center gap-1 rounded-lg bg-accent-600/20 px-2.5 py-1 text-xs text-accent-400">#{t}
            <button type="button" aria-label={`Remove tag ${t}`} onClick={() => setF({ ...f, tags: f.tags.filter((x) => x !== t) })}><X size={12} /></button></span>
        ))}
      </div>
      <AIPanel form={f} setForm={setF} onAcceptTasks={(t) => setPendingTasks((p) => [...p, ...t])} />
      {pendingTasks.length > 0 && <p className="text-xs text-white/60">{pendingTasks.length} AI task{pendingTasks.length > 1 ? 's' : ''} will be added when you save this memory.</p>}
      <div className="flex justify-end gap-2 pt-2">
        <Link to="/memories" className="btn-ghost">Cancel</Link>
        <button className="btn-primary">{existing ? 'Save changes' : 'Save memory'}</button>
      </div>
    </form>
  )
}

export default function MemoryEditor() {
  const { id } = useParams()
  const { loading } = useMemories()
  if (loading) return <p className="text-sm text-white/60">Loading...</p>
  return <EditorForm key={id || 'new'} />
}
