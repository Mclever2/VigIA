import { useState } from 'react'
import { Link } from 'react-router-dom'
import { usePanoramaAlumnos } from '../lib/queries'
import { formatearNumero, formatearFecha } from '../lib/formato'
import EstadoBadge from '../components/EstadoBadge'
import { BarChart2 } from 'lucide-react'

type Orden = 'senales' | 'asistencia'

/** Semáforo por datos: rojo <85% asistencia, amarillo <95%, verde el resto. */
function colorAsistencia(a: number | null): string {
  if (a === null) return 'bg-line'
  if (a < 85) return 'bg-danger'
  if (a < 95) return 'bg-warning'
  return 'bg-positive'
}

export default function Panorama() {
  const { data, isPending, error } = usePanoramaAlumnos()
  const [orden, setOrden] = useState<Orden>('senales')

  if (isPending) return <p className="py-16 text-center text-ink-faint">Cargando panorama…</p>
  if (error) {
    return (
      <p
        role="alert"
        className="rounded-xl bg-danger-soft px-4 py-3 text-sm font-medium text-danger"
      >
        No se pudo cargar el panorama: {error.message}
      </p>
    )
  }
  if (!data.length) {
    return (
      <div className="card mx-auto max-w-md px-8 py-16 text-center">
        <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-primary-soft text-primary">
          <BarChart2 className="h-7 w-7" />
        </span>
        <p className="mt-4 font-display text-xl font-semibold text-ink">Sin datos todavía</p>
        <p className="mt-1.5 text-sm text-ink-soft">
          Carga un archivo de notas y asistencia para ver el panorama de alumnos.
        </p>
        <Link to="/app/cargar" className="btn btn-primary mt-6 px-5 py-2.5">
          Cargar datos
        </Link>
      </div>
    )
  }

  const filas = [...data].sort((a, b) => {
    if (orden === 'senales') {
      const porSenales = (b.numero_senales ?? 0) - (a.numero_senales ?? 0)
      if (porSenales !== 0) return porSenales
      return (a.asistencia_pct ?? 999) - (b.asistencia_pct ?? 999)
    }
    return (a.asistencia_pct ?? 999) - (b.asistencia_pct ?? 999)
  })

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="kicker">Todos los alumnos</p>
          <h1 className="mt-1 font-display text-3xl font-semibold tracking-tight text-ink">
            Panorama <span className="text-ink-faint">({filas.length})</span>
          </h1>
        </div>
        <div className="pill-group">
          <button
            onClick={() => setOrden('senales')}
            className={`pill ${orden === 'senales' ? 'pill-active' : ''}`}
          >
            Más señales
          </button>
          <button
            onClick={() => setOrden('asistencia')}
            className={`pill ${orden === 'asistencia' ? 'pill-active' : ''}`}
          >
            Asistencia más baja
          </button>
        </div>
      </div>

      <div className="card overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-line text-left">
              <th className="px-5 py-3.5 text-xs font-bold uppercase tracking-wider text-ink-faint">
                Alumno
              </th>
              <th className="px-5 py-3.5 text-xs font-bold uppercase tracking-wider text-ink-faint">
                Asistencia
              </th>
              <th className="px-5 py-3.5 text-xs font-bold uppercase tracking-wider text-ink-faint">
                Promedio
              </th>
              <th className="px-5 py-3.5 text-xs font-bold uppercase tracking-wider text-ink-faint">
                Señales
              </th>
              <th className="px-5 py-3.5 text-xs font-bold uppercase tracking-wider text-ink-faint">
                Caso
              </th>
              <th className="whitespace-nowrap px-5 py-3.5 text-xs font-bold uppercase tracking-wider text-ink-faint">
                Último corte
              </th>
            </tr>
          </thead>
          <tbody>
            {filas.map((f) => (
              <tr
                key={f.alumno}
                className="border-b border-line/50 transition-colors last:border-0 hover:bg-cream/50"
              >
                <td className="px-5 py-3.5">
                  <div className="flex items-center gap-2.5">
                    <span
                      className={`h-2.5 w-2.5 shrink-0 rounded-full ${colorAsistencia(f.asistencia_pct)}`}
                      title="Semáforo por asistencia"
                    />
                    {f.estado ? (
                      <Link
                        to={`/app/caso/${encodeURIComponent(f.alumno)}`}
                        className="font-semibold text-primary hover:underline"
                      >
                        {f.alumno}
                      </Link>
                    ) : (
                      <span className="font-semibold text-ink">{f.alumno}</span>
                    )}
                  </div>
                </td>
                <td className="px-5 py-3.5 font-medium text-ink">
                  {formatearNumero(f.asistencia_pct, '%')}
                </td>
                <td className="px-5 py-3.5 font-medium text-ink">
                  {formatearNumero(f.promedio_notas)}
                </td>
                <td className="px-5 py-3.5 font-medium text-ink">{f.numero_senales ?? '—'}</td>
                <td className="px-5 py-3.5">
                  {f.estado ? (
                    <EstadoBadge estado={f.estado} />
                  ) : (
                    <span className="text-xs text-ink-faint">Sin caso</span>
                  )}
                </td>
                <td className="whitespace-nowrap px-5 py-3.5 text-ink-soft">
                  {formatearFecha(f.fecha_corte)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="flex flex-wrap gap-4 text-xs text-ink-soft">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-danger" /> Asistencia &lt; 85%
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-warning" /> 85–95%
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-positive" /> &gt; 95%
        </span>
      </div>
    </div>
  )
}
