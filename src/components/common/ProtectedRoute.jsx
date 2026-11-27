import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { Loader2 } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'

export default function ProtectedRoute() {
  const { user, loading, configured } = useAuth()
  const loc = useLocation()
  if (loading) return <div className="grid h-full place-items-center"><Loader2 className="animate-spin text-accent-400" /></div>
  // Without Firebase config the app runs in local mode so development can continue.
  if (configured && !user) return <Navigate to="/welcome" state={{ from: loc.pathname }} replace />
  return <Outlet />
}
