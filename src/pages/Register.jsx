import { useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { useAuth, authError } from '../context/AuthContext'
import AuthShell, { ConfigNotice } from '../components/common/AuthShell'

export default function Register() {
  const { user, register, configured } = useAuth()
  const nav = useNavigate()
  const [f, setF] = useState({ name: '', email: '', password: '' })
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  if (user) return <Navigate to="/" replace />

  const submit = async (e) => {
    e.preventDefault()
    if (!f.email.trim()) return setErr('Enter your email.')
    if (f.password.length < 6) return setErr('Use a password with at least 6 characters.')
    setBusy(true); setErr('')
    try { await register(f.email.trim(), f.password, f.name.trim()); nav('/', { replace: true }) } catch (x) { setErr(authError(x)) } finally { setBusy(false) }
  }
  return (
    <AuthShell title="Create your account" subtitle="Your memories stay private to you." footer={<>Already registered? <Link className="text-accent-400" to="/login">Sign in</Link></>}>
      {!configured && <ConfigNotice />}
      <form onSubmit={submit} className="space-y-3">
        <input className="input" placeholder="Name" aria-label="Name" autoComplete="name" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
        <input className="input" type="email" placeholder="Email" aria-label="Email" autoComplete="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} />
        <input className="input" type="password" placeholder="Password (6+ characters)" aria-label="Password" autoComplete="new-password" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} />
        {err && <p role="alert" className="text-xs text-red-400">{err}</p>}
        <button className="btn-primary w-full" disabled={busy || !configured}>{busy ? 'Creating account...' : 'Create account'}</button>
      </form>
    </AuthShell>
  )
}
