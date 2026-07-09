import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { supabase } from './supabase'
import {
  normalizarPrioridad,
  type EncuestaDocente,
  type NotaAsistencia,
  type Observacion,
  type Reunion,
  type Sugerencia,
} from '../types'

const ORDEN_PRIORIDAD = { alta: 0, media: 1, baja: 2 } as const

/** Fila del panorama de alumnos: último corte de datos + caso si existe. */
export interface FilaPanorama {
  alumno: string
  asistencia_pct: number | null
  promedio_notas: number | null
  fecha_corte: string | null
  numero_senales: number | null
  prioridad: string | null
  estado: Sugerencia['estado'] | null
}

export function useCasosActivos() {
  return useQuery({
    queryKey: ['sugerencias', 'activas'],
    queryFn: async (): Promise<Sugerencia[]> => {
      const { data, error } = await supabase
        .from('sugerencias')
        .select('*')
        .neq('estado', 'cerrada')
      if (error) throw new Error(error.message)
      return (data as Sugerencia[]).sort((a, b) => {
        const porPrioridad =
          ORDEN_PRIORIDAD[normalizarPrioridad(a.prioridad)] -
          ORDEN_PRIORIDAD[normalizarPrioridad(b.prioridad)]
        if (porPrioridad !== 0) return porPrioridad
        return (b.actualizado_en ?? '').localeCompare(a.actualizado_en ?? '')
      })
    },
  })
}

export function useCasosCerrados() {
  return useQuery({
    queryKey: ['sugerencias', 'cerradas'],
    queryFn: async (): Promise<Sugerencia[]> => {
      const { data, error } = await supabase
        .from('sugerencias')
        .select('*')
        .eq('estado', 'cerrada')
        .order('actualizado_en', { ascending: false })
      if (error) throw new Error(error.message)
      return data as Sugerencia[]
    },
  })
}

export function useCaso(alumno: string) {
  return useQuery({
    queryKey: ['sugerencias', 'caso', alumno],
    queryFn: async (): Promise<Sugerencia | null> => {
      const { data, error } = await supabase
        .from('sugerencias')
        .select('*')
        .eq('alumno', alumno)
        .maybeSingle()
      if (error) throw new Error(error.message)
      return data as Sugerencia | null
    },
  })
}

export function useObservaciones(alumno: string) {
  return useQuery({
    queryKey: ['observaciones', alumno],
    queryFn: async (): Promise<Observacion[]> => {
      const { data, error } = await supabase
        .from('observaciones')
        .select('*')
        .eq('alumno', alumno)
        .order('fecha', { ascending: false })
      if (error) throw new Error(error.message)
      return data as Observacion[]
    },
  })
}

export function useNotasAsistencia(alumno: string) {
  return useQuery({
    queryKey: ['notas_asistencia', alumno],
    queryFn: async (): Promise<NotaAsistencia[]> => {
      const { data, error } = await supabase
        .from('notas_asistencia')
        .select('*')
        .eq('alumno', alumno)
        .order('fecha_corte', { ascending: false })
        .order('id', { ascending: false })
        .limit(5)
      if (error) throw new Error(error.message)
      return data as NotaAsistencia[]
    },
  })
}

function useInvalidarCaso(alumno: string) {
  const queryClient = useQueryClient()
  return () => {
    void queryClient.invalidateQueries({ queryKey: ['sugerencias'] })
    void queryClient.invalidateQueries({ queryKey: ['sugerencias', 'caso', alumno] })
    void queryClient.invalidateQueries({ queryKey: ['panorama'] })
  }
}

/**
 * Aprobar: toma la fila MÁS RECIENTE de notas_asistencia del alumno como
 * línea base (asistencia_inicial / promedio_inicial; null si no hay datos)
 * y marca el caso como aprobado.
 */
export function useAprobarCaso(alumno: string) {
  const invalidar = useInvalidarCaso(alumno)
  return useMutation({
    mutationFn: async () => {
      const { data: nota, error: errNota } = await supabase
        .from('notas_asistencia')
        .select('asistencia_pct, promedio_notas')
        .eq('alumno', alumno)
        .order('fecha_corte', { ascending: false })
        .order('id', { ascending: false })
        .limit(1)
        .maybeSingle()
      if (errNota) throw new Error(errNota.message)

      const { error } = await supabase
        .from('sugerencias')
        .update({
          estado: 'aprobada',
          asistencia_inicial: nota?.asistencia_pct ?? null,
          promedio_inicial: nota?.promedio_notas ?? null,
          actualizado_en: new Date().toISOString(),
        })
        .eq('alumno', alumno)
      if (error) throw new Error(error.message)
    },
    onSuccess: invalidar,
  })
}

