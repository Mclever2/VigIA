import { Routes, Route } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'
import ProtectedRoute from './components/ProtectedRoute'
import Layout from './components/Layout'
import Landing from './pages/Landing'
import Login from './pages/Login'
import Registro from './pages/Registro'
import CasosHoy from './pages/CasosHoy'
import CasoDetalle from './pages/CasoDetalle'
import Cerrados from './pages/Cerrados'
import CargarNotas from './pages/CargarNotas'
import Panorama from './pages/Panorama'

export default function App() {
  return (
    <AuthProvider>
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/login" element={<Login />} />
        <Route path="/registro" element={<Registro />} />
        <Route path="/app" element={<ProtectedRoute />}>
          <Route element={<Layout />}>
            <Route index element={<CasosHoy />} />
            <Route path="panorama" element={<Panorama />} />
            <Route path="caso/:alumno" element={<CasoDetalle />} />
            <Route path="cerrados" element={<Cerrados />} />
            <Route path="cargar" element={<CargarNotas />} />
          </Route>
        </Route>
      </Routes>
    </AuthProvider>
  )
}
