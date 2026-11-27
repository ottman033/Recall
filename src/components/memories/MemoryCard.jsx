import { Star, Pin, Archive, ArchiveRestore, Pencil, Trash2 } from 'lucide-react'
import { Link } from 'react-router-dom'
import { timeAgo } from '../../utils/format'

export default function MemoryCard({ memory: m, onOpen, onToggle, onDelete }) {
  const Btn = ({ onClick, label, active, children }) => (
    <button onClick={onClick} aria-label={label} title={label} className={`rounded-lg p-1.5 transition-colors hover:bg-white/10 ${active ? 'text-accent-400' : 'text-white/40'}`}>{children}</button>
  )
  return (
    <article className="card flex flex-col gap-3 p-5 transition-colors hover:border-accent-500/40">
      <div className="flex items-start justify-between gap-2">
        <button onClick={() => onOpen(m)} className="text-left">
          <h3 className="font-semibold leading-snug">{m.isPinned && <Pin size={13} className="mr-1.5 inline text-accent-400" />}{m.title}</h3>
        </button>
        <span className="shrink-0 rounded-full bg-accent-600/20 px-2.5 py-0.5 text-xs text-accent-400">{m.category}</span>
      </div>
      <p className="line-clamp-3 text-sm text-white/60">{m.summary || m.content}</p>
      <div className="flex flex-wrap gap-1.5">{m.tags.map((t) => <span key={t} className="rounded-md bg-white/5 px-2 py-0.5 text-xs text-white/60">#{t}</span>)}</div>
      <div className="mt-auto flex items-center justify-between pt-1">
        <span className="text-xs text-white/40">Updated {timeAgo(m.updatedAt)}</span>
        <div className="flex">
          <Btn label={m.isFavorite ? 'Remove favorite' : 'Favorite'} active={m.isFavorite} onClick={() => onToggle(m.id, 'isFavorite')}><Star size={16} fill={m.isFavorite ? 'currentColor' : 'none'} /></Btn>
          <Btn label={m.isPinned ? 'Unpin' : 'Pin'} active={m.isPinned} onClick={() => onToggle(m.id, 'isPinned')}><Pin size={16} /></Btn>
          <Btn label={m.isArchived ? 'Restore' : 'Archive'} onClick={() => onToggle(m.id, 'isArchived')}>{m.isArchived ? <ArchiveRestore size={16} /> : <Archive size={16} />}</Btn>
          <Link to={`/memories/${m.id}/edit`} aria-label="Edit" title="Edit" className="rounded-lg p-1.5 text-white/40 hover:bg-white/10"><Pencil size={16} /></Link>
          <Btn label="Delete" onClick={() => onDelete(m)}><Trash2 size={16} /></Btn>
        </div>
      </div>
    </article>
  )
}
