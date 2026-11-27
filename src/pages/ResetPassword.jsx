import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth, authError } from '../context/AuthContext'
import AuthShell, { ConfigNotice } from '../components/common/AuthShell'

export default function ResetPassword() {
  const { resetPassword, configured } = useAuth()
  const [email, setEmail] = useState('')
  const [msg, setMsg] = useState(null)
  const [busy, setBusy] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    if (!email.trim()) return setMsg({ error: true, text: 'Enter the email you registered with.' })
    setBusy(true)
    try { await resetPassword(email.trim()); setMsg({ text: 'If an account exists for this email, a reset link is on its way.' }) }
    catch (x) { setMsg({ error: true, text: authError(x) }) } finally { setBusy(false) }
  }
  return (
    <AuthShell title="Reset your password" subtitle="We will email you a reset link." footer={<Link className="text-accent-400" to="/login">Back to sign in</Link>}>
      {!configured && <ConfigNotice />}
      <form onSubmit={submit} className="space-y-3">
        <input className="input" type="email" placeholder="Email" aria-label="Email" value={email} onChange={(e) => setEmail(e.target.value)} />
        {msg && <p role="alert" className={`text-xs ${msg.error ? 'text-red-400' : 'text-emerald-400'}`}>{msg.text}</p>}
        <button className="btn-primary w-full" disabled={busy || !configured}>{busy ? 'Sending...' : 'Send reset link'}</button>
      </form>
    </AuthShell>
  )
}
