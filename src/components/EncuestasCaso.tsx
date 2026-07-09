import { useState } from 'react'
import { useEncuestas, useEnviarEncuesta, type NuevaEncuesta } from '../lib/queries'
import { formatearFecha } from '../lib/formato'
import { Plus } from 'lucide-react'

const PREGUNTAS_SUGERIDAS = [
  '¿Cómo ves el ánimo y la participación del alumno en clase?',
  '¿Ha cambiado algo en su comportamiento o rendimiento últimamente?',
  '¿Hay algo puntual en lo que la coordinación deba apoyar?',
].join('\n')

export default function EncuestasCaso({ alumno }: { alumno: string }) {
  const { data: encuestas } = useEncuestas(alumno)
  const enviar = useEnviarEncuesta(alumno)
  const [abierto, setAbierto] = useState(false)
  const [docente, setDocente] = useState('')
  const [canal, setCanal] = useState<'telegram' | 'gmail'>('telegram')
  const [destinatario, setDestinatario] = useState('')
  const [preguntasTexto, setPreguntasTexto] = useState(PREGUNTAS_SUGERIDAS)

  const preguntas = preguntasTexto
    .split('\n')
    .map((p) => p.trim())
    .filter(Boolean)

  const mandar = () => {
    if (!preguntas.length || !destinatario.trim()) return
    const datos: NuevaEncuesta = { alumno, docente, canal, destinatario, preguntas }
    enviar.mutate(datos, {
      onSuccess: () => {
        setAbierto(false)
        setDocente('')
        setDestinatario('')
        setPreguntasTexto(PREGUNTAS_SUGERIDAS)
      },
    })
  }

  return (
    <section className="card p-6 sm:p-7">
      <div className="flex items-center justify-between gap-2">
        <h3 className="font-display text-lg font-semibold text-ink">Preguntas al docente</h3>
        {!abierto && (
          <button onClick={() => setAbierto(true)} className="btn btn-soft inline-flex items-center gap-1.5 px-4 py-2 text-xs">
            <Plus className="h-3.5 w-3.5" /> Preguntar al docente
          </button>
        )}
      </div>
      <p className="mt-1 text-xs leading-relaxed text-ink-faint">
        Tras cada citación, el sistema envía preguntas de seguimiento automáticas por Telegram al
        profesor que reportó al estudiante — sus respuestas aparecerán aquí solas.
      </p>

      {abierto && (
        <div className="mt-4 space-y-4 rounded-2xl border border-line bg-cream/70 p-5">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-sm font-semibold text-ink">
                Docente (opcional)
              </label>
              <input
                type="text"
                value={docente}
                onChange={(e) => setDocente(e.target.value)}
                placeholder="Prof. de matemáticas"
                className="input"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-semibold text-ink">Canal</label>
              <select
                value={canal}
                onChange={(e) => setCanal(e.target.value as 'telegram' | 'gmail')}
                className="input"
              >
                <option value="telegram">Telegram</option>
                <option value="gmail">Correo (Gmail)</option>
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-sm font-semibold text-ink">
                {canal === 'telegram' ? 'Chat ID de Telegram del docente' : 'Correo del docente'}
              </label>
              <input
                type="text"
                value={destinatario}
                onChange={(e) => setDestinatario(e.target.value)}
                placeholder={canal === 'telegram' ? '123456789' : 'docente@ejemplo.com'}
                className="input"
              />
            </div>
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-semibold text-ink">
              Preguntas (una por línea)
            </label>
            <textarea
              value={preguntasTexto}
              onChange={(e) => setPreguntasTexto(e.target.value)}
              rows={4}
              className="input resize-y"
            />
          </div>
          {canal === 'telegram' && (
            <p className="text-xs leading-relaxed text-ink-faint">
              El docente debe haber iniciado antes el bot de Telegram. Su respuesta se registrará
              automáticamente en este caso.
            </p>
          )}
          <div className="flex gap-2">
            <button
              onClick={mandar}
              disabled={enviar.isPending || !preguntas.length || !destinatario.trim()}
              className="btn btn-primary px-5 py-2"
            >
              {enviar.isPending ? 'Enviando…' : `Enviar ${preguntas.length} pregunta(s)`}
            </button>
            <button onClick={() => setAbierto(false)} className="btn btn-ghost px-4 py-2">
              Cancelar
            </button>
          </div>
          {enviar.error && (
            <p role="alert" className="text-sm font-medium text-danger">
              No se pudo enviar: {enviar.error.message}
            </p>
          )}
        </div>
      )}

      {encuestas?.length ? (
        <ul className="mt-4 space-y-3">
          {encuestas.map((enc) => (
            <li key={enc.id} className="rounded-2xl border border-line/70 px-4 py-3.5">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-medium text-ink-faint">
                  {formatearFecha(enc.creado_en, true)}
                  {enc.docente ? ` · ${enc.docente}` : ''}
                </p>
                <span
                  className={`rounded-full px-2.5 py-1 text-xs font-bold ${
                    enc.estado === 'respondida'
                      ? 'bg-positive-soft text-positive'
                      : 'bg-warning-soft text-warning'
                  }`}
                >
                  {enc.estado === 'respondida' ? 'Respondida' : 'Esperando respuesta'}
                </span>
              </div>
              <ul className="mt-2 list-inside list-disc space-y-0.5 text-sm text-ink-soft">
                {enc.preguntas.map((p, i) => (
                  <li key={i}>{p}</li>
                ))}
              </ul>
              {enc.respuestas && (
                <div className="mt-3 rounded-xl bg-cream px-4 py-3">
                  <p className="text-xs font-bold uppercase tracking-wider text-ink-faint">
                    Respuesta del docente
                  </p>
                  <p className="mt-1 whitespace-pre-wrap text-sm leading-relaxed text-ink">
                    {enc.respuestas}
                  </p>
                </div>
              )}
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-3 text-sm text-ink-faint">Aún no se ha preguntado al docente.</p>
      )}
    </section>
  )
}
