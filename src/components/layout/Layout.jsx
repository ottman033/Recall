import { useState } from 'react'
import { Outlet } from 'react-router-dom'
import Sidebar from './Sidebar'
import Topbar from './Topbar'
import { useMemories } from '../../context/MemoryContext'

export default function Layout() {
  const [open, setOpen] = useState(false)
  const { error, loading, cloud } = useMemories()
  return (
    <div className="min-h-full">
      <Sidebar open={open} onClose={() => setOpen(false)} />
      <div className="lg:pl-64">
        <Topbar onMenu={() => setOpen(true)} />
        <main className="mx-auto max-w-6xl p-4 lg:p-8">
          {error && <p role="alert" className="mb-4 rounded-xl border border-red-400/30 bg-red-500/10 p-3 text-sm text-red-300">{error}</p>}
          {cloud && loading ? <p className="text-sm text-white/60">Loading your memories...</p> : <Outlet />}
        </main>
      </div>
    </div>
  )
}
