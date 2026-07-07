import { useCasosCerrados } from '../lib/queries'
import { formatearFecha } from '../lib/formato'

export default function Cerrados() {
  const { data: casos, isPending, error } = useCasosCerrados()

  if (isPending) return <p className="text-slate-500">Cargando casos cerrados…</p>
  if (error) {
    return (
      <p role="alert" className="text-sm text-red-600 bg-red-50 rounded-lg px-3 py-2">
        No se pudieron cargar los casos cerrados: {error.message}
      </p>
    )
  }
  if (!casos.length) {
    return <p className="text-slate-500 text-center py-16">Todavía no hay casos cerrados.</p>
  }

  return (
    <div>
      <h2 className="text-lg font-semibold text-slate-800 mb-3">
        Casos cerrados <span className="text-slate-400 font-normal">({casos.length})</span>
      </h2>
      <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-slate-500 border-b border-slate-200">
              <th className="px-4 py-3 font-medium">Alumno</th>
              <th className="px-4 py-3 font-medium">Resultado</th>
              <th className="px-4 py-3 font-medium whitespace-nowrap">Cerrado el</th>
            </tr>
          </thead>
          <tbody>
            {casos.map((caso) => (
              <tr key={caso.alumno} className="border-b border-slate-100 last:border-0 align-top">
                <td className="px-4 py-3 font-medium text-slate-800 whitespace-nowrap">
                  {caso.alumno}
                </td>
                <td className="px-4 py-3 text-slate-600">
                  {caso.resultado ?? <span className="text-slate-400">Sin detalle</span>}
                </td>
                <td className="px-4 py-3 text-slate-500 whitespace-nowrap">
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
