import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import { deviceAvailability, initDeviceModel } from '../services/ai'
import { isFirebaseConfigured } from '../services/firebase'

const Ctx = createContext(null)
export const useAI = () => useContext(Ctx)

// device: 'checking' | 'unsupported' | 'idle' | 'downloading' | 'ready' | 'error'
export function AIProvider({ children }) {
  const [device, setDevice] = useState('checking')
  const [progress, setProgress] = useState(0)
  const [deviceError, setDeviceError] = useState(null)
  const [deviceReason, setDeviceReason] = useState(null)
  const started = useRef(false)

  useEffect(() => {
    deviceAvailability().then(({ state, reason }) => {
      setDevice(state === 'unsupported' ? 'unsupported' : state === 'available' ? 'idle' : 'idle')
      setDeviceReason(reason || null)
      if (reason) console.warn('[Recall] On-device AI unavailable:', reason)
    })
  }, [])

  // Call from a click handler: initializeDeviceModel needs user activation.
  const prepareDevice = useCallback(async () => {
    if (device === 'checking') return
    if (!isFirebaseConfigured || started.current || device === 'unsupported') return
    started.current = true
    setDevice('downloading'); setDeviceError(null)
    try {
      await initDeviceModel(setProgress)
      setDevice('ready')
    } catch (e) {
      console.error(e); started.current = false
      setDeviceError('The on-device model could not be prepared. Cloud AI will be used instead.')
      setDevice('error')
    }
  }, [device])

  return <Ctx.Provider value={{ device, progress, deviceError, deviceReason, prepareDevice, configured: isFirebaseConfigured }}>{children}</Ctx.Provider>
}
