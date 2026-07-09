import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { AlertTriangle, ArrowLeft, TrendingUp, TrendingDown, Check } from 'lucide-react'
import {
  useAjustarSugerencia,
  useAprobarCaso,
  useAsignarResponsable,
  useCaso,
  useCerrarCaso,
  useEscalarCaso,
  useNotasAsistencia,
  useObservaciones,
} from '../lib/queries'
import Semaforo from '../components/Semaforo'
import EstadoBadge from '../components/EstadoBadge'
import ReunionesCaso from '../components/ReunionesCaso'
import EncuestasCaso from '../components/EncuestasCaso'
import { formatearFecha, formatearNumero } from '../lib/formato'

/** Fila "antes → después" con flecha y color según la dirección del cambio. */
function Delta({
  etiqueta,
  inicial,
  final,
  sufijo = '',
}: {
  etiqueta: string
  inicial: number | null
  final: number | null
  sufijo?: string
}) {
  const hayDatos = inicial !== null && final !== null
  const subio = hayDatos && (final as number) > (inicial as number)
  const bajo = hayDatos && (final as number) < (inicial as number)
  return (
    <div className="flex items-center justify-between py-1.5 text-sm">
      <span className="font-medium text-ink-soft">{etiqueta}</span>
      <span className="flex items-center gap-2.5">
        <span className="text-ink-faint">{formatearNumero(inicial, sufijo)}</span>
        <span className="text-ink-faint">→</span>
        <span
          className={`flex items-center gap-1 font-display text-base font-semibold ${
            subio ? 'text-positive' : bajo ? 'text-danger' : 'text-ink'
          }`}
        >
          {formatearNumero(final, sufijo)}
          {subio && <TrendingUp className="h-4 w-4" />}
          {bajo && <TrendingDown className="h-4 w-4" />}
        </span>
      </span>
    </div>
  )
}

function TituloSeccion({ children }: { children: string }) {
  return <h3 className="font-display text-lg font-semibold text-ink">{children}</h3>
}

