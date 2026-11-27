import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Menu, Search, Bell, Cpu, User, LogOut } from 'lucide-react'
import { useMemories } from '../../context/MemoryContext'
import { useAuth } from '../../context/AuthContext'
import { useAI } from '../../context/AIContext'
import SyncIndicator from '../common/SyncIndicator'
import { bucket } from '../../services/taskService'

export default function Topbar({ onMenu }) {
  const [q, setQ] = useState('')
  const nav = useNavigate()
  const { tasks, signOut } = useMemories()
  const { user } = useAuth()
  const ai = useAI()
  const status = !ai.configured ? 'AI not configured' : ai.device === 'ready' ? 'On-device AI ready' : ai.device === 'downloading' ? `Downloading model ${Math.round(ai.progress * 100)}%` : ai.device === 'unsupported' ? 'Cloud AI only' : 'Cloud AI'
  const due = tasks.filter((t) => ['overdue', 'today'].includes(bucket(t))).length

  return (
    <header className="sticky top-0 z-20 flex items-center gap-3 border-b border-white/10 bg-ink-950/90 px-4 py-3 backdrop-blur lg:px-8">
      <button className="lg:hidden" onClick={onMenu} aria-label="Open menu"><Menu size={22} /></button>
      <form className="relative max-w-md flex-1" onSubmit={(e) => { e.preventDefault(); nav(`/memories?q=${encodeURIComponent(q)}`) }}>
        <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-white/40" />
        <input className="input pl-10" placeholder="Search memories" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search memories" />
      </form>
      <div className="ml-auto flex items-center gap-3">
        <SyncIndicator />
        <span title="Status of the on-device model. Each AI result shows its own inference source." className="hidden items-center gap-1.5 rounded-full border border-white/10 px-3 py-1.5 text-xs text-white/60 sm:flex">
          <Cpu size={14} /> {status}
        </span>
        <button className="relative rounded-xl p-2 hover:bg-white/5" onClick={() => nav('/tasks')} aria-label={`${due} tasks due soon`}>
          <Bell size={18} />
          {due > 0 && <span className="absolute right-1 top-1 grid h-4 min-w-4 place-items-center rounded-full bg-accent-500 text-[10px] font-bold">{due}</span>}
        </button>
        <div className="grid h-9 w-9 place-items-center rounded-full bg-ink-700 text-sm font-semibold" title={user?.email || 'Local mode'}>{user ? (user.displayName || user.email)[0].toUpperCase() : <User size={16} />}</div>
        {user && <button className="rounded-xl p-2 hover:bg-white/5" onClick={signOut} aria-label="Sign out"><LogOut size={18} /></button>}
      </div>
    </header>
  )
}