export function useAjustarSugerencia(alumno: string) {
  const invalidar = useInvalidarCaso(alumno)
  return useMutation({
    mutationFn: async (texto: string) => {
      const { error } = await supabase
        .from('sugerencias')
        .update({ sugerencia: texto, actualizado_en: new Date().toISOString() })
        .eq('alumno', alumno)
      if (error) throw new Error(error.message)
    },
    onSuccess: invalidar,
  })
}

/**
 * Cerrar caso: POST al webhook de n8n. n8n es quien actualiza Supabase
 * (estado='cerrada', resultado) y envía el aviso por Gmail.
 */
export function useCerrarCaso(alumno: string) {
  const invalidar = useInvalidarCaso(alumno)
  return useMutation({
    mutationFn: async (resultado: string) => {
      const url = import.meta.env.VITE_N8N_CERRAR_CASO_URL
      if (!url) throw new Error('Falta configurar VITE_N8N_CERRAR_CASO_URL en el .env.')
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ alumno, resultado }),
      })
      if (!res.ok) throw new Error(`El webhook respondió ${res.status}.`)
    },
    onSuccess: invalidar,
  })
}

/** Asignar / cambiar la persona responsable del caso (tutora, psicóloga…). */
export function useAsignarResponsable(alumno: string) {
  const invalidar = useInvalidarCaso(alumno)
  return useMutation({
    mutationFn: async (responsable: string) => {
      const { error } = await supabase
        .from('sugerencias')
        .update({ responsable: responsable.trim() || null, actualizado_en: new Date().toISOString() })
        .eq('alumno', alumno)
      if (error) throw new Error(error.message)
    },
    onSuccess: invalidar,
  })
}

/**
 * Escalar un caso que no mejoró: reasigna a otra persona, guarda un plan
 * nuevo y reinicia el ciclo (estado='aprobada' con línea base fresca desde
 * el último corte de notas). Sale del estado 'estancada'.
 */
export function useEscalarCaso(alumno: string) {
  const invalidar = useInvalidarCaso(alumno)
  return useMutation({
    mutationFn: async (datos: { responsable: string; plan: string }) => {
      const { data: nota, error: errNota } = await supabase
        .from('notas_asistencia')
        .select('asistencia_pct, promedio_notas')
        .eq('alumno', alumno)
        .order('fecha_corte', { ascending: false })
        .order('id', { ascending: false })
        .limit(1)
        .maybeSingle()
      if (errNota) throw new Error(errNota.message)

      const { error } = await supabase
        .from('sugerencias')
        .update({
          responsable: datos.responsable.trim() || null,
          sugerencia: datos.plan.trim(),
          estado: 'aprobada',
          nota_estancada: null,
          asistencia_inicial: nota?.asistencia_pct ?? null,
          promedio_inicial: nota?.promedio_notas ?? null,
          actualizado_en: new Date().toISOString(),
        })
        .eq('alumno', alumno)
      if (error) throw new Error(error.message)
    },
    onSuccess: invalidar,
  })
}

// ─────────────────────────── Reuniones ───────────────────────────

export function useReuniones(alumno: string) {
  return useQuery({
    queryKey: ['reuniones', alumno],
    queryFn: async (): Promise<Reunion[]> => {
      const { data, error } = await supabase
        .from('reuniones')
        .select('*')
        .eq('alumno', alumno)
        .order('fecha_reunion', { ascending: false })
      if (error) throw new Error(error.message)
      return data as Reunion[]
    },
  })
}

export interface NuevaReunion {
  alumno: string
  fecha_reunion: string
  con_quien: string
  lugar: string
  canal: 'telegram' | 'gmail'
  destinatario: string
  notas: string
}

/**
 * Agendar reunión: POST al webhook de n8n, que inserta la fila en
 * `reuniones` y envía la citación por Telegram (con botones para
 * confirmar o pedir otra fecha) o por Gmail.
 */
