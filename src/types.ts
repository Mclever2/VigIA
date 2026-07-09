export type Prioridad = 'alta' | 'media' | 'baja'
export type EstadoCaso = 'pendiente' | 'aprobada' | 'estancada' | 'cerrada'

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
  responsable: string | null
  nota_estancada: string | null
}

export type EstadoReunion =
  | 'propuesta'
  | 'confirmada'
  | 'reprogramada'
  | 'realizada'
  | 'cancelada'

export interface Reunion {
  id: number
  alumno: string
  fecha_reunion: string
  lugar: string | null
  con_quien: string | null
  canal: string | null
  destinatario: string | null
  estado: EstadoReunion
  notas: string | null
  creado_en: string
}

export interface EncuestaDocente {
  id: number
  alumno: string
  docente: string | null
  canal: string | null
  destinatario: string | null
  preguntas: string[]
  respuestas: string | null
  estado: 'enviada' | 'respondida'
  creado_en: string
  respondido_en: string | null
}

/** Etiqueta legible para el estado del caso. */
export const ETIQUETA_ESTADO: Record<EstadoCaso, string> = {
  pendiente: 'Pendiente',
  aprobada: 'Plan aprobado',
  estancada: 'Sin mejora',
  cerrada: 'Cerrada',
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
