import { ETIQUETA_ESTADO, type EstadoCaso } from '../types'

const estilos: Record<EstadoCaso, string> = {
  pendiente: 'bg-cream-deep text-ink-soft',
  aprobada: 'bg-primary-soft text-primary',
  estancada: 'bg-warning-soft text-warning',
  cerrada: 'bg-positive-soft text-positive',
}

export default function EstadoBadge({ estado }: { estado: EstadoCaso }) {
  return (
    <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${estilos[estado]}`}>
      {ETIQUETA_ESTADO[estado]}
    </span>
  )
}
