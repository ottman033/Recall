import { useState } from 'react'
import { Sparkles, Cpu, Cloud, Loader2, Download, X, Check } from 'lucide-react'
import { OPS, SOURCE, runOperation } from '../../services/ai'
import { useAI } from '../../context/AIContext'
import { CATEGORIES } from '../../utils/sampleData'

export function SourceBadge({ source }) {
  const device = source === 'ON_DEVICE'
  const Icon = device ? Cpu : Cloud
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs ${device ? 'bg-emerald-500/15 text-emerald-300' : source ? 'bg-sky-500/15 text-sky-300' : 'bg-white/10 text-white/60'}`}>
      <Icon size={12} /> {SOURCE[source] || 'Source not reported'}
    </span>
  )
}

const PRIORITY = { high: 'text-red-300', medium: 'text-amber-300', low: 'text-white/60' }

export default function AIPanel({ form, setForm, onAcceptTasks }) {
  const ai = useAI()
  const [busy, setBusy] = useState(null)
  const [err, setErr] = useState(null)
  const [res, setRes] = useState(null) // { op, data, source, edit, picked }

  const canRun = form.content.trim().length > 0
  const run = async (op, forceCloud = false) => {
    ai.prepareDevice() // no-op after the first click; needs user activation
    setBusy(op); setErr(null); setRes(null)
    try {
      const { data, source } = await runOperation(op, form, { categories: CATEGORIES }, { forceCloud })
      setRes({ op, data, source, edit: typeof data === 'string' ? data : null, picked: Array.isArray(data) ? data.map((_, i) => i) : [] })
    } catch (e) { setErr({ op, text: e.message, code: e.code }) } finally { setBusy(null) }
  }
  const close = () => setRes(null)
  const toggle = (i) => setRes((r) => ({ ...r, picked: r.picked.includes(i) ? r.picked.filter((x) => x !== i) : [...r.picked, i] }))

  const apply = () => {
    const { op, data, edit, picked } = res
    if (op === 'summarize') setForm({ ...form, summary: edit.trim() })
    if (op === 'correct') setForm({ ...form, content: edit.trim() })
    if (op === 'category') setForm({ ...form, category: data })
    if (op === 'tags') setForm({ ...form, tags: [...new Set([...form.tags, ...picked.map((i) => data[i])])] })
    if (op === 'tasks') onAcceptTasks(picked.map((i) => data[i]))
    close()
  }

  const Body = () => {
    const { op, data, edit, picked } = res
    if (op === 'summarize' || op === 'correct') return <textarea className="input min-h-24" value={edit} onChange={(e) => setRes({ ...res, edit: e.target.value })} aria-label="Edit AI result" />
    if (op === 'category') return <p className="text-sm">Suggested category: <b>{data}</b></p>
    if (op === 'tags' || op === 'tasks' || op === 'dates') {
      if (!data.length) return <p className="text-sm text-white/60">Nothing found in this memory.</p>
      return (
        <ul className="space-y-2">{data.map((x, i) => (
          <li key={i} className="flex items-start gap-2 text-sm">
            {op !== 'dates' && <input type="checkbox" className="mt-1" checked={picked.includes(i)} onChange={() => toggle(i)} aria-label="Select" />}
            {op === 'tags' && <span>#{x}</span>}
            {op === 'tasks' && <span><b>{x.title}</b> <span className={`text-xs ${PRIORITY[x.priority]}`}>{x.priority}</span>{x.dueDate && <span className="text-xs text-white/60"> · due {x.dueDate}</span>}{x.description && <span className="block text-xs text-white/60">{x.description}</span>}</span>}
            {op === 'dates' && <span><b>{x.date || 'No exact date'}</b> <span className="text-white/60">· "{x.text}" {x.meaning}</span></span>}
          </li>))}</ul>
      )
    }
    const groups = Object.entries(data).filter(([, v]) => v.length)
    return groups.length ? <div className="space-y-1 text-sm">{groups.map(([k, v]) => <p key={k}><span className="capitalize text-white/60">{k}:</span> {v.join(', ')}</p>)}</div> : <p className="text-sm text-white/60">No entities found.</p>
  }
  const applicable = res && ['summarize', 'correct', 'category', 'tags', 'tasks'].includes(res.op)

  return (
    <section className="card space-y-4 border-accent-500/30 p-5" aria-label="AI assistance">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 font-semibold"><Sparkles size={16} className="text-accent-400" /> AI assist</h2>
        {ai.configured && ai.device !== 'unsupported' && ai.device !== 'ready' && (
          <button type="button" className="btn-ghost !px-3 !py-1.5 text-xs" disabled={ai.device === 'downloading' || ai.device === 'checking'} onClick={ai.prepareDevice}>
            <Download size={14} /> {ai.device === 'downloading' ? `Downloading ${Math.round(ai.progress * 100)}%` : 'Prepare on-device model'}
          </button>
        )}
      </div>
      {!ai.configured && <p className="text-sm text-amber-300">AI is unavailable until Firebase is configured.</p>}
      {ai.device === 'unsupported' && ai.configured && <p className="text-xs text-white/60">On-device AI needs desktop Chrome 139+ with the Prompt API enabled. Every operation runs in the cloud here.{ai.deviceReason && <span className="mt-1 block text-amber-300">Reason: {ai.deviceReason}</span>}</p>}
      {ai.deviceError && <p className="text-xs text-amber-300">{ai.deviceError}</p>}

      <div className="flex flex-wrap gap-2">
        {Object.entries(OPS).map(([k, op]) => (
          <button key={k} type="button" disabled={!ai.configured || !canRun || busy} onClick={() => run(k)} className="btn-ghost !px-3 !py-1.5 text-xs" title={op.cloud ? 'Runs in the cloud' : 'Uses on-device AI when available'}>
            {busy === k ? <Loader2 size={14} className="animate-spin" /> : op.cloud ? <Cloud size={14} /> : <Cpu size={14} />} {op.label}
          </button>
        ))}
      </div>
      {!canRun && ai.configured && <p className="text-xs text-white/40">Write some content first, then run an AI operation.</p>}
      {err && (
        <div role="alert" className="rounded-xl border border-red-400/30 bg-red-500/10 p-3 text-sm text-red-300">
          {err.text}
          {!OPS[err.op].cloud && err.code === 'unknown' && <button type="button" className="ml-2 underline" onClick={() => run(err.op, true)}>Retry in cloud</button>}
        </div>
      )}
      {res && (
        <div className="space-y-3 rounded-xl bg-ink-800 p-4">
          <div className="flex items-center justify-between"><span className="text-sm font-medium">{OPS[res.op].label}</span><SourceBadge source={res.source} /></div>
          {Body()}
          <div className="flex justify-end gap-2">
            <button type="button" className="btn-ghost !px-3 !py-1.5 text-xs" onClick={close}><X size={14} /> Dismiss</button>
            {applicable && <button type="button" className="btn-primary !px-3 !py-1.5 text-xs" onClick={apply}><Check size={14} /> {res.op === 'tasks' ? 'Add selected tasks' : res.op === 'tags' ? 'Add selected tags' : 'Apply'}</button>}
          </div>
        </div>
      )}
    </section>
  )
}
