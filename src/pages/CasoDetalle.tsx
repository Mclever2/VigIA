import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  useAjustarSugerencia,
  useAprobarCaso,
  useCaso,
  useCerrarCaso,
  useNotasAsistencia,
  useObservaciones,
} from '../lib/queries'
import Semaforo from '../components/Semaforo'
import { formatearFecha, formatearNumero } from '../lib/formato'

export default function CasoDetalle() {
  const { alumno = '' } = useParams()
  const { data: caso, isPending, error } = useCaso(alumno)
  const { data: observaciones } = useObservaciones(alumno)
  const { data: notas } = useNotasAsistencia(alumno)

  const aprobar = useAprobarCaso(alumno)
  const ajustar = useAjustarSugerencia(alumno)
  const cerrar = useCerrarCaso(alumno)

  const [editando, setEditando] = useState(false)
  const [textoEditado, setTextoEditado] = useState('')
  const [cerrando, setCerrando] = useState(false)
  const [resultado, setResultado] = useState('')

  if (isPending) return <p className="text-slate-500">Cargando caso…</p>
  if (error) {
    return (
      <p role="alert" className="text-sm text-red-600 bg-red-50 rounded-lg px-3 py-2">
        No se pudo cargar el caso: {error.message}
      </p>
    )
  }
  if (!caso) {
    return (
      <div className="text-center py-16">
        <p className="text-slate-600">No existe un caso para “{alumno}”.</p>
        <Link to="/" className="text-indigo-600 text-sm hover:underline">
          ← Volver a casos de hoy
        </Link>
      </div>
    )
  }

  const guardarAjuste = () => {
    ajustar.mutate(textoEditado.trim(), { onSuccess: () => setEditando(false) })
  }

  const confirmarCierre = () => {
    cerrar.mutate(resultado.trim(), {
      onSuccess: () => {
        setCerrando(false)
        setResultado('')
      },
    })
  }

  return (
    <div className="space-y-6">
      <Link to="/" className="text-sm text-indigo-600 hover:underline">
        ← Casos de hoy
      </Link>

      {/* Encabezado + sugerencia */}
      <section className="bg-white rounded-xl border border-slate-200 p-5">
        <div className="flex items-center gap-2 flex-wrap">
          <h2 className="text-xl font-bold text-slate-800">{caso.alumno}</h2>
          <Semaforo prioridad={caso.prioridad} />
          <span className="text-xs rounded-full bg-slate-100 text-slate-600 px-2.5 py-0.5 font-medium capitalize">
            {caso.estado}
          </span>
        </div>
        <p className="text-sm text-slate-400 mt-1">
          {caso.numero_senales ?? 0} señales · actualizado {formatearFecha(caso.actualizado_en, true)}
        </p>

        <h3 className="text-sm font-semibold text-slate-700 mt-4 mb-2">Sugerencia</h3>
        {editando ? (
          <div className="space-y-2">
            <textarea
              value={textoEditado}
              onChange={(e) => setTextoEditado(e.target.value)}
              rows={6}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
            <div className="flex gap-2">
              <button
                onClick={guardarAjuste}
                disabled={ajustar.isPending || !textoEditado.trim()}
                className="rounded-lg bg-indigo-600 text-white px-3 py-1.5 text-sm font-medium hover:bg-indigo-700 disabled:opacity-50"
              >
                {ajustar.isPending ? 'Guardando…' : 'Guardar'}
              </button>
              <button
                onClick={() => setEditando(false)}
                className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm text-slate-600 hover:bg-slate-50"
              >
                Cancelar
              </button>
            </div>
            {ajustar.error && (
              <p role="alert" className="text-sm text-red-600">
                No se pudo guardar: {ajustar.error.message}
              </p>
            )}
          </div>
        ) : (
          <p className="text-sm text-slate-700 whitespace-pre-wrap">
            {caso.sugerencia ?? 'Sin sugerencia todavía.'}
          </p>
        )}

        {caso.estado !== 'cerrada' && !editando && (
          <div className="flex gap-2 mt-4 flex-wrap">
            {caso.estado === 'pendiente' && (
              <button
                onClick={() => aprobar.mutate()}
                disabled={aprobar.isPending}
                className="rounded-lg bg-green-600 text-white px-4 py-2 text-sm font-medium hover:bg-green-700 disabled:opacity-50"
              >
                {aprobar.isPending ? 'Aprobando…' : 'Aprobar'}
              </button>
            )}
            <button
              onClick={() => {
                setTextoEditado(caso.sugerencia ?? '')
                setEditando(true)
              }}
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Ajustar
            </button>
            {caso.estado === 'aprobada' && !cerrando && (
              <button
                onClick={() => setCerrando(true)}
                className="rounded-lg bg-slate-800 text-white px-4 py-2 text-sm font-medium hover:bg-slate-900"
              >
                Cerrar caso
              </button>
            )}
          </div>
        )}
        {aprobar.error && (
          <p role="alert" className="text-sm text-red-600 mt-2">
            No se pudo aprobar: {aprobar.error.message}
          </p>
        )}
        {aprobar.isSuccess && caso.estado === 'aprobada' && (
          <p className="text-sm text-green-700 bg-green-50 rounded-lg px-3 py-2 mt-3">
            Caso aprobado. Se guardó la línea base: asistencia{' '}
            {formatearNumero(caso.asistencia_inicial, '%')}, promedio{' '}
            {formatearNumero(caso.promedio_inicial)}.
          </p>
        )}

        {/* Cerrar caso: el frontend solo llama al webhook de n8n; n8n
            actualiza Supabase y envía el aviso por correo. */}
        {cerrando && caso.estado === 'aprobada' && (
          <div className="mt-4 border-t border-slate-200 pt-4 space-y-2">
            <label htmlFor="resultado" className="block text-sm font-semibold text-slate-700">
              ¿Cómo terminó el caso?
            </label>
            <textarea
              id="resultado"
              value={resultado}
              onChange={(e) => setResultado(e.target.value)}
              rows={3}
              placeholder="Ej.: La alumna retomó clases con normalidad tras hablar con la familia."
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
            <div className="flex gap-2">
              <button
                onClick={confirmarCierre}
                disabled={cerrar.isPending || !resultado.trim()}
                className="rounded-lg bg-slate-800 text-white px-3 py-1.5 text-sm font-medium hover:bg-slate-900 disabled:opacity-50"
              >
                {cerrar.isPending ? 'Cerrando…' : 'Confirmar cierre'}
              </button>
              <button
                onClick={() => setCerrando(false)}
                className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm text-slate-600 hover:bg-slate-50"
              >
                Cancelar
              </button>
            </div>
            {cerrar.error && (
              <p role="alert" className="text-sm text-red-600">
                No se pudo cerrar el caso: {cerrar.error.message}
              </p>
            )}
          </div>
        )}
        {cerrar.isSuccess && (
          <p className="text-sm text-green-700 bg-green-50 rounded-lg px-3 py-2 mt-3">
            Cierre enviado. n8n actualizará el caso y avisará por correo en unos segundos
            (puede tardar en reflejarse aquí).
          </p>
        )}

        {caso.estado === 'cerrada' && caso.resultado && (
          <div className="mt-4 border-t border-slate-200 pt-4">
            <h3 className="text-sm font-semibold text-slate-700 mb-1">Resultado</h3>
            <p className="text-sm text-slate-700 whitespace-pre-wrap">{caso.resultado}</p>
          </div>
        )}
      </section>

      {/* Notas y asistencia */}
      <section className="bg-white rounded-xl border border-slate-200 p-5">
        <h3 className="text-sm font-semibold text-slate-700 mb-3">Notas y asistencia</h3>
        {caso.estado !== 'pendiente' && (
          <p className="text-xs text-slate-500 mb-3">
            Línea base al aprobar: asistencia {formatearNumero(caso.asistencia_inicial, '%')} ·
            promedio {formatearNumero(caso.promedio_inicial)}
          </p>
        )}
        {notas?.length ? (
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-slate-500 border-b border-slate-200">
                <th className="py-2 font-medium">Corte</th>
                <th className="py-2 font-medium">Asistencia</th>
                <th className="py-2 font-medium">Promedio</th>
              </tr>
            </thead>
            <tbody>
              {notas.map((nota) => (
                <tr key={nota.id} className="border-b border-slate-100 last:border-0">
                  <td className="py-2 text-slate-600">{formatearFecha(nota.fecha_corte)}</td>
                  <td className="py-2 text-slate-800">
                    {formatearNumero(nota.asistencia_pct, '%')}
                  </td>
                  <td className="py-2 text-slate-800">{formatearNumero(nota.promedio_notas)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p className="text-sm text-slate-400">
            Sin datos de notas o asistencia todavía. Se cargan en la pestaña “Cargar datos”.
          </p>
        )}
      </section>

      {/* Línea de tiempo de observaciones */}
      <section className="bg-white rounded-xl border border-slate-200 p-5">
        <h3 className="text-sm font-semibold text-slate-700 mb-4">
          Observaciones de profesores
        </h3>
        {observaciones?.length ? (
          <ol className="relative border-l border-slate-200 ml-2 space-y-5">
            {observaciones.map((obs) => (
              <li key={obs.id} className="ml-4">
                <span className="absolute -left-[5px] mt-1.5 h-2.5 w-2.5 rounded-full bg-indigo-400" />
                <p className="text-xs text-slate-400">
                  {formatearFecha(obs.fecha, true)}
                  {obs.remitente ? ` · ${obs.remitente}` : ''}
                  {obs.canal ? ` · ${obs.canal}` : ''}
                </p>
                <p className="text-sm text-slate-700 mt-0.5 whitespace-pre-wrap">{obs.texto}</p>
              </li>
            ))}
          </ol>
        ) : (
          <p className="text-sm text-slate-400">Sin observaciones registradas para este alumno.</p>
        )}
      </section>
    </div>
  )
}
