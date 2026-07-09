import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export default function ProtectedRoute() {
  const { session, loading } = useAuth()
  const location = useLocation()

  if (loading) {
    return (
      <div className="grid min-h-screen place-items-center bg-cream">
        <div className="flex items-center gap-2.5 text-ink-faint">
          <span className="grid h-9 w-9 animate-pulse place-items-center overflow-hidden rounded-xl border border-line/70 bg-white p-1">
            <img src="/edualerta.png" alt="EduAlerta" className="h-full w-full object-contain" />
          </span>
          <span className="text-sm font-medium">Cargando…</span>
        </div>
      </div>
    )
  }

  if (!session) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />
  }

  return <Outlet />
}
