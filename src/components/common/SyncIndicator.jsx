import { Wifi, WifiOff, RefreshCw, CheckCircle2, HardDrive } from 'lucide-react'
import { useMemories } from '../../context/MemoryContext'

export default function SyncIndicator() {
  const { online, cloud, sync, syncNow } = useMemories()
  let Icon = Wifi, text = 'Online', tone = 'text-emerald-300'
  if (!online) { Icon = WifiOff; text = sync.pending ? `Offline · ${sync.pending} pending` : 'Offline'; tone = 'text-amber-300' }
  else if (!cloud) { Icon = HardDrive; text = 'Local only'; tone = 'text-white/60' }
  else if (sync.syncing) { Icon = RefreshCw; text = 'Syncing'; tone = 'text-sky-300' }
  else if (sync.error) { Icon = RefreshCw; text = `${sync.pending} not synced`; tone = 'text-red-300' }
  else if (sync.pending) { Icon = RefreshCw; text = `${sync.pending} pending`; tone = 'text-amber-300' }
  else { Icon = CheckCircle2; text = 'Synced' }
  return (
    <button type="button" onClick={syncNow} disabled={!cloud || !online || sync.syncing} title={sync.error || 'Sync status. Click to sync now.'}
      className={`flex items-center gap-1.5 rounded-full border border-white/10 px-3 py-1.5 text-xs ${tone} disabled:cursor-default`}>
      <Icon size={14} className={sync.syncing ? 'animate-spin' : ''} /> <span className="hidden sm:inline">{text}</span>
    </button>
  )
}
