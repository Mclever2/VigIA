import { Link, NavLink, Outlet } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { LogOut } from 'lucide-react'
import Logo from './Logo'

const tabs = [
  { to: '/app', label: 'Casos de hoy', end: true },
  { to: '/app/panorama', label: 'Panorama', end: false },
  { to: '/app/cerrados', label: 'Cerrados', end: false },
  { to: '/app/cargar', label: 'Cargar datos', end: false },
]

export default function Layout() {
  const { session, signOut } = useAuth()
  const inicial = session?.user.email?.[0]?.toUpperCase() ?? 'E'

  return (
    <div className="min-h-screen bg-cream">
      <header className="sticky top-0 z-40 border-b border-line/60 bg-cream/85 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between gap-3 px-4 sm:px-6">
          <Link to="/app" className="block shrink-0">
            <Logo compacto />
          </Link>

          <nav className="pill-group overflow-x-auto">
            {tabs.map((tab) => (
              <NavLink
                key={tab.to}
                to={tab.to}
                end={tab.end}
                className={({ isActive }) => `pill ${isActive ? 'pill-active' : ''}`}
              >
                {tab.label}
              </NavLink>
            ))}
          </nav>

          <div className="flex shrink-0 items-center gap-2">
            <span
              title={session?.user.email ?? ''}
              className="grid h-9 w-9 place-items-center rounded-full bg-night font-display text-sm font-semibold text-cream"
            >
              {inicial}
            </span>
            <button onClick={() => void signOut()} className="btn btn-ghost inline-flex items-center gap-1.5 px-3 py-2 text-sm">
              <LogOut className="h-4 w-4" /> Salir
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
        <Outlet />
      </main>

      <footer className="mx-auto max-w-5xl px-4 pb-8 sm:px-6">
        <p className="text-center text-xs text-ink-faint">
          EduAlerta — acompañamiento estudiantil
        </p>
      </footer>
    </div>
  )
}
