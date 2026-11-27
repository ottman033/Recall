import { Link } from 'react-router-dom'
import { Brain, KeyRound } from 'lucide-react'
import { missingKeys } from '../../services/firebase'

export function ConfigNotice() {
  return (
    <div className="card mb-4 border-amber-400/30 p-4 text-sm">
      <p className="mb-2 flex items-center gap-2 font-semibold text-amber-300"><KeyRound size={16} /> Firebase is not configured</p>
      <p className="mb-2 text-white/60">Copy <code>.env.example</code> to <code>.env.local</code>, add these values and restart the dev server:</p>
      <ul className="mb-3 list-disc pl-5 font-mono text-xs text-white/70">{missingKeys.map((k) => <li key={k}>{k}</li>)}</ul>
      <Link to="/" className="btn-ghost w-full">Continue in local mode</Link>
    </div>
  )
}

export default function AuthShell({ title, subtitle, children, footer }) {
  return (
    <div className="grid min-h-full place-items-center p-4">
      <div className="w-full max-w-sm">
        <div className="mb-6 flex items-center gap-2.5">
          <div className="grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-br from-accent-500 to-sky-accent text-ink-950"><Brain size={22} /></div>
          <span className="text-xl font-bold">Recall</span>
        </div>
        <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
        <p className="mb-5 mt-1 text-sm text-white/60">{subtitle}</p>
        {children}
        <p className="mt-5 text-center text-sm text-white/60">{footer}</p>
      </div>
    </div>
  )
}
