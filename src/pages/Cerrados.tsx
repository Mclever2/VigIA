import { Link } from 'react-router-dom'
import { useCasosCerrados } from '../lib/queries'
import { formatearFecha } from '../lib/formato'
import { FolderOpen } from 'lucide-react'

export default function Cerrados() {
  const { data: casos, isPending, error } = useCasosCerrados()

  if (isPending)
    return <p className="py-16 text-center text-ink-faint">Cargando casos cerrados…</p>
  if (error) {
    return (
      <p
        role="alert"
        className="rounded-xl bg-danger-soft px-4 py-3 text-sm font-medium text-danger"
      >
        No se pudieron cargar los casos cerrados: {error.message}
      </p>
    )
  }
  if (!casos.length) {
    return (
      <div className="card mx-auto max-w-md px-8 py-16 text-center">
        <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-cream-deep text-ink-soft">
          <FolderOpen className="h-7 w-7" />
        </span>
        <p className="mt-4 font-display text-xl font-semibold text-ink">
          Todavía no hay casos cerrados
        </p>
        <p className="mt-1.5 text-sm text-ink-soft">
          Cuando un caso termine con mejora aparecerá aquí, con su evidencia.
        </p>
      </div>
    )
  }

  return (
    <div className="space-y-5">
      <div>
        <p className="kicker">Historial con evidencia</p>
        <h1 className="mt-1 font-display text-3xl font-semibold tracking-tight text-ink">
          Casos cerrados <span className="text-ink-faint">({casos.length})</span>
        </h1>
      </div>

      <div className="card overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-line text-left">
              <th className="px-5 py-3.5 text-xs font-bold uppercase tracking-wider text-ink-faint">
                Alumno
              </th>
              <th className="px-5 py-3.5 text-xs font-bold uppercase tracking-wider text-ink-faint">
                Responsable
              </th>
              <th className="px-5 py-3.5 text-xs font-bold uppercase tracking-wider text-ink-faint">
                Resultado
              </th>
              <th className="whitespace-nowrap px-5 py-3.5 text-xs font-bold uppercase tracking-wider text-ink-faint">
                Cerrado el
              </th>
            </tr>
          </thead>
          <tbody>
            {casos.map((caso) => (
              <tr
                key={caso.alumno}
                className="border-b border-line/50 align-top transition-colors last:border-0 hover:bg-cream/50"
              >
                <td className="whitespace-nowrap px-5 py-3.5">
                  <Link
                    to={`/app/caso/${encodeURIComponent(caso.alumno)}`}
                    className="font-semibold text-primary hover:underline"
                  >
                    {caso.alumno}
                  </Link>
                </td>
                <td className="whitespace-nowrap px-5 py-3.5 text-ink-soft">
                  {caso.responsable ?? <span className="text-ink-faint">—</span>}
                </td>
                <td className="max-w-md px-5 py-3.5 leading-relaxed text-ink-soft">
                  {caso.resultado ?? <span className="text-ink-faint">Sin detalle</span>}
                </td>
                <td className="whitespace-nowrap px-5 py-3.5 text-ink-soft">
                  {formatearFecha(caso.actualizado_en, true)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
