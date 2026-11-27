import { useState } from 'react'
import { Cloud, Loader2, Check, X } from 'lucide-react'
import { runOperation } from '../../services/ai'
import { useAI } from '../../context/AIContext'
import { SourceBadge } from '../ai/AIPanel'

// Extract tasks from a saved memory with AI; the user accepts or rejects each suggestion.
export default function TaskSuggestions({ memories, onAccept }) {
  const ai = useAI()
  const [memoryId, setMemoryId] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState(null)
  const [res, setRes] = useState(null) // { memory, data, source, picked }

  const run = async () => {
    const memory = memories.find((m) => m.id === memoryId)
    if (!memory) return
    setBusy(true); setErr(null); setRes(null)
    try {
      const { data, source } = await runOperation('tasks', memory)
      setRes({ memory, data, source, picked: data.map((_, i) => i) })
    } catch (e) { setErr(e.message) } finally { setBusy(false) }
  }
  const toggle = (i) => setRes((r) => ({ ...r, picked: r.picked.includes(i) ? r.picked.filter((x) => x !== i) : [...r.picked, i] }))
  const accept = () => { onAccept(res.picked.map((i) => res.data[i]), res.memory.id); setRes(null) }

  return (
    <section className="card space-y-3 p-5">
      <h2 className="flex items-center gap-2 font-semibold"><Cloud size={16} className="text-accent-400" /> Extract tasks from a memory</h2>
      <div className="flex flex-wrap gap-2">
        <select className="input min-w-52 flex-1" value={memoryId} onChange={(e) => setMemoryId(e.target.value)} aria-label="Memory to analyze">
          <option value="">Choose a memory</option>{memories.filter((m) => !m.isArchived).map((m) => <option key={m.id} value={m.id}>{m.title}</option>)}
        </select>
        <button className="btn-primary" disabled={!ai.configured || !memoryId || busy} onClick={run} title={ai.configured ? 'Runs in the cloud' : 'Configure Firebase to use AI'}>
          {busy ? <Loader2 size={16} className="animate-spin" /> : <Cloud size={16} />} Extract with AI
        </button>
      </div>
      {!ai.configured && <p className="text-xs text-amber-300">AI is unavailable until Firebase is configured.</p>}
      {err && <p role="alert" className="text-sm text-red-300">{err}</p>}
      {res && (
        <div className="space-y-3 rounded-xl bg-ink-800 p-4">
          <div className="flex items-center justify-between"><span className="text-sm font-medium">Suggested from "{res.memory.title}"</span><SourceBadge source={res.source} /></div>
          {res.data.length === 0 ? <p className="text-sm text-white/60">No tasks found in this memory.</p> : (
            <ul className="space-y-2">{res.data.map((t, i) => (
              <li key={i} className="flex items-start gap-2 text-sm">
                <input type="checkbox" className="mt-1" checked={res.picked.includes(i)} onChange={() => toggle(i)} aria-label={`Accept ${t.title}`} />
                <span><b>{t.title}</b> <span className="text-xs text-white/60">{t.priority}{t.dueDate ? ` · due ${t.dueDate}` : ''}</span>{t.description && <span className="block text-xs text-white/60">{t.description}</span>}</span>
              </li>))}</ul>
          )}
          <div className="flex justify-end gap-2">
            <button className="btn-ghost !px-3 !py-1.5 text-xs" onClick={() => setRes(null)}><X size={14} /> Reject all</button>
            {res.data.length > 0 && <button className="btn-primary !px-3 !py-1.5 text-xs" disabled={!res.picked.length} onClick={accept}><Check size={14} /> Add {res.picked.length} selected</button>}
          </div>
        </div>
      )}
    </section>
  )
}
