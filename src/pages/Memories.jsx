import { useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Plus, Search, Brain, Star, Archive, Pencil } from 'lucide-react'
import { useMemories } from '../context/MemoryContext'
import MemoryCard from '../components/memories/MemoryCard'
import Modal from '../components/common/Modal'
import EmptyState from '../components/common/EmptyState'
import { CATEGORIES } from '../utils/sampleData'
import { fmtDate } from '../utils/format'

const TITLES = { all: 'My Memories', favorites: 'Favorites', archive: 'Archived Memories' }

export default function Memories({ view }) {
  const { memories, toggle, deleteMemory } = useMemories()
  const [params, setParams] = useSearchParams()
  const q = params.get('q') || ''
  const [category, setCategory] = useState('')
  const [tag, setTag] = useState('')
  const [open, setOpen] = useState(null)
  const [confirm, setConfirm] = useState(null)

  const base = useMemo(() => memories.filter((m) => (view === 'archive' ? m.isArchived : !m.isArchived && (view !== 'favorites' || m.isFavorite))), [memories, view])
  const tags = useMemo(() => [...new Set(base.flatMap((m) => m.tags))].sort(), [base])
  const list = useMemo(() => {
    const s = q.trim().toLowerCase()
    return base
      .filter((m) => !category || m.category === category)
      .filter((m) => !tag || m.tags.includes(tag))
      .filter((m) => !s || [m.title, m.content, m.category, ...m.tags].some((f) => f.toLowerCase().includes(s)))
      .sort((a, b) => Number(b.isPinned) - Number(a.isPinned) || new Date(b.updatedAt) - new Date(a.updatedAt))
  }, [base, q, category, tag])

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold tracking-tight">{TITLES[view]}</h1>
        <Link to="/memories/new" className="btn-primary"><Plus size={16} /> New memory</Link>
      </div>
      <div className="flex flex-wrap gap-3">
        <div className="relative min-w-56 flex-1">
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-white/40" />
          <input className="input pl-10" placeholder="Search title, content, category or tag" value={q} aria-label="Search" onChange={(e) => setParams(e.target.value ? { q: e.target.value } : {})} />
        </div>
        <select className="input w-auto" value={category} onChange={(e) => setCategory(e.target.value)} aria-label="Filter by category">
          <option value="">All categories</option>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}
        </select>
        <select className="input w-auto" value={tag} onChange={(e) => setTag(e.target.value)} aria-label="Filter by tag">
          <option value="">All tags</option>{tags.map((t) => <option key={t} value={t}>#{t}</option>)}
        </select>
      </div>

      {list.length === 0 ? (
        <EmptyState icon={view === 'favorites' ? Star : view === 'archive' ? Archive : Brain}
          title={base.length ? 'No memories match your filters' : 'Nothing here yet'}
          text={base.length ? 'Try a different search or clear the filters.' : view === 'all' ? 'Save your first memory to get started.' : 'Memories you add here will show up on this page.'}
          action={view === 'all' && !base.length && <Link to="/memories/new" className="btn-primary">Create a memory</Link>} />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {list.map((m) => <MemoryCard key={m.id} memory={m} onOpen={setOpen} onToggle={toggle} onDelete={setConfirm} />)}
        </div>
      )}

      {open && (
        <Modal title={open.title} onClose={() => setOpen(null)}>
          <p className="mb-3 text-xs text-white/40">{open.category} · Created {fmtDate(open.createdAt)} · Updated {fmtDate(open.updatedAt)}</p>
          {open.summary && <p className="mb-3 rounded-xl bg-accent-600/10 p-3 text-sm text-accent-400">{open.summary}</p>}
          <p className="whitespace-pre-wrap text-sm leading-relaxed text-white/80">{open.content}</p>
          <div className="mt-4 flex flex-wrap gap-1.5">{open.tags.map((t) => <span key={t} className="rounded-md bg-white/5 px-2 py-0.5 text-xs text-white/60">#{t}</span>)}</div>
          <Link to={`/memories/${open.id}/edit`} className="btn-ghost mt-5"><Pencil size={14} /> Edit</Link>
        </Modal>
      )}
      {confirm && (
        <Modal title="Delete this memory?" onClose={() => setConfirm(null)}>
          <p className="text-sm text-white/60">"{confirm.title}" will be permanently deleted.</p>
          <div className="mt-5 flex justify-end gap-2">
            <button className="btn-ghost" onClick={() => setConfirm(null)}>Cancel</button>
            <button className="btn bg-red-600 text-white hover:bg-red-500" onClick={() => { deleteMemory(confirm.id); setConfirm(null) }}>Delete memory</button>
          </div>
        </Modal>
      )}
    </div>
  )
}
