import { useState, type ChangeEvent } from 'react'
import { useMutation } from '@tanstack/react-query'
import * as XLSX from 'xlsx'
import { formatearNumero } from '../lib/formato'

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
    <div className="space-y-4">
      <div>
        <h2 className="text-lg font-semibold text-slate-800">Cargar notas y asistencia</h2>
        <p className="text-sm text-slate-500 mt-1">
          Sube un archivo .xlsx con las columnas <code>alumno</code>,{' '}
          <code>asistencia_pct</code> y <code>promedio_notas</code>. Los datos se procesan en n8n,
          que además detecta mejoras y deterioros automáticamente.
        </p>
      </div>

      {enviar.isSuccess ? (
        <div className="bg-green-50 border border-green-200 rounded-xl p-5 text-center">
          <p className="text-green-800 font-medium">
            ¡Listo! Se enviaron {filas.length} filas de {nombreArchivo}.
          </p>
          <p className="text-sm text-green-700 mt-1">
            n8n está guardando los datos y revisando alertas. Los nuevos casos aparecerán en
            “Casos de hoy” en unos minutos.
          </p>
          <button
            onClick={limpiar}
            className="mt-3 rounded-lg border border-green-300 px-4 py-2 text-sm font-medium text-green-800 hover:bg-green-100"
          >
            Cargar otro archivo
          </button>
        </div>
      ) : (
        <>
          <label className="block bg-white border-2 border-dashed border-slate-300 rounded-xl p-8 text-center cursor-pointer hover:border-indigo-400">
            <input
              type="file"
              accept=".xlsx,.xls"
              onChange={(e) => void alElegirArchivo(e)}
              className="hidden"
            />
            <p className="text-slate-600 font-medium">
              {nombreArchivo ? nombreArchivo : 'Haz clic para elegir el archivo .xlsx'}
            </p>
            <p className="text-xs text-slate-400 mt-1">
              {nombreArchivo ? 'Haz clic de nuevo para cambiarlo' : 'Se procesa en tu navegador'}
            </p>
          </label>

          {errorArchivo && (
            <p role="alert" className="text-sm text-red-600 bg-red-50 rounded-lg px-3 py-2">
              {errorArchivo}
            </p>
          )}

          {filas.length > 0 && (
            <div className="bg-white rounded-xl border border-slate-200">
              <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between flex-wrap gap-2">
                <p className="text-sm text-slate-600">
                  Vista previa: <strong>{filas.length}</strong> filas
                  {descartadas > 0 && (
                    <span className="text-amber-600"> · {descartadas} sin alumno (ignoradas)</span>
                  )}
                </p>
                <div className="flex gap-2">
                  <button
                    onClick={limpiar}
                    className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm text-slate-600 hover:bg-slate-50"
                  >
                    Cancelar
                  </button>
                  <button
                    onClick={() => enviar.mutate(filas)}
                    disabled={enviar.isPending}
                    className="rounded-lg bg-indigo-600 text-white px-4 py-1.5 text-sm font-medium hover:bg-indigo-700 disabled:opacity-50"
                  >
                    {enviar.isPending ? 'Enviando…' : `Confirmar y enviar (${filas.length})`}
                  </button>
                </div>
              </div>
              {enviar.error && (
                <p role="alert" className="text-sm text-red-600 bg-red-50 mx-4 mt-3 rounded-lg px-3 py-2">
                  No se pudo enviar: {enviar.error.message}
                </p>
              )}
              <div className="overflow-x-auto max-h-96 overflow-y-auto">
                <table className="w-full text-sm">
                  <thead className="sticky top-0 bg-white">
                    <tr className="text-left text-slate-500 border-b border-slate-200">
                      <th className="px-4 py-2 font-medium">Alumno</th>
                      <th className="px-4 py-2 font-medium">Asistencia</th>
                      <th className="px-4 py-2 font-medium">Promedio</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filas.map((fila, i) => (
                      <tr key={i} className="border-b border-slate-100 last:border-0">
                        <td className="px-4 py-2 text-slate-800">{fila.alumno}</td>
                        <td className="px-4 py-2 text-slate-600">
                          {formatearNumero(fila.asistencia_pct, '%')}
                        </td>
                        <td className="px-4 py-2 text-slate-600">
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
