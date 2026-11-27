import { Link, useNavigate } from 'react-router-dom'
import { useState } from 'react'
import { Brain, Clock, CheckCircle2, Tags, Plus, Sparkles, Star, Activity } from 'lucide-react'
import { useMemories } from '../context/MemoryContext'
import { fmtDate, timeAgo } from '../utils/format'
import { bucket, dueKey, sortTasks } from '../services/taskService'

function Stat({ icon: Icon, label, value }) {
  return (
    <div className="card flex items-center gap-4 p-5">
      <div className="grid h-11 w-11 place-items-center rounded-xl bg-accent-600/20 text-accent-400"><Icon size={20} /></div>
      <div><p className="text-2xl font-bold">{value}</p><p className="text-sm text-white/60">{label}</p></div>
    </div>
  )
}

function Section({ title, icon: Icon, children, to }) {
  return (
    <section className="card p-5">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="flex items-center gap-2 font-semibold"><Icon size={16} className="text-accent-400" />{title}</h2>
        {to && <Link to={to} className="text-xs text-accent-400 hover:underline">View all</Link>}
      </div>
      {children}
    </section>
  )
}

export default function Dashboard() {
  const { memories, tasks, activity } = useMemories()
  const [q, setQ] = useState('')
  const nav = useNavigate()
  const active = memories.filter((m) => !m.isArchived)
  const pending = tasks.filter((t) => !t.completed)
  const upcoming = pending.filter((t) => t.dueDate).sort(sortTasks).slice(0, 4)
  const recent = [...active].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)).slice(0, 4)
  const favs = active.filter((m) => m.isFavorite).slice(0, 4)
  const empty = (t) => <p className="text-sm text-white/40">{t}</p>

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div><h1 className="text-2xl font-bold tracking-tight">Welcome back</h1><p className="text-sm text-white/60">Everything you saved, ready when you need it.</p></div>
        <Link to="/memories/new" className="btn-primary"><Plus size={16} /> New memory</Link>
      </div>

      <form onSubmit={(e) => { e.preventDefault(); nav(`/search?q=${encodeURIComponent(q)}&ask=1`) }} className="card flex items-center gap-3 border-accent-500/30 p-3 pl-5">
        <Sparkles size={20} className="text-accent-400" />
        <input value={q} onChange={(e) => setQ(e.target.value)} className="min-w-0 flex-1 bg-transparent py-2 text-base placeholder:text-white/40 focus:outline-none" placeholder="Ask Recall anything about your memories..." aria-label="Ask Recall" />
        <button className="btn-primary">Search</button>
      </form>
      <p className="-mt-3 text-xs text-white/40">Opens Smart Search with a cloud AI answer grounded in your best-matching memories. Needs Firebase and a connection.</p>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat icon={Brain} label="Memories" value={active.length} />
        <Stat icon={Clock} label="Pending tasks" value={pending.length} />
        <Stat icon={CheckCircle2} label="Completed tasks" value={tasks.length - pending.length} />
        <Stat icon={Tags} label="Categories" value={new Set(active.map((m) => m.category)).size} />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Section title="Upcoming reminders" icon={Clock} to="/tasks">
          {upcoming.length ? <ul className="space-y-2">{upcoming.map((t) => (
            <li key={t.id} className="flex justify-between text-sm"><span>{t.title}</span><span className={bucket(t) === 'overdue' ? 'text-red-400' : 'text-white/60'}>{fmtDate(dueKey(t))}</span></li>))}</ul> : empty('No upcoming tasks.')}
        </Section>
        <Section title="Recent memories" icon={Brain} to="/memories">
          {recent.length ? <ul className="space-y-2">{recent.map((m) => <li key={m.id} className="flex justify-between gap-3 text-sm"><Link to={`/memories?q=${encodeURIComponent(m.title)}`} className="truncate hover:text-accent-400">{m.title}</Link><span className="shrink-0 text-white/40">{timeAgo(m.createdAt)}</span></li>)}</ul> : empty('Nothing saved yet.')}
        </Section>
        <Section title="Favorites" icon={Star} to="/favorites">
          {favs.length ? <ul className="space-y-2">{favs.map((m) => <li key={m.id} className="truncate text-sm">{m.title}</li>)}</ul> : empty('Star a memory to see it here.')}
        </Section>
        <Section title="Recent activity" icon={Activity}>
          {activity.length ? <ul className="space-y-2">{activity.slice(0, 5).map((a) => <li key={a.id} className="flex justify-between gap-3 text-sm"><span className="truncate">{a.text}</span><span className="shrink-0 text-white/40">{timeAgo(a.at)}</span></li>)}</ul> : empty('Your changes will appear here.')}
        </Section>
      </div>
    </div>
  )
}
