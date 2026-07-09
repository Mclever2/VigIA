import { useState, type FormEvent } from 'react'
import { Link, Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import PanelAuth from '../components/PanelAuth'

export default function Login() {
  const { session, loading, signIn } = useAuth()
  const location = useLocation()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  if (!loading && session) {
    const from = (location.state as { from?: string } | null)?.from ?? '/app'
    return <Navigate to={from} replace />
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)
    setSubmitting(true)
    const { error: err } = await signIn(email.trim(), password)
    setSubmitting(false)
    if (err) setError(err)
  }

  return (
    <PanelAuth
      titulo="Hola de nuevo"
      subtitulo="Entra para revisar los casos de hoy."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="email" className="mb-1.5 block text-sm font-semibold text-ink">
            Correo electrónico
          </label>
          <input
            id="email"
            type="email"
            required
            autoComplete="email"
            placeholder="coordinacion@colegio.edu.pe"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="input"
          />
        </div>
        <div>
          <label htmlFor="password" className="mb-1.5 block text-sm font-semibold text-ink">
            Contraseña
          </label>
          <input
            id="password"
            type="password"
            required
            autoComplete="current-password"
            placeholder="••••••••"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="input"
          />
        </div>
        {error && (
          <p
            role="alert"
            className="rounded-xl bg-danger-soft px-3.5 py-2.5 text-sm font-medium text-danger"
          >
            {error}
          </p>
        )}
        <button type="submit" disabled={submitting} className="btn btn-primary w-full py-3">
          {submitting ? 'Ingresando…' : 'Ingresar'}
        </button>
        <p className="pt-1 text-center text-sm text-ink-soft">
          ¿Aún no tienes cuenta?{' '}
          <Link to="/registro" className="font-semibold text-primary hover:underline">
            Crear cuenta
          </Link>
        </p>
      </form>
    </PanelAuth>
  )
}
