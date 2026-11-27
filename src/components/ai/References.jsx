import { Link } from 'react-router-dom'
import { FileText } from 'lucide-react'

// Shows exactly which memories were sent to the AI, numbered like the [n] citations in the answer.
export default function References({ items, cited = [] }) {
  if (!items?.length) return null
  const citedIds = new Set(cited.map((m) => m.id))
  return (
    <div className="mt-3 border-t border-white/10 pt-3">
      <p className="mb-2 text-xs text-white/40">Memories sent to the AI (highlighted: cited in the answer)</p>
      <ul className="flex flex-wrap gap-2">
        {items.map((m, i) => (
          <li key={m.id}>
            <Link to={`/memories/${m.id}/edit`} className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs hover:bg-white/5 ${citedIds.has(m.id) ? 'border-accent-500/60 text-accent-400' : 'border-white/10 text-white/60'}`}>
              <FileText size={12} /> [{i + 1}] {m.title}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  )
}
