import { Link } from 'react-router-dom'
import { useCasosActivos } from '../lib/queries'
import Semaforo from '../components/Semaforo'
import { formatearFecha } from '../lib/formato'

function extracto(texto: string | null, max = 160): string {
  if (!texto) return 'Sin sugerencia todavía.'
  return texto.length > max ? `${texto.slice(0, max).trimEnd()}…` : texto
}

export default function CasosHoy() {
  const { data: casos, isPending, error } = useCasosActivos()

  if (isPending) return <p className="text-slate-500">Cargando casos…</p>
  if (error) {
    return (
      <p role="alert" className="text-sm text-red-600 bg-red-50 rounded-lg px-3 py-2">
        No se pudieron cargar los casos: {error.message}
      </p>
    )
  }
  if (!casos.length) {
    return (
      <div className="text-center py-16">
        <p className="text-slate-600 font-medium">No hay casos abiertos</p>
        <p className="text-slate-400 text-sm mt-1">
          Cuando lleguen nuevas señales de los profesores aparecerán aquí.
        </p>
      </div>
    )
  }

  return (
    <div className="space-y-3">
      <h2 className="text-lg font-semibold text-slate-800">
        Casos de hoy <span className="text-slate-400 font-normal">({casos.length})</span>
      </h2>
      {casos.map((caso) => (
        <Link
          key={caso.alumno}
          to={`/caso/${encodeURIComponent(caso.alumno)}`}
          className="block bg-white rounded-xl border border-slate-200 p-4 hover:border-indigo-300 hover:shadow-sm transition"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-semibold text-slate-800">{caso.alumno}</span>
                <Semaforo prioridad={caso.prioridad} />
                {caso.estado === 'aprobada' && (
                  <span className="text-xs rounded-full bg-indigo-50 text-indigo-700 px-2.5 py-0.5 font-medium">
                    Plan aprobado
                  </span>
                )}
              </div>
              <p className="text-sm text-slate-600 mt-1.5">{extracto(caso.sugerencia)}</p>
            </div>
            <div className="text-right shrink-0">
              <p className="text-sm font-semibold text-slate-700">
                {caso.numero_senales ?? 0}{' '}
                <span className="font-normal text-slate-400">
                  {(caso.numero_senales ?? 0) === 1 ? 'señal' : 'señales'}
                </span>
              </p>
              <p className="text-xs text-slate-400 mt-0.5">
                {formatearFecha(caso.actualizado_en)}
              </p>
            </div>
          </div>
        </Link>
      ))}
    </div>
  )
}