export default function CasoDetalle() {
  const { alumno = '' } = useParams()
  const { data: caso, isPending, error } = useCaso(alumno)
  const { data: observaciones } = useObservaciones(alumno)
  const { data: notas } = useNotasAsistencia(alumno)

  const aprobar = useAprobarCaso(alumno)
  const ajustar = useAjustarSugerencia(alumno)
  const cerrar = useCerrarCaso(alumno)
  const asignar = useAsignarResponsable(alumno)
  const escalar = useEscalarCaso(alumno)

  const [editando, setEditando] = useState(false)
  const [textoEditado, setTextoEditado] = useState('')
  const [cerrando, setCerrando] = useState(false)
  const [resultado, setResultado] = useState('')
  const [editandoResp, setEditandoResp] = useState(false)
  const [responsable, setResponsable] = useState('')
  const [escalando, setEscalando] = useState(false)
  const [nuevoResp, setNuevoResp] = useState('')
  const [nuevoPlan, setNuevoPlan] = useState('')

  if (isPending) return <p className="py-16 text-center text-ink-faint">Cargando caso…</p>
  if (error) {
    return (
      <p
        role="alert"
        className="rounded-xl bg-danger-soft px-4 py-3 text-sm font-medium text-danger"
      >
        No se pudo cargar el caso: {error.message}
      </p>
    )
  }
  if (!caso) {
    return (
      <div className="card mx-auto max-w-md px-8 py-16 text-center">
        <p className="font-display text-xl font-semibold text-ink">
          No existe un caso para “{alumno}”
        </p>
        <Link to="/app" className="btn btn-soft mt-6 inline-flex items-center gap-1.5 px-5 py-2.5">
          <ArrowLeft className="h-4 w-4" /> Volver a casos de hoy
        </Link>
      </div>
    )
  }

  const ultimaNota = notas?.[0] ?? null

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
  const guardarResponsable = () => {
    asignar.mutate(responsable, { onSuccess: () => setEditandoResp(false) })
  }
  const confirmarEscalamiento = () => {
    escalar.mutate(
      { responsable: nuevoResp.trim(), plan: nuevoPlan.trim() },
      {
        onSuccess: () => {
          setEscalando(false)
          setNuevoResp('')
          setNuevoPlan('')
        },
      },
    )
  }

  return (
    <div className="space-y-5">
      <Link
        to="/app"
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-ink-soft transition-colors hover:text-ink"
      >
        <ArrowLeft className="h-4 w-4" /> Casos de hoy
      </Link>

      {/* Banner de caso sin mejora */}
      {caso.estado === 'estancada' && (
        <div className="rounded-2xl border border-warning/30 bg-warning-soft p-5">
          <p className="flex items-center gap-2 font-display text-lg font-semibold text-ink">
            <AlertTriangle className="h-5 w-5 text-warning" /> El plan no está dando resultado
          </p>
          <p className="mt-1.5 text-sm leading-relaxed text-ink-soft">
            {caso.nota_estancada ??
              'Los últimos datos no muestran mejora respecto al inicio del plan.'}{' '}
            Considera <strong>escalar</strong> el caso a otra persona (p. ej. psicología) y armar
            un nuevo plan.
          </p>
        </div>
      )}

      {/* Encabezado + plan */}
      <section className="card p-6 sm:p-7">
        <div className="flex flex-wrap items-center gap-2.5">
          <h1 className="font-display text-3xl font-semibold tracking-tight text-ink">
            {caso.alumno}
          </h1>
          <Semaforo prioridad={caso.prioridad} />
          <EstadoBadge estado={caso.estado} />
        </div>
        <p className="mt-1.5 text-sm text-ink-faint">
          {caso.numero_senales ?? 0} señales · actualizado{' '}
          {formatearFecha(caso.actualizado_en, true)}
        </p>

        {/* Responsable */}
        <div className="mt-4 flex flex-wrap items-center gap-2 text-sm">
          <span className="font-medium text-ink-soft">Responsable:</span>
          {editandoResp ? (
            <span className="flex flex-wrap items-center gap-2">
              <input
                type="text"
                value={responsable}
                onChange={(e) => setResponsable(e.target.value)}
                placeholder="Tutora / Psicóloga…"
                className="input !w-52 !py-1.5"
              />
              <button
                onClick={guardarResponsable}
                disabled={asignar.isPending}
                className="btn btn-primary px-3.5 py-1.5 text-xs"
              >
                Guardar
              </button>
              <button
                onClick={() => setEditandoResp(false)}
                className="btn btn-ghost px-3 py-1.5 text-xs"
              >
                Cancelar
              </button>
            </span>
          ) : (
            <>
              <span className="rounded-full bg-cream-deep px-3 py-1 text-xs font-bold text-ink">
                {caso.responsable ?? 'Sin asignar'}
              </span>
              {caso.estado !== 'cerrada' && (
                <button
                  onClick={() => {
                    setResponsable(caso.responsable ?? '')
                    setEditandoResp(true)
                  }}
                  className="text-xs font-semibold text-primary hover:underline"
                >
                  Cambiar
                </button>
              )}
            </>
          )}
        </div>

        <div className="mt-6 border-t border-line/70 pt-5">
          <p className="kicker">Plan / sugerencia</p>
          {editando ? (
            <div className="mt-3 space-y-3">
              <textarea
                value={textoEditado}
                onChange={(e) => setTextoEditado(e.target.value)}
                rows={6}
                className="input resize-y"
              />
              <div className="flex gap-2">
                <button
                  onClick={guardarAjuste}
                  disabled={ajustar.isPending || !textoEditado.trim()}
                  className="btn btn-primary px-5 py-2"
                >
                  {ajustar.isPending ? 'Guardando…' : 'Guardar'}
                </button>
                <button onClick={() => setEditando(false)} className="btn btn-ghost px-4 py-2">
                  Cancelar
                </button>
              </div>
              {ajustar.error && (
                <p role="alert" className="text-sm font-medium text-danger">
                  No se pudo guardar: {ajustar.error.message}
                </p>
              )}
            </div>
          ) : (
            <p className="mt-3 whitespace-pre-wrap text-[15px] leading-relaxed text-ink">
              {caso.sugerencia ?? 'Sin sugerencia todavía.'}
            </p>
          )}

          {caso.estado !== 'cerrada' && !editando && (
            <div className="mt-5 flex flex-wrap gap-2.5">
              {caso.estado === 'pendiente' && (
                <button
                  onClick={() => aprobar.mutate()}
                  disabled={aprobar.isPending}
                  className="btn btn-primary inline-flex items-center gap-2 px-6 py-2.5"
                >
                  {aprobar.isPending ? 'Aprobando…' : <><Check className="h-4 w-4" /> Aprobar plan</>}
                </button>
              )}
              <button
                onClick={() => {
                  setTextoEditado(caso.sugerencia ?? '')
                  setEditando(true)
                }}
                className="btn btn-soft px-5 py-2.5"
              >
                Ajustar
              </button>
              {(caso.estado === 'aprobada' || caso.estado === 'estancada') && !escalando && (
                <button
                  onClick={() => {
                    setNuevoResp(caso.responsable ?? '')
                    setNuevoPlan(caso.sugerencia ?? '')
                    setEscalando(true)
                  }}
                  className="btn btn-soft px-5 py-2.5 !text-warning"
                >
                  Escalar / nuevo plan
                </button>
              )}
              {caso.estado === 'aprobada' && !cerrando && (
                <button onClick={() => setCerrando(true)} className="btn btn-ink px-5 py-2.5">
                  Cerrar caso
                </button>
              )}
            </div>
          )}
        </div>

        {aprobar.error && (
          <p role="alert" className="mt-3 text-sm font-medium text-danger">
            No se pudo aprobar: {aprobar.error.message}
          </p>
        )}
        {aprobar.isSuccess && caso.estado === 'aprobada' && (
          <p className="mt-4 rounded-xl bg-positive-soft px-4 py-3 text-sm font-medium text-positive">
            Caso aprobado. Línea base guardada: asistencia{' '}
            {formatearNumero(caso.asistencia_inicial, '%')}, promedio{' '}
            {formatearNumero(caso.promedio_inicial)}.
          </p>
        )}

        {/* Escalar / reasignar con nuevo plan */}
        {escalando && (
          <div className="mt-5 space-y-4 rounded-2xl border border-warning/30 bg-warning-soft/50 p-5">
            <p className="font-display text-base font-semibold text-ink">
              Escalar a otra persona con un nuevo plan
            </p>
            <div>
              <label className="mb-1.5 block text-sm font-semibold text-ink">
                Nueva persona responsable
              </label>
              <input
                type="text"
                value={nuevoResp}
                onChange={(e) => setNuevoResp(e.target.value)}
                placeholder="Psicóloga del colegio"
                className="input"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-semibold text-ink">Nuevo plan</label>
              <textarea
                value={nuevoPlan}
                onChange={(e) => setNuevoPlan(e.target.value)}
                rows={4}
                placeholder="Describe el nuevo plan de acompañamiento."
                className="input resize-y"
              />
            </div>
            <p className="text-xs leading-relaxed text-ink-soft">
              Al escalar, el caso vuelve a “Plan aprobado” con una nueva línea base tomada del
              último corte de notas, para medir la mejora desde este nuevo plan.
            </p>
            <div className="flex gap-2">
              <button
                onClick={confirmarEscalamiento}
                disabled={escalar.isPending || !nuevoResp.trim() || !nuevoPlan.trim()}
                className="btn btn-ink px-5 py-2"
              >
                {escalar.isPending ? 'Guardando…' : 'Escalar caso'}
              </button>
              <button onClick={() => setEscalando(false)} className="btn btn-ghost px-4 py-2">
                Cancelar
              </button>
            </div>
            {escalar.error && (
              <p role="alert" className="text-sm font-medium text-danger">
                No se pudo escalar: {escalar.error.message}
              </p>
            )}
          </div>
        )}

        {/* Cerrar caso: el frontend solo llama al webhook de n8n; n8n
            actualiza Supabase y envía el aviso por correo. */}
        {cerrando && caso.estado === 'aprobada' && (
          <div className="mt-5 space-y-3 rounded-2xl border border-line bg-cream/70 p-5">
            <label htmlFor="resultado" className="block font-display text-base font-semibold text-ink">
              ¿Cómo terminó el caso?
            </label>
            <textarea
              id="resultado"
              value={resultado}
              onChange={(e) => setResultado(e.target.value)}
              rows={3}
              placeholder="Ej.: La alumna retomó clases con normalidad tras hablar con la familia."
              className="input resize-y"
            />
            <div className="flex gap-2">
              <button
                onClick={confirmarCierre}
                disabled={cerrar.isPending || !resultado.trim()}
                className="btn btn-ink px-5 py-2"
              >
                {cerrar.isPending ? 'Cerrando…' : 'Confirmar cierre'}
              </button>
              <button onClick={() => setCerrando(false)} className="btn btn-ghost px-4 py-2">
                Cancelar
              </button>
            </div>
            {cerrar.error && (
              <p role="alert" className="text-sm font-medium text-danger">
                No se pudo cerrar el caso: {cerrar.error.message}
              </p>
            )}
          </div>
        )}
        {cerrar.isSuccess && (
          <p className="mt-4 rounded-xl bg-positive-soft px-4 py-3 text-sm font-medium text-positive">
            Cierre enviado. n8n actualizará el caso y avisará por correo en unos segundos (puede
            tardar en reflejarse aquí).
          </p>
        )}
      </section>

      {/* Caso cerrado: mejora antes/después + plan que funcionó */}
      {caso.estado === 'cerrada' && (
        <section className="overflow-hidden rounded-3xl bg-night text-cream shadow-pop">
          <div className="p-6 sm:p-7">
            <p className="kicker !text-cream/50">Resultado del caso</p>
            <div className="mt-5 grid gap-5 sm:grid-cols-2">
              <div className="rounded-2xl bg-white/5 p-5">
                <p className="text-xs font-bold uppercase tracking-wider text-cream/50">
                  Mejora del estudiante
                </p>
                <div className="mt-3 [&_.text-ink-soft]:!text-cream/70 [&_.text-ink-faint]:!text-cream/50 [&_.text-ink]:!text-cream">
                  <Delta
                    etiqueta="Asistencia"
                    inicial={caso.asistencia_inicial}
                    final={ultimaNota?.asistencia_pct ?? null}
                    sufijo="%"
                  />
                  <Delta
                    etiqueta="Promedio"
                    inicial={caso.promedio_inicial}
                    final={ultimaNota?.promedio_notas ?? null}
                  />
                </div>
                {caso.asistencia_inicial === null && (
                  <p className="mt-2 text-xs text-cream/50">
                    No había datos de línea base al aprobar, no se puede calcular la mejora.
                  </p>
                )}
              </div>
              <div className="space-y-4">
                {caso.resultado && (
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-cream/50">
                      Cómo se cerró
                    </p>
                    <p className="mt-1.5 whitespace-pre-wrap text-sm leading-relaxed text-cream/90">
                      {caso.resultado}
                    </p>
                  </div>
                )}
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-cream/50">
                    Plan que llevó a la mejora{caso.responsable ? ` (${caso.responsable})` : ''}
                  </p>
                  <p className="mt-1.5 whitespace-pre-wrap text-sm leading-relaxed text-cream/90">
                    {caso.sugerencia ?? '—'}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Notas y asistencia */}
      <section className="card p-6 sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <TituloSeccion>Notas y asistencia</TituloSeccion>
          {caso.estado !== 'pendiente' && (
            <p className="text-xs font-medium text-ink-faint">
              Línea base al aprobar: {formatearNumero(caso.asistencia_inicial, '%')} ·{' '}
              {formatearNumero(caso.promedio_inicial)}
            </p>
          )}
        </div>
        {notas?.length ? (
          <table className="mt-4 w-full text-sm">
            <thead>
              <tr className="border-b border-line text-left">
                <th className="py-2.5 text-xs font-bold uppercase tracking-wider text-ink-faint">
                  Corte
                </th>
                <th className="py-2.5 text-xs font-bold uppercase tracking-wider text-ink-faint">
                  Asistencia
                </th>
                <th className="py-2.5 text-xs font-bold uppercase tracking-wider text-ink-faint">
                  Promedio
                </th>
              </tr>
            </thead>
            <tbody>
              {notas.map((nota) => (
                <tr key={nota.id} className="border-b border-line/50 last:border-0">
                  <td className="py-2.5 text-ink-soft">{formatearFecha(nota.fecha_corte)}</td>
                  <td className="py-2.5 font-medium text-ink">
                    {formatearNumero(nota.asistencia_pct, '%')}
                  </td>
                  <td className="py-2.5 font-medium text-ink">
                    {formatearNumero(nota.promedio_notas)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p className="mt-3 text-sm text-ink-faint">
            Sin datos de notas o asistencia todavía. Se cargan en la pestaña “Cargar datos”.
          </p>
        )}
      </section>

      {/* Reuniones y preguntas al docente */}
      <ReunionesCaso alumno={alumno} />
      <EncuestasCaso alumno={alumno} />

      {/* Línea de tiempo de observaciones */}
      <section className="card p-6 sm:p-7">
        <TituloSeccion>Observaciones de profesores</TituloSeccion>
        {observaciones?.length ? (
          <ol className="relative ml-2 mt-5 space-y-6 border-l-2 border-line">
            {observaciones.map((obs) => (
              <li key={obs.id} className="relative ml-5">
                <span className="absolute -left-[27px] top-1 h-3 w-3 rounded-full border-2 border-paper bg-primary" />
                <p className="text-xs font-medium text-ink-faint">
                  {formatearFecha(obs.fecha, true)}
                  {obs.remitente ? ` · ${obs.remitente}` : ''}
                  {obs.canal ? ` · ${obs.canal}` : ''}
                </p>
                <p className="mt-1 whitespace-pre-wrap text-sm leading-relaxed text-ink">
                  {obs.texto}
                </p>
              </li>
            ))}
          </ol>
        ) : (
          <p className="mt-3 text-sm text-ink-faint">
            Sin observaciones registradas para este alumno.
          </p>
        )}
      </section>
    </div>
  )
}
