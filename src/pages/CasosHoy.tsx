import { useState } from 'react'
import { Link } from 'react-router-dom'
import { PartyPopper } from 'lucide-react'
import { useCasosActivos } from '../lib/queries'
import Semaforo from '../components/Semaforo'
import EstadoBadge from '../components/EstadoBadge'
import { formatearFecha } from '../lib/formato'
import { normalizarPrioridad, type Sugerencia } from '../types'

type Orden = 'prioridad' | 'senales'

const ORDEN_PRIORIDAD = { alta: 0, media: 1, baja: 2 } as const

function extracto(texto: string | null, max = 170): string {
  if (!texto) return 'Sin sugerencia todavía.'
  return texto.length > max ? `${texto.slice(0, max).trimEnd()}…` : texto
}

function ordenar(casos: Sugerencia[], orden: Orden): Sugerencia[] {
  return [...casos].sort((a, b) => {
    if (orden === 'senales') {
      const porSenales = (b.numero_senales ?? 0) - (a.numero_senales ?? 0)
      if (porSenales !== 0) return porSenales
    }
    const porPrioridad =
      ORDEN_PRIORIDAD[normalizarPrioridad(a.prioridad)] -
      ORDEN_PRIORIDAD[normalizarPrioridad(b.prioridad)]
    if (porPrioridad !== 0) return porPrioridad
    return (b.actualizado_en ?? '').localeCompare(a.actualizado_en ?? '')
  })
}

export default function CasosHoy() {
  const { data: casos, isPending, error } = useCasosActivos()
  const [orden, setOrden] = useState<Orden>('prioridad')

  if (isPending) return <p className="py-16 text-center text-ink-faint">Cargando casos…</p>
  if (error) {
    return (
      <p
        role="alert"
        className="rounded-xl bg-danger-soft px-4 py-3 text-sm font-medium text-danger"
      >
        No se pudieron cargar los casos: {error.message}
      </p>
    )
  }
  if (!casos.length) {
    return (
      <div className="card mx-auto max-w-md px-8 py-16 text-center">
        <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-positive-soft text-positive">
          <PartyPopper className="h-7 w-7" />
        </span>
        <p className="mt-4 font-display text-xl font-semibold text-ink">No hay casos abiertos</p>
        <p className="mt-1.5 text-sm text-ink-soft">
          Cuando lleguen nuevas señales de los profesores aparecerán aquí.
        </p>
      </div>
    )
  }

  const lista = ordenar(casos, orden)

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="kicker">Seguimiento activo</p>
          <h1 className="mt-1 font-display text-3xl font-semibold tracking-tight text-ink">
            Casos de hoy <span className="text-ink-faint">({casos.length})</span>
          </h1>
        </div>
        <div className="pill-group">
          <button
            onClick={() => setOrden('prioridad')}
            className={`pill ${orden === 'prioridad' ? 'pill-active' : ''}`}
          >
            Por prioridad
          </button>
          <button
            onClick={() => setOrden('senales')}
            className={`pill ${orden === 'senales' ? 'pill-active' : ''}`}
          >
            Más señales
          </button>
        </div>
      </div>

      <div className="space-y-3">
        {lista.map((caso) => (
          <Link
            key={caso.alumno}
            to={`/app/caso/${encodeURIComponent(caso.alumno)}`}
            className={`card group block p-5 transition hover:-translate-y-0.5 hover:shadow-pop ${
              caso.estado === 'estancada' ? 'border-warning/40 bg-warning-soft/40' : ''
            }`}
          >
            <div className="flex items-start justify-between gap-4">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-display text-lg font-semibold text-ink">
                    {caso.alumno}
                  </span>
                  <Semaforo prioridad={caso.prioridad} />
                  {(caso.estado === 'aprobada' || caso.estado === 'estancada') && (
                    <EstadoBadge estado={caso.estado} />
                  )}
                  {caso.responsable && (
                    <span className="text-xs font-medium text-ink-faint">
                      · {caso.responsable}
                    </span>
                  )}
                </div>
                <p className="mt-2 text-sm leading-relaxed text-ink-soft">
                  {caso.estado === 'estancada' && caso.nota_estancada
                    ? caso.nota_estancada
                    : extracto(caso.sugerencia)}
                </p>
              </div>
              <div className="shrink-0 text-right">
                <p className="font-display text-2xl font-semibold text-ink">
                  {caso.numero_senales ?? 0}
                </p>
                <p className="text-xs font-medium text-ink-faint">
                  {(caso.numero_senales ?? 0) === 1 ? 'señal' : 'señales'}
                </p>
                <p className="mt-2 text-xs text-ink-faint">{formatearFecha(caso.actualizado_en)}</p>
              </div>
            </div>
          </Link>
        ))}
      </div>
    </div>
  )
}
