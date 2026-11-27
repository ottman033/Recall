import { useEffect, useState } from 'react'

// Captures the browser's install prompt (Chromium) so Settings can offer an Install button.
export default function useInstallPrompt() {
  const [evt, setEvt] = useState(null)
  const [installed, setInstalled] = useState(() => window.matchMedia('(display-mode: standalone)').matches)
  useEffect(() => {
    const before = (e) => { e.preventDefault(); setEvt(e) }
    const done = () => { setInstalled(true); setEvt(null) }
    window.addEventListener('beforeinstallprompt', before); window.addEventListener('appinstalled', done)
    return () => { window.removeEventListener('beforeinstallprompt', before); window.removeEventListener('appinstalled', done) }
  }, [])
  return { installed, canInstall: Boolean(evt), install: async () => { await evt.prompt(); setEvt(null) } }
}
