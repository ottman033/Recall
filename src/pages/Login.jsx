import { useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { useAuth, authError } from '../context/AuthContext'
import AuthShell, { ConfigNotice } from '../components/common/AuthShell'

export default function Login() {
  const { user, login, configured } = useAuth()
  const nav = useNavigate()
  const from = useLocation().state?.from || '/'
  const [f, setF] = useState({ email: '', password: '' })
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  if (user) return <Navigate to={from} replace />

  const submit = async (e) => {
    e.preventDefault()
    if (!f.email.trim() || !f.password) return setErr('Enter your email and password.')
    setBusy(true); setErr('')
    try { await login(f.email.trim(), f.password); nav(from, { replace: true }) } catch (x) { setErr(authError(x)) } finally { setBusy(false) }
  }
  return (
    <AuthShell title="Sign in" subtitle="Pick up where you left off." footer={<>New here? <Link className="text-accent-400" to="/register">Create an account</Link></>}>
      {!configured && <ConfigNotice />}
      <form onSubmit={submit} className="space-y-3">
        <input className="input" type="email" autoComplete="email" placeholder="Email" aria-label="Email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} />
        <input className="input" type="password" autoComplete="current-password" placeholder="Password" aria-label="Password" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} />
        {err && <p role="alert" className="text-xs text-red-400">{err}</p>}
        <button className="btn-primary w-full" disabled={busy || !configured}>{busy ? 'Signing in...' : 'Sign in'}</button>
        <Link to="/reset-password" className="block text-center text-xs text-white/60 hover:text-white">Forgot your password?</Link>
      </form>
    </AuthShell>
  )
}