export function useAgendarReunion(alumno: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (datos: NuevaReunion) => {
      const url = import.meta.env.VITE_N8N_AGENDAR_REUNION_URL
      if (!url) throw new Error('Falta configurar VITE_N8N_AGENDAR_REUNION_URL en el .env.')
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(datos),
      })
      if (!res.ok) throw new Error(`El webhook respondió ${res.status}.`)
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['reuniones', alumno] }),
  })
}

/** Marcar una reunión como realizada/cancelada desde la app. */
export function useActualizarReunion(alumno: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (datos: { id: number; estado: Reunion['estado'] }) => {
      const { error } = await supabase
        .from('reuniones')
        .update({ estado: datos.estado })
        .eq('id', datos.id)
      if (error) throw new Error(error.message)
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['reuniones', alumno] }),
  })
}

// ─────────────────────── Encuestas al docente ───────────────────────

export function useEncuestas(alumno: string) {
  return useQuery({
    queryKey: ['encuestas', alumno],
    queryFn: async (): Promise<EncuestaDocente[]> => {
      const { data, error } = await supabase
        .from('encuestas_docente')
        .select('*')
        .eq('alumno', alumno)
        .order('creado_en', { ascending: false })
      if (error) throw new Error(error.message)
      return data as EncuestaDocente[]
    },
  })
}

export interface NuevaEncuesta {
  alumno: string
  docente: string
  canal: 'telegram' | 'gmail'
  destinatario: string
  preguntas: string[]
}

/**
 * Enviar preguntas al docente: POST al webhook de n8n, que inserta la
 * fila en `encuestas_docente` y envía las preguntas por Telegram/Gmail.
 * La respuesta del docente vuelve por el workflow entrante de Telegram.
 */
export function useEnviarEncuesta(alumno: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (datos: NuevaEncuesta) => {
      const url = import.meta.env.VITE_N8N_ENCUESTA_URL
      if (!url) throw new Error('Falta configurar VITE_N8N_ENCUESTA_URL en el .env.')
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(datos),
      })
      if (!res.ok) throw new Error(`El webhook respondió ${res.status}.`)
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['encuestas', alumno] }),
  })
}

// ─────────────────────── Panorama de alumnos ───────────────────────

/**
 * Panorama: último corte de notas/asistencia por alumno cruzado con su
 * caso (si tiene). Sirve para ver "quién tiene más señales" y quién está
 * en rojo por datos aunque nadie haya reportado. El cruce se hace en el
 * cliente (escala de un colegio; sin necesidad de RPC en Postgres).
 */
export function usePanoramaAlumnos() {
  return useQuery({
    queryKey: ['panorama'],
    queryFn: async (): Promise<FilaPanorama[]> => {
      const [notasRes, casosRes] = await Promise.all([
        supabase
          .from('notas_asistencia')
          .select('alumno, asistencia_pct, promedio_notas, fecha_corte')
          .order('fecha_corte', { ascending: false })
          .order('id', { ascending: false }),
        supabase.from('sugerencias').select('alumno, numero_senales, prioridad, estado'),
      ])
      if (notasRes.error) throw new Error(notasRes.error.message)
      if (casosRes.error) throw new Error(casosRes.error.message)

      const casos = new Map(
        (casosRes.data as Sugerencia[]).map((c) => [c.alumno, c]),
      )

      // Primer registro por alumno = el más reciente (ya viene ordenado).
      const ultimaNota = new Map<string, NotaAsistencia>()
      for (const nota of notasRes.data as NotaAsistencia[]) {
        if (!ultimaNota.has(nota.alumno)) ultimaNota.set(nota.alumno, nota)
      }

      const alumnos = new Set<string>([...ultimaNota.keys(), ...casos.keys()])
      return [...alumnos].map((alumno) => {
        const nota = ultimaNota.get(alumno)
        const caso = casos.get(alumno)
        return {
          alumno,
          asistencia_pct: nota?.asistencia_pct ?? null,
          promedio_notas: nota?.promedio_notas ?? null,
          fecha_corte: nota?.fecha_corte ?? null,
          numero_senales: caso?.numero_senales ?? null,
          prioridad: caso?.prioridad ?? null,
          estado: caso?.estado ?? null,
        }
      })
    },
  })
}
