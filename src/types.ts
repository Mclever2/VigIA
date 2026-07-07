export type Prioridad = 'alta' | 'media' | 'baja'
export type EstadoCaso = 'pendiente' | 'aprobada' | 'cerrada'

export interface Sugerencia {
  alumno: string
  numero_senales: number | null
  sugerencia: string | null
  prioridad: string | null
  actualizado_en: string | null
  estado: EstadoCaso
  resultado: string | null
  asistencia_inicial: number | null
  promedio_inicial: number | null
}

export interface Observacion {
  id: number
  alumno: string
  canal: string | null
  remitente: string | null
  texto: string | null
  fecha: string | null
}

export interface NotaAsistencia {
  id: number
  alumno: string
  fecha_corte: string
  asistencia_pct: number | null
  promedio_notas: number | null
  creado_en: string
}

/** Normaliza el texto libre de prioridad a alta/media/baja (media por defecto). */
export function normalizarPrioridad(prioridad: string | null): Prioridad {
  const p = (prioridad ?? '').trim().toLowerCase()
  if (p.startsWith('alta') || p === 'urgente' || p === 'roja') return 'alta'
  if (p.startsWith('baja') || p === 'verde') return 'baja'
  return 'media'
}
