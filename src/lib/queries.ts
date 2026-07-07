import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { supabase } from './supabase'
import {
  normalizarPrioridad,
  type NotaAsistencia,
  type Observacion,
  type Sugerencia,
} from '../types'

const ORDEN_PRIORIDAD = { alta: 0, media: 1, baja: 2 } as const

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
