import { NavLink } from 'react-router-dom'
import { LayoutDashboard, Brain, Sparkles, Bot, CheckSquare, Star, Archive, Settings, X } from 'lucide-react'

const items = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/memories', label: 'My Memories', icon: Brain },
  { to: '/search', label: 'Smart Search', icon: Sparkles },
  { to: '/assistant', label: 'AI Assistant', icon: Bot },
  { to: '/tasks', label: 'Tasks & Reminders', icon: CheckSquare },
  { to: '/favorites', label: 'Favorites', icon: Star },
  { to: '/archive', label: 'Archived Memories', icon: Archive },
  { to: '/settings', label: 'Settings', icon: Settings },
]

export default function Sidebar({ open, onClose }) {
  return (
    <>
      {open && <div className="fixed inset-0 z-30 bg-black/60 lg:hidden" onClick={onClose} />}
      <aside className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-white/10 bg-ink-900 p-4 transition-transform lg:translate-x-0 ${open ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="mb-6 flex items-center justify-between px-2">
          <div className="flex items-center gap-2.5">
            <div className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-accent-500 to-sky-accent text-ink-950"><Brain size={20} /></div>
            <span className="text-lg font-bold tracking-tight">Recall</span>
          </div>
          <button className="lg:hidden" onClick={onClose} aria-label="Close menu"><X size={20} /></button>
        </div>
        <nav className="flex flex-1 flex-col gap-1">
          {items.map(({ to, label, icon: Icon, end }) => (
            <NavLink key={to} to={to} end={end} onClick={onClose}
              className={({ isActive }) => `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${isActive ? 'bg-accent-600/20 text-white' : 'text-white/60 hover:bg-white/5 hover:text-white'}`}>
              <Icon size={18} /> {label}
            </NavLink>
          ))}
        </nav>
        <p className="px-2 text-xs text-white/40">Signed-in data syncs to Firestore. Without Firebase config, data stays on this device.</p>
      </aside>
    </>
  )
}
