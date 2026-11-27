import { useEffect, useState } from 'react'
import { LogOut, CheckCircle2, CircleDashed, AlertTriangle } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useAI } from '../context/AIContext'
import { useMemories } from '../context/MemoryContext'
import useInstallPrompt from '../hooks/useInstallPrompt'
import { isFirebaseConfigured, appCheckEnabled, appCheckMode, missingKeys } from '../services/firebase'

function Row({ label, ok, text }) {
  const Icon = ok === true ? CheckCircle2 : ok === 'warn' ? AlertTriangle : CircleDashed
  const color = ok === true ? 'text-emerald-400' : ok === 'warn' ? 'text-amber-300' : 'text-white/40'
  return (
    <li className="flex items-center justify-between gap-4 py-3 text-sm">
      <span className="font-medium">{label}</span>
      <span className={`flex items-center gap-2 text-right ${color}`}>{text}<Icon size={16} /></span>
    </li>
  )
}

export default function Settings() {
  const { user } = useAuth()
  const ai = useAI()
  const { cloud, online, sync, signOut } = useMemories()
  const pwa = useInstallPrompt()
  const [sw, setSw] = useState('checking')
  useEffect(() => {
    if (!('serviceWorker' in navigator)) return setSw('unsupported')
    if (!import.meta.env.PROD) return setSw('dev')
    navigator.serviceWorker.getRegistration().then((r) => setSw(!r ? 'none' : r.active ? 'active' : 'installing')).catch(() => setSw('none'))
  }, [])
  return (
    <div className="max-w-2xl space-y-6">
      <h1 className="text-2xl font-bold tracking-tight">Settings</h1>
      <section className="card p-5">
        <h2 className="mb-1 font-semibold">Account</h2>
        {user ? (
          <div className="flex items-center justify-between gap-3">
            <p className="text-sm text-white/60">{user.displayName ? `${user.displayName} · ` : ''}{user.email}</p>
            <button className="btn-ghost" onClick={signOut}><LogOut size={14} /> Sign out</button>
          </div>
        ) : <p className="text-sm text-white/60">Local mode. Memories are stored only in this browser.</p>}
      </section>
      <section className="card p-5">
        <h2 className="mb-1 font-semibold">Install</h2>
        {pwa.installed ? <p className="text-sm text-emerald-400">Recall is installed on this device.</p>
          : pwa.canInstall ? <button className="btn-primary mt-2" onClick={pwa.install}>Install Recall</button>
          : <p className="text-sm text-white/60">Install is offered by Chromium browsers on the production build over HTTPS. On iOS use Share, then Add to Home Screen.</p>}
      </section>
      <section className="card p-5">
        <h2 className="mb-1 font-semibold">Services</h2>
        <ul className="divide-y divide-white/10">
          <Row label="Firebase project" ok={isFirebaseConfigured} text={isFirebaseConfigured ? 'Configured' : `Missing ${missingKeys.length} variable(s)`} />
          <Row label="Authentication" ok={isFirebaseConfigured ? true : false} text={isFirebaseConfigured ? 'Active' : 'Needs config'} />
          <Row label="Cloud Firestore" ok={isFirebaseConfigured ? true : false} text={isFirebaseConfigured ? 'Active' : 'Needs config'} />
          <Row label="App Check" ok={appCheckEnabled ? true : isFirebaseConfigured ? 'warn' : false} text={appCheckEnabled ? `Enabled (${appCheckMode} provider)` : 'Off: see README'} />
          <Row label="Firebase AI Logic (cloud)" ok={isFirebaseConfigured ? true : false} text={isFirebaseConfigured ? 'Hybrid SDK loaded' : 'Needs config'} />
          <Row label="On-device model (Chrome)" ok={ai.device === 'ready' ? true : ai.device === 'unsupported' ? 'warn' : false} text={{ ready: 'Ready', unsupported: 'Not supported in this browser', downloading: 'Downloading', checking: 'Checking', idle: 'Not prepared yet', error: 'Failed to prepare' }[ai.device]} />
          <Row label="Offline storage (IndexedDB)" ok={true} text="Active" />
          <Row label="Sync to Firestore" ok={!cloud ? false : sync.error ? 'warn' : true} text={!cloud ? 'Local mode: nothing to sync' : !online ? `Offline · ${sync.pending} pending` : sync.error ? 'Problem, will retry' : `${sync.pending} pending${sync.conflicts ? ` · ${sync.conflicts} conflict(s) resolved` : ''}`} />
          <Row label="Service worker" ok={sw === 'active' ? true : sw === 'checking' ? false : 'warn'} text={{ active: 'Active, app shell cached', installing: 'Installing, reload once', none: 'Not registered (see console)', dev: 'Off in dev. Run npm run build, then npm run preview', unsupported: 'Needs localhost or https', checking: 'Checking' }[sw]} />
        </ul>
        {ai.deviceReason && <p className="pt-3 text-xs text-amber-300">On-device AI: {ai.deviceReason}</p>}
      </section>
    </div>
  )
}
