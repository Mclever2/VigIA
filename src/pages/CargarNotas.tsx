import { useState, type ChangeEvent } from 'react'
import { useMutation } from '@tanstack/react-query'
import * as XLSX from 'xlsx'
import { formatearNumero } from '../lib/formato'
import { FileSpreadsheet, CheckCircle2 } from 'lucide-react'

interface FilaNotas {
  alumno: string
  asistencia_pct: number | null
  promedio_notas: number | null
}

function aNumero(valor: unknown): number | null {
  if (valor === null || valor === undefined || valor === '') return null
  const n = Number(String(valor).replace(',', '.').replace('%', '').trim())
  return Number.isFinite(n) ? n : null
}

/**
 * Espera columnas: alumno, asistencia_pct, promedio_notas
 * (acepta también encabezados "asistencia" y "promedio").
 */
function parsearHoja(hoja: XLSX.WorkSheet): { filas: FilaNotas[]; descartadas: number } {
  const crudo = XLSX.utils.sheet_to_json<Record<string, unknown>>(hoja, { defval: null })
  const filas: FilaNotas[] = []
  let descartadas = 0
  for (const fila of crudo) {
    const claves = Object.fromEntries(
      Object.entries(fila).map(([k, v]) => [k.trim().toLowerCase(), v]),
    )
    const alumno = String(claves['alumno'] ?? '').trim()
    if (!alumno) {
      descartadas++
      continue
    }
    filas.push({
      alumno,
      asistencia_pct: aNumero(claves['asistencia_pct'] ?? claves['asistencia']),
      promedio_notas: aNumero(claves['promedio_notas'] ?? claves['promedio']),
    })
  }
  return { filas, descartadas }
}

