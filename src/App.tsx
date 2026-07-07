import { Routes, Route } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'
import ProtectedRoute from './components/ProtectedRoute'
import Layout from './components/Layout'
import Login from './pages/Login'

function Placeholder({ title }: { title: string }) {
  return <p className="text-slate-500">{title} — próximamente.</p>
}

export default function App() {
  return (
    <AuthProvider>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route element={<ProtectedRoute />}>
          <Route element={<Layout />}>
            <Route index element={<Placeholder title="Casos de hoy" />} />
            <Route path="cerrados" element={<Placeholder title="Cerrados" />} />
            <Route path="cargar" element={<Placeholder title="Cargar datos" />} />
          </Route>
        </Route>
      </Routes>
    </AuthProvider>
  )
}
