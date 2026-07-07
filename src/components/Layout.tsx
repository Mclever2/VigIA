import { NavLink, Outlet } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

const tabs = [
  { to: '/', label: 'Casos de hoy' },
  { to: '/cerrados', label: 'Cerrados' },
  { to: '/cargar', label: 'Cargar datos' },
]

export default function Layout() {
  const { signOut } = useAuth()

  return (
    <div className="min-h-screen bg-slate-100">
      <header className="bg-white border-b border-slate-200">
        <div className="max-w-4xl mx-auto px-4 flex items-center justify-between h-14">
          <span className="font-bold text-slate-800 text-lg">Puente</span>
          <button
            onClick={() => void signOut()}
            className="text-sm text-slate-500 hover:text-slate-800"
          >
            Cerrar sesión
          </button>
        </div>
        <nav className="max-w-4xl mx-auto px-4 flex gap-1 -mb-px">
          {tabs.map((tab) => (
            <NavLink
              key={tab.to}
              to={tab.to}
              end={tab.to === '/'}
              className={({ isActive }) =>
                `px-3 py-2 text-sm font-medium border-b-2 ${
                  isActive
                    ? 'border-indigo-600 text-indigo-700'
                    : 'border-transparent text-slate-500 hover:text-slate-800'
                }`
              }
            >
              {tab.label}
            </NavLink>
          ))}
        </nav>
      </header>
      <main className="max-w-4xl mx-auto px-4 py-6">
        <Outlet />
      </main>
    </div>
  )
}