export default function CargarNotas() {
  const [filas, setFilas] = useState<FilaNotas[]>([])
  const [descartadas, setDescartadas] = useState(0)
  const [nombreArchivo, setNombreArchivo] = useState('')
  const [errorArchivo, setErrorArchivo] = useState<string | null>(null)

  const enviar = useMutation({
    mutationFn: async (datos: FilaNotas[]) => {
      const url = import.meta.env.VITE_N8N_CARGAR_NOTAS_URL
      if (!url) throw new Error('Falta configurar VITE_N8N_CARGAR_NOTAS_URL en el .env.')
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(datos),
      })
      if (!res.ok) throw new Error(`El webhook respondió ${res.status}.`)
    },
  })

  const alElegirArchivo = async (e: ChangeEvent<HTMLInputElement>) => {
    const archivo = e.target.files?.[0]
    if (!archivo) return
    setErrorArchivo(null)
    enviar.reset()
    try {
      const buffer = await archivo.arrayBuffer()
      const libro = XLSX.read(buffer)
      const hoja = libro.Sheets[libro.SheetNames[0]]
      const resultado = parsearHoja(hoja)
      if (!resultado.filas.length) {
        throw new Error(
          'No se encontraron filas válidas. Revisa que exista la columna "alumno" con datos.',
        )
      }
      setFilas(resultado.filas)
      setDescartadas(resultado.descartadas)
      setNombreArchivo(archivo.name)
    } catch (err) {
      setFilas([])
      setNombreArchivo('')
      setErrorArchivo(err instanceof Error ? err.message : 'No se pudo leer el archivo.')
    } finally {
      e.target.value = ''
    }
  }

  const limpiar = () => {
    setFilas([])
    setDescartadas(0)
    setNombreArchivo('')
    setErrorArchivo(null)
    enviar.reset()
  }

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <div>
        <p className="kicker">Corte periódico</p>
        <h1 className="mt-1 font-display text-3xl font-semibold tracking-tight text-ink">
          Cargar notas y asistencia
        </h1>
        <p className="mt-2 max-w-xl text-sm leading-relaxed text-ink-soft">
          Sube el .xlsx con las columnas <code className="rounded bg-cream-deep px-1.5 py-0.5 text-xs font-semibold">alumno</code>,{' '}
          <code className="rounded bg-cream-deep px-1.5 py-0.5 text-xs font-semibold">asistencia_pct</code> y{' '}
          <code className="rounded bg-cream-deep px-1.5 py-0.5 text-xs font-semibold">promedio_notas</code>.
          El sistema detecta solo quién mejora, quién empeora y quién necesita un caso nuevo.
        </p>
      </div>

      {enviar.isSuccess ? (
        <div className="card px-8 py-12 text-center">
          <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-positive-soft text-positive">
            <CheckCircle2 className="h-7 w-7" />
          </span>
          <p className="mt-4 font-display text-xl font-semibold text-ink">
            Se enviaron {filas.length} filas
          </p>
          <p className="mx-auto mt-1.5 max-w-sm text-sm text-ink-soft">
            n8n está guardando <strong>{nombreArchivo}</strong> y revisando alertas. Los casos
            nuevos aparecerán en “Casos de hoy” en unos minutos.
          </p>
          <button onClick={limpiar} className="btn btn-soft mt-6 px-5 py-2.5">
            Cargar otro archivo
          </button>
        </div>
      ) : (
        <>
          <label className="group block cursor-pointer rounded-3xl border-2 border-dashed border-line bg-paper p-10 text-center transition-colors hover:border-primary">
            <input
              type="file"
              accept=".xlsx,.xls"
              onChange={(e) => void alElegirArchivo(e)}
              className="hidden"
            />
            <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-primary-soft text-primary transition-transform group-hover:-translate-y-0.5">
              <FileSpreadsheet className="h-7 w-7" />
            </span>
            <p className="mt-4 font-semibold text-ink">
              {nombreArchivo || 'Haz clic para elegir el archivo .xlsx'}
            </p>
            <p className="mt-1 text-xs text-ink-faint">
              {nombreArchivo
                ? 'Haz clic de nuevo para cambiarlo'
                : 'Se procesa en tu navegador — nada se sube hasta que confirmes'}
            </p>
          </label>

          {errorArchivo && (
            <p
              role="alert"
              className="rounded-xl bg-danger-soft px-4 py-3 text-sm font-medium text-danger"
            >
              {errorArchivo}
            </p>
          )}

          {filas.length > 0 && (
            <div className="card overflow-hidden">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-4">
                <p className="text-sm text-ink-soft">
                  Vista previa: <strong className="text-ink">{filas.length}</strong> filas
                  {descartadas > 0 && (
                    <span className="text-warning"> · {descartadas} sin alumno (ignoradas)</span>
                  )}
                </p>
                <div className="flex gap-2">
                  <button onClick={limpiar} className="btn btn-ghost px-4 py-2">
                    Cancelar
                  </button>
                  <button
                    onClick={() => enviar.mutate(filas)}
                    disabled={enviar.isPending}
                    className="btn btn-primary px-5 py-2"
                  >
                    {enviar.isPending ? 'Enviando…' : `Confirmar y enviar (${filas.length})`}
                  </button>
                </div>
              </div>
              {enviar.error && (
                <p
                  role="alert"
                  className="mx-5 mt-4 rounded-xl bg-danger-soft px-4 py-3 text-sm font-medium text-danger"
                >
                  No se pudo enviar: {enviar.error.message}
                </p>
              )}
              <div className="max-h-96 overflow-y-auto overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="sticky top-0 bg-paper">
                    <tr className="border-b border-line text-left">
                      <th className="px-5 py-3 text-xs font-bold uppercase tracking-wider text-ink-faint">
                        Alumno
                      </th>
                      <th className="px-5 py-3 text-xs font-bold uppercase tracking-wider text-ink-faint">
                        Asistencia
                      </th>
                      <th className="px-5 py-3 text-xs font-bold uppercase tracking-wider text-ink-faint">
                        Promedio
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {filas.map((fila, i) => (
                      <tr key={i} className="border-b border-line/50 last:border-0">
                        <td className="px-5 py-2.5 font-medium text-ink">{fila.alumno}</td>
                        <td className="px-5 py-2.5 text-ink-soft">
                          {formatearNumero(fila.asistencia_pct, '%')}
                        </td>
                        <td className="px-5 py-2.5 text-ink-soft">
                          {formatearNumero(fila.promedio_notas)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  )
}
