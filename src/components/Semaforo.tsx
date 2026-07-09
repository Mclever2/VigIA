import { normalizarPrioridad } from '../types'

const estilos = {
  alta: { punto: 'bg-danger', chip: 'bg-danger-soft text-danger', texto: 'Alta' },
  media: { punto: 'bg-warning', chip: 'bg-warning-soft text-warning', texto: 'Media' },
  baja: { punto: 'bg-positive', chip: 'bg-positive-soft text-positive', texto: 'Baja' },
} as const

export default function Semaforo({ prioridad }: { prioridad: string | null }) {
  const nivel = estilos[normalizarPrioridad(prioridad)]
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-bold ${nivel.chip}`}
    >
      <span className={`h-2 w-2 rounded-full ${nivel.punto}`} />
      {nivel.texto}
    </span>
  )
}
