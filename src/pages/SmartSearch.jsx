import { useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Search, Sparkles, Loader2 } from 'lucide-react'
import { useMemories } from '../context/MemoryContext'
import { useAI } from '../context/AIContext'
import { retrieve, queryTerms, snippet, wantsTasks } from '../services/retrieval'
import { answerQuestion } from '../services/ai'
import { SourceBadge } from '../components/ai/AIPanel'
import References from '../components/ai/References'
import EmptyState from '../components/common/EmptyState'

const EXAMPLES = ['Find my notes about Firebase.', 'What did I plan for my university project?', 'Show me everything related to database optimization.', 'What tasks did I mention in my previous meetings?']

export default function SmartSearch() {
  const { memories, tasks, loading } = useMemories()
  const ai = useAI()
  const [params] = useSearchParams()
  const [input, setInput] = useState(params.get('q') || '')
  const [results, setResults] = useState(null)
  const [answer, setAnswer] = useState(null)
  const [error, setError] = useState(null)
  const [busy, setBusy] = useState(false)
  const started = useRef(false)

  const run = async (text, ask) => {
    const q = text.trim()
    if (!q) return
    const found = retrieve(q, memories)
    setResults({ q, found }); setAnswer(null); setError(null)
    if (!ask) return
    if (!found.length && !wantsTasks(q)) return setError('No saved memory matches this question, so there is nothing to base an answer on.')
    ai.prepareDevice?.() // harmless; keeps the on-device model warming for later operations
    setBusy(true)
    try {
      const pending = tasks.filter((t) => !t.completed).slice(0, 10)
      setAnswer(await answerQuestion(q, { memories: found.map((f) => f.memory), tasks: wantsTasks(q) ? pending : [] }))
    } catch (e) { setError(e.message) } finally { setBusy(false) }
  }

  // Arriving from the dashboard box: /search?q=...&ask=1
  useEffect(() => {
    const q = params.get('q')
    if (loading || started.current || !q) return
    started.current = true
    run(q, params.get('ask') === '1')
  }, [loading]) // eslint-disable-line

  const terms = results ? queryTerms(results.q) : []
  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Smart Search</h1>
        <p className="text-sm text-white/60">Search runs on this device. "Ask AI" sends only the best matches to cloud AI for a grounded answer.</p>
      </div>
      <form className="card flex flex-wrap items-center gap-3 p-3 pl-5" onSubmit={(e) => { e.preventDefault(); run(input, false) }}>
        <Search size={18} className="text-white/40" />
        <input className="min-w-0 flex-1 bg-transparent py-2 placeholder:text-white/40 focus:outline-none" placeholder="Ask a question or search by title, content, category or tag" value={input} onChange={(e) => setInput(e.target.value)} aria-label="Search query" />
        <button className="btn-ghost" type="submit">Search</button>
        <button type="button" className="btn-primary" disabled={!ai.configured || busy || !input.trim()} onClick={() => run(input, true)} title={ai.configured ? '' : 'Configure Firebase to use AI'}>
          {busy ? <Loader2 size={16} className="animate-spin" /> : <Sparkles size={16} />} Ask AI
        </button>
      </form>
      <div className="flex flex-wrap gap-2">
        {EXAMPLES.map((x) => <button key={x} className="rounded-full border border-white/10 px-3 py-1.5 text-xs text-white/60 hover:bg-white/5" onClick={() => { setInput(x); run(x, false) }}>{x}</button>)}
      </div>

      {error && <p role="alert" className="rounded-xl border border-amber-400/30 bg-amber-500/10 p-3 text-sm text-amber-200">{error}</p>}
      {(busy || answer) && (
        <section className="card border-accent-500/30 p-5" aria-live="polite">
          <div className="mb-3 flex items-center justify-between"><h2 className="flex items-center gap-2 font-semibold"><Sparkles size={16} className="text-accent-400" /> Answer</h2>{answer && <SourceBadge source={answer.source} />}</div>
          {busy ? <p className="flex items-center gap-2 text-sm text-white/60"><Loader2 size={14} className="animate-spin" /> Reading your best matches...</p> : <>
            <p className="whitespace-pre-wrap text-sm leading-relaxed">{answer.text}</p>
            <References items={answer.context} cited={answer.used} />
          </>}
        </section>
      )}

      {results && (results.found.length ? (
        <section>
          <h2 className="mb-3 text-sm font-semibold text-white/60">{results.found.length} matching memor{results.found.length > 1 ? 'ies' : 'y'}</h2>
          <ul className="space-y-3">{results.found.map(({ memory: m, matched }) => (
            <li key={m.id} className="card p-4">
              <div className="flex items-start justify-between gap-3">
                <Link to={`/memories/${m.id}/edit`} className="font-semibold hover:text-accent-400">{m.title}</Link>
                <span className="shrink-0 rounded-full bg-accent-600/20 px-2.5 py-0.5 text-xs text-accent-400">{m.category}</span>
              </div>
              <p className="mt-1.5 text-sm text-white/60">{snippet(m, terms)}</p>
              <p className="mt-2 text-xs text-white/40">Matched: {matched.join(', ')}{m.tags.length ? ` · ${m.tags.map((t) => `#${t}`).join(' ')}` : ''}</p>
            </li>))}</ul>
        </section>
      ) : <EmptyState icon={Search} title="No matches" text="Try other words, or check the Archived Memories page: archived notes are not searched." />)}
    </div>
  )
}
