import { useState } from 'react'
import {
  useActualizarReunion,
  useAgendarReunion,
  useCaso,
  useReuniones,
  type NuevaReunion,
} from '../lib/queries'
import { formatearFecha } from '../lib/formato'
import type { Reunion } from '../types'
import { Plus, Check, X, Send, CalendarClock } from 'lucide-react'

const ESTADO: Record<Reunion['estado'], { label: string; cls: string }> = {
  propuesta: { label: 'Propuesta', cls: 'bg-cream-deep text-ink-soft' },
  confirmada: { label: 'Confirmada', cls: 'bg-positive-soft text-positive' },
  reprogramada: { label: 'Reprogramación pedida', cls: 'bg-warning-soft text-warning' },
  realizada: { label: 'Realizada', cls: 'bg-primary-soft text-primary' },
  cancelada: { label: 'Cancelada', cls: 'bg-danger-soft text-danger' },
}

/** Fecha sugerida: dentro de 3 días a las 10:00, en formato datetime-local. */
function fechaSugerida(): string {
  const f = new Date()
  f.setDate(f.getDate() + 3)
  f.setHours(10, 0, 0, 0)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${f.getFullYear()}-${pad(f.getMonth() + 1)}-${pad(f.getDate())}T${pad(f.getHours())}:${pad(f.getMinutes())}`
}

const FORM_VACIO = (alumno: string): NuevaReunion => ({
  alumno,
  fecha_reunion: '',
  con_quien: '',
  lugar: '',
  canal: 'telegram',
  destinatario: '',
  notas: '',
})

export default function ReunionesCaso({ alumno }: { alumno: string }) {
  const { data: reuniones } = useReuniones(alumno)
  const { data: caso } = useCaso(alumno)
  const agendar = useAgendarReunion(alumno)
  const actualizar = useActualizarReunion(alumno)
  const [abierto, setAbierto] = useState(false)
  const [form, setForm] = useState<NuevaReunion>(FORM_VACIO(alumno))

  // Citación sugerida (pre-llenada por el sistema)
  const [fecha, setFecha] = useState(fechaSugerida)
  const [correoTutora, setCorreoTutora] = useState('')
  const [correoMadre, setCorreoMadre] = useState('')
  const [agenda, setAgenda] = useState('')

  const cambiar = (campo: keyof NuevaReunion, valor: string) =>
    setForm((f) => ({ ...f, [campo]: valor }))

  const enviar = () => {
    if (!form.fecha_reunion) return
    const iso = new Date(form.fecha_reunion).toISOString()
    agendar.mutate(
      { ...form, alumno, fecha_reunion: iso },
      {
        onSuccess: () => {
          setForm(FORM_VACIO(alumno))
          setAbierto(false)
        },
      },
    )
  }

  const agendaSugerida =
    agenda ||
    `Revisar la situación de ${alumno} y acordar el plan de acompañamiento con la familia.`

  const enviarSugerida = () => {
    if (!fecha || !correoTutora.trim() || !correoMadre.trim()) return
    agendar.mutate({
      alumno,
      fecha_reunion: new Date(fecha).toISOString(),
      con_quien: 'Tutora y madre de familia',
      lugar: 'Institución educativa',
      canal: 'gmail',
      destinatario: `${correoTutora.trim()}, ${correoMadre.trim()}`,
      notas: agendaSugerida,
    })
  }

  // La citación sugerida se muestra si el caso está activo y aún no hay
  // ninguna reunión vigente (propuesta/confirmada/reprogramada/realizada).
  const hayReunionVigente = (reuniones ?? []).some((r) => r.estado !== 'cancelada')
  const casoActivo = caso ? caso.estado !== 'cerrada' : false
  const mostrarSugerida = casoActivo && !hayReunionVigente && !abierto

  return (
    <section className="card p-6 sm:p-7">
      <div className="flex items-center justify-between gap-2">
        <h3 className="font-display text-lg font-semibold text-ink">Reuniones</h3>
        {!abierto && (
          <button
            onClick={() => setAbierto(true)}
            className="btn btn-soft inline-flex items-center gap-1.5 px-4 py-2 text-xs"
          >
            <Plus className="h-3.5 w-3.5" /> Agendar manualmente
          </button>
        )}
      </div>

      {/* Citación sugerida: el sistema la arma, la encargada solo pone los correos */}
      {mostrarSugerida && (
        <div className="mt-4 rounded-2xl border border-primary/25 bg-primary-soft/40 p-5">
          <p className="flex items-center gap-2 text-sm font-bold text-ink">
            <CalendarClock className="h-4 w-4 text-primary" />
            Citación lista para enviar
          </p>
          <p className="mt-1 text-xs leading-relaxed text-ink-soft">
            El sistema preparó esta reunión por las señales del caso. Completa los dos correos y
            envíala — o edita la fecha y la agenda si lo necesitas.
          </p>
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-sm font-semibold text-ink">Fecha y hora</label>
              <input
                type="datetime-local"
                value={fecha}
                onChange={(e) => setFecha(e.target.value)}
                className="input"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-semibold text-ink">Participan</label>
              <input type="text" value="Tutora y madre de familia" disabled className="input opacity-70" />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-semibold text-ink">
                Correo de la tutora
              </label>
              <input
                type="email"
                value={correoTutora}
                onChange={(e) => setCorreoTutora(e.target.value)}
                placeholder="tutora@colegio.edu.pe"
                className="input"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-semibold text-ink">
                Correo de la madre / apoderado
              </label>
              <input
                type="email"
                value={correoMadre}
                onChange={(e) => setCorreoMadre(e.target.value)}
                placeholder="familia@ejemplo.com"
                className="input"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-sm font-semibold text-ink">Agenda</label>
              <textarea
                value={agendaSugerida}
                onChange={(e) => setAgenda(e.target.value)}
                rows={2}
                className="input resize-y"
              />
            </div>
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <button
              onClick={enviarSugerida}
              disabled={agendar.isPending || !fecha || !correoTutora.trim() || !correoMadre.trim()}
              className="btn btn-primary inline-flex items-center gap-1.5 px-5 py-2.5"
            >
              <Send className="h-4 w-4" />
              {agendar.isPending ? 'Enviando…' : 'Enviar citación por correo'}
            </button>
            <span className="text-xs text-ink-faint">
              Tras el envío, el sistema hará las preguntas de seguimiento al profesor que reportó.
            </span>
          </div>
          {agendar.error && (
            <p role="alert" className="mt-2 text-sm font-medium text-danger">
              No se pudo enviar: {agendar.error.message}
            </p>
          )}
        </div>
      )}

      {abierto && (
        <div className="mt-4 space-y-4 rounded-2xl border border-line bg-cream/70 p-5">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-sm font-semibold text-ink">Fecha y hora</label>
              <input
                type="datetime-local"
                value={form.fecha_reunion}
                onChange={(e) => cambiar('fecha_reunion', e.target.value)}
                className="input"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-semibold text-ink">Con quién</label>
              <input
                type="text"
                value={form.con_quien}
                onChange={(e) => cambiar('con_quien', e.target.value)}
                placeholder="Familia + tutora"
                className="input"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-semibold text-ink">
                Lugar (opcional)
              </label>
              <input
                type="text"
                value={form.lugar}
                onChange={(e) => cambiar('lugar', e.target.value)}
                placeholder="Dirección / videollamada"
                className="input"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-semibold text-ink">Canal de aviso</label>
              <select
                value={form.canal}
                onChange={(e) => cambiar('canal', e.target.value)}
                className="input"
              >
                <option value="telegram">Telegram</option>
                <option value="gmail">Correo (Gmail)</option>
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-sm font-semibold text-ink">
                {form.canal === 'telegram'
                  ? 'Chat ID de Telegram del destinatario'
                  : 'Correo(s) del destinatario — separados por coma'}
              </label>
              <input
                type="text"
                value={form.destinatario}
                onChange={(e) => cambiar('destinatario', e.target.value)}
                placeholder={
                  form.canal === 'telegram' ? '123456789' : 'tutora@colegio.edu.pe, familia@ejemplo.com'
                }
                className="input"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-sm font-semibold text-ink">Nota (opcional)</label>
              <input
                type="text"
                value={form.notas}
                onChange={(e) => cambiar('notas', e.target.value)}
                placeholder="Motivo o agenda breve"
                className="input"
              />
            </div>
          </div>
          {form.canal === 'telegram' && (
            <p className="text-xs leading-relaxed text-ink-faint">
              El destinatario debe haber iniciado antes el bot de Telegram para poder recibir el
              aviso. Podrá confirmar o pedir otra fecha desde el chat.
            </p>
          )}
          <div className="flex gap-2">
            <button
              onClick={enviar}
              disabled={agendar.isPending || !form.fecha_reunion || !form.destinatario.trim()}
              className="btn btn-primary px-5 py-2"
            >
              {agendar.isPending ? 'Enviando…' : 'Enviar citación'}
            </button>
            <button onClick={() => setAbierto(false)} className="btn btn-ghost px-4 py-2">
              Cancelar
            </button>
          </div>
          {agendar.error && (
            <p role="alert" className="text-sm font-medium text-danger">
              No se pudo enviar: {agendar.error.message}
            </p>
          )}
        </div>
      )}

      {reuniones?.length ? (
        <ul className="mt-4 space-y-2.5">
          {reuniones.map((r) => (
            <li
              key={r.id}
              className="flex items-start justify-between gap-3 rounded-2xl border border-line/70 px-4 py-3.5"
            >
              <div className="min-w-0">
                <p className="font-display text-base font-semibold text-ink">
                  {formatearFecha(r.fecha_reunion, true)}
                </p>
                <p className="mt-0.5 text-xs font-medium text-ink-faint">
                  {r.con_quien || 'Sin especificar'}
                  {r.lugar ? ` · ${r.lugar}` : ''}
                  {r.canal ? ` · ${r.canal}` : ''}
                </p>
                {r.notas && <p className="mt-1 text-xs text-ink-soft">{r.notas}</p>}
              </div>
              <div className="flex shrink-0 flex-col items-end gap-1.5">
                <span
                  className={`rounded-full px-2.5 py-1 text-xs font-bold ${ESTADO[r.estado].cls}`}
                >
                  {ESTADO[r.estado].label}
                </span>
                {r.estado !== 'realizada' && r.estado !== 'cancelada' && (
                  <div className="flex gap-2.5">
                    <button
                      onClick={() => actualizar.mutate({ id: r.id, estado: 'realizada' })}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-ink-faint transition-colors hover:text-positive"
                    >
                      <Check className="h-3.5 w-3.5" /> Realizada
                    </button>
                    <button
                      onClick={() => actualizar.mutate({ id: r.id, estado: 'cancelada' })}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-ink-faint transition-colors hover:text-danger"
                    >
                      <X className="h-3.5 w-3.5" /> Cancelar
                    </button>
                  </div>
                )}
              </div>
            </li>
          ))}
        </ul>
      ) : (
        !mostrarSugerida && (
          <p className="mt-3 text-sm text-ink-faint">Todavía no hay reuniones agendadas.</p>
        )
      )}
    </section>
  )
}
