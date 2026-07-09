import { useState, type FormEvent } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import PanelAuth from '../components/PanelAuth'

export default function Registro() {
  const { session, loading, signUp } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmar, setConfirmar] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [esperandoCorreo, setEsperandoCorreo] = useState(false)

  if (!loading && session) return <Navigate to="/app" replace />

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)
    if (password !== confirmar) {
      setError('Las contraseñas no coinciden.')
      return
    }
    setSubmitting(true)
    const { error: err, needsConfirmation } = await signUp(email.trim(), password)
    setSubmitting(false)
    if (err) {
      setError(err)
      return
    }
    if (needsConfirmation) setEsperandoCorreo(true)
    // Si no requiere confirmación, la sesión ya existe y el <Navigate> de arriba redirige.
  }

  return (
    <PanelAuth
      titulo="Crea tu cuenta"
      subtitulo="Para coordinación, tutoría y dirección."
    >
      {esperandoCorreo ? (
        <div className="space-y-4 text-center">
          <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-positive-soft text-2xl">
            ✉️
          </span>
          <h2 className="font-display text-xl font-semibold text-ink">Revisa tu correo</h2>
          <p className="text-sm leading-relaxed text-ink-soft">
            Te enviamos un enlace de confirmación a <strong>{email}</strong>. Ábrelo para activar
            tu cuenta y luego inicia sesión.
          </p>
          <Link to="/login" className="btn btn-primary w-full py-3">
            Ir a iniciar sesión
          </Link>
        </div>
      ) : (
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
              minLength={6}
              autoComplete="new-password"
              placeholder="Mínimo 6 caracteres"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="input"
            />
          </div>
          <div>
            <label htmlFor="confirmar" className="mb-1.5 block text-sm font-semibold text-ink">
              Repite la contraseña
            </label>
            <input
              id="confirmar"
              type="password"
              required
              autoComplete="new-password"
              placeholder="••••••••"
              value={confirmar}
              onChange={(e) => setConfirmar(e.target.value)}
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
            {submitting ? 'Creando cuenta…' : 'Crear cuenta'}
          </button>
          <p className="pt-1 text-center text-sm text-ink-soft">
            ¿Ya tienes cuenta?{' '}
            <Link to="/login" className="font-semibold text-primary hover:underline">
              Iniciar sesión
            </Link>
          </p>
        </form>
      )}
    </PanelAuth>
  )
}
