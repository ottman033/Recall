import { useEffect, useRef, useState } from 'react'
import { Bot, Send, Trash2, Loader2, User } from 'lucide-react'
import { useMemories } from '../context/MemoryContext'
import { useAI } from '../context/AIContext'
import { useAuth } from '../context/AuthContext'
import * as db from '../services/localDb'
import { newId } from '../services/memoryService'
import { retrieve, queryTerms, wantsTasks } from '../services/retrieval'
import { answerQuestion } from '../services/ai'
import { SourceBadge } from '../components/ai/AIPanel'
import References from '../components/ai/References'

const SUGGESTED = ['What did I discuss with Ahmed?', 'Summarize my university projects.', 'What deadlines do I have this month?', 'Show me the important information I saved about Firebase.']
const slim = (list) => list.map(({ id, title }) => ({ id, title }))

export default function Assistant() {
  const { memories, tasks } = useMemories()
  const ai = useAI()
  const { user } = useAuth()
  const key = `chat:${user?.uid || 'local'}`
  const [messages, setMessages] = useState([])
  const [loaded, setLoaded] = useState(false)
  const [input, setInput] = useState('')
  const [busy, setBusy] = useState(false)
  const end = useRef(null)

  useEffect(() => { db.getMeta(key).then((m) => { setMessages(m || []); setLoaded(true) }).catch(() => setLoaded(true)) }, [key])
  useEffect(() => { if (loaded) db.setMeta(key, messages.slice(-50)).catch(() => {}) }, [messages, loaded, key])
  useEffect(() => { end.current?.scrollIntoView({ behavior: 'smooth' }) }, [messages, busy])

  const add = (m) => setMessages((x) => [...x, { id: newId(), ...m }])
  const send = async (text) => {
    const q = text.trim()
    if (!q || busy || !ai.configured) return
    const history = messages.filter((m) => !m.error && !m.local)
    add({ role: 'user', text: q }); setInput(''); setBusy(true)
    // A short follow-up ("and the deadline?") borrows the previous question for retrieval only.
    const prev = [...history].reverse().find((m) => m.role === 'user')
    const rq = queryTerms(q).length <= 2 && prev ? `${prev.text} ${q}` : q
    const found = retrieve(rq, memories)
    try {
      if (!found.length && !wantsTasks(rq)) { add({ role: 'assistant', local: true, text: 'I could not find any saved memory related to that, so I will not guess. Try other keywords, or save a memory about it first.' }); return }
      const pending = tasks.filter((t) => !t.completed).slice(0, 10)
      const a = await answerQuestion(q, { memories: found.map((f) => f.memory), tasks: wantsTasks(rq) ? pending : [], history })
      add({ role: 'assistant', text: a.text, source: a.source, context: slim(a.context), used: slim(a.used) })
    } catch (e) { add({ role: 'assistant', error: true, text: e.message }) } finally { setBusy(false) }
  }

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-4" style={{ minHeight: 'calc(100vh - 8rem)' }}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">AI Assistant</h1>
          <p className="text-sm text-white/60">Answers come from cloud AI, using only the memories most relevant to each question.</p>
        </div>
        {messages.length > 0 && <button className="btn-ghost !px-3 !py-2 text-xs" onClick={() => setMessages([])}><Trash2 size={14} /> Clear chat</button>}
      </div>
      {!ai.configured && <p className="rounded-xl border border-amber-400/30 bg-amber-500/10 p-3 text-sm text-amber-200">The assistant needs Firebase AI Logic. Configure Firebase first (see Settings).</p>}

      <div className="card flex-1 space-y-4 p-4" aria-live="polite">
        {messages.length === 0 && (
          <div className="grid place-items-center gap-4 py-10 text-center">
            <Bot size={28} className="text-accent-400" />
            <p className="max-w-sm text-sm text-white/60">Ask about anything you saved. Try one of these:</p>
            <div className="flex flex-wrap justify-center gap-2">{SUGGESTED.map((s) => <button key={s} disabled={!ai.configured} className="rounded-full border border-white/10 px-3 py-1.5 text-xs text-white/70 hover:bg-white/5 disabled:opacity-40" onClick={() => send(s)}>{s}</button>)}</div>
          </div>
        )}
        {messages.map((m) => (
          <div key={m.id} className={`flex gap-3 ${m.role === 'user' ? 'flex-row-reverse' : ''}`}>
            <div className={`grid h-8 w-8 shrink-0 place-items-center rounded-full ${m.role === 'user' ? 'bg-ink-700' : 'bg-gradient-to-br from-accent-500 to-sky-accent text-ink-950'}`}>{m.role === 'user' ? <User size={14} /> : <Bot size={14} />}</div>
            <div className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm ${m.role === 'user' ? 'bg-accent-600/25' : m.error ? 'border border-red-400/30 bg-red-500/10 text-red-300' : 'bg-ink-800'}`}>
              <p className="whitespace-pre-wrap leading-relaxed">{m.text}</p>
              {m.source !== undefined && m.role === 'assistant' && !m.error && !m.local && <div className="mt-2"><SourceBadge source={m.source} /></div>}
              {m.context && <References items={m.context} cited={m.used} />}
            </div>
          </div>
        ))}
        {busy && <div className="flex items-center gap-2 text-sm text-white/60"><Loader2 size={14} className="animate-spin" /> Thinking...</div>}
        <div ref={end} />
      </div>

      <form className="card flex items-end gap-2 p-2" onSubmit={(e) => { e.preventDefault(); send(input) }}>
        <textarea rows={1} className="max-h-32 min-h-10 flex-1 resize-none bg-transparent px-3 py-2 text-sm placeholder:text-white/40 focus:outline-none" placeholder="Ask Recall about your memories..." value={input} aria-label="Message"
          onChange={(e) => setInput(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(input) } }} />
        <button className="btn-primary !px-3" disabled={busy || !input.trim() || !ai.configured} aria-label="Send"><Send size={16} /></button>
      </form>
    </div>
  )
}
