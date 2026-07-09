import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import Logo from './Logo'

/**
 * Cascarón compartido de login/registro: lateral de marca (noche) +
 * tarjeta del formulario sobre crema.
 */
export default function PanelAuth({
  titulo,
  subtitulo,
  children,
}: {
  titulo: string
  subtitulo: string
  children: ReactNode
}) {
  return (
    <div className="grid min-h-screen bg-cream lg:grid-cols-[1.1fr_1fr]">
      {/* Lateral de marca */}
      <aside className="relative hidden flex-col justify-between overflow-hidden bg-night p-10 text-cream lg:flex">
        <Link to="/" className="block w-fit">
          <Logo claro />
        </Link>

        <div className="relative z-10 max-w-md">
          <p className="font-display text-3xl font-medium leading-snug xl:text-4xl">
            “Por primera vez sé si lo que decidimos por un estudiante{' '}
            <em className="text-primary-soft not-italic">de verdad funcionó</em>.”
          </p>
          <div className="mt-8 space-y-3 text-sm text-cream/70">
            <p className="flex items-center gap-2.5">
              <span className="h-2 w-2 rounded-full bg-positive" /> Semáforo de casos por prioridad
            </p>
            <p className="flex items-center gap-2.5">
              <span className="h-2 w-2 rounded-full bg-warning" /> Alertas de profesores por Telegram
            </p>
            <p className="flex items-center gap-2.5">
              <span className="h-2 w-2 rounded-full bg-danger" /> Cierre con evidencia de mejora
            </p>
          </div>
        </div>

        <p className="text-xs text-cream/40">
          EduAlerta — acompañamiento estudiantil · © {new Date().getFullYear()}
        </p>

        {/* Adorno */}
        <span className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-primary/20 blur-3xl" />
        <span className="pointer-events-none absolute -bottom-28 -left-16 h-72 w-72 rounded-full bg-primary/10 blur-3xl" />
      </aside>

      {/* Formulario */}
      <main className="flex items-center justify-center px-4 py-10 sm:px-8">
        <div className="w-full max-w-sm">
          <Link to="/" className="mb-8 block w-fit lg:hidden">
            <Logo />
          </Link>
          <h1 className="font-display text-3xl font-semibold tracking-tight text-ink">{titulo}</h1>
          <p className="mt-1.5 text-sm text-ink-soft">{subtitulo}</p>
          <div className="card mt-7 p-6 sm:p-7">{children}</div>
          <p className="mt-6 text-center text-xs text-ink-faint">
            <Link to="/" className="inline-flex items-center gap-1 transition-colors hover:text-ink">
              <ArrowLeft className="h-3.5 w-3.5" /> Volver al inicio
            </Link>
          </p>
        </div>
      </main>
    </div>
  )
}
