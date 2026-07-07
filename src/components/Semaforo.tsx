import { normalizarPrioridad } from '../types'

const estilos = {
  alta: { punto: 'bg-red-500', chip: 'bg-red-50 text-red-700', texto: 'Alta' },
  media: { punto: 'bg-amber-400', chip: 'bg-amber-50 text-amber-700', texto: 'Media' },
  baja: { punto: 'bg-green-500', chip: 'bg-green-50 text-green-700', texto: 'Baja' },
} as const

export default function Semaforo({ prioridad }: { prioridad: string | null }) {
  const nivel = estilos[normalizarPrioridad(prioridad)]
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ${nivel.chip}`}
    >
      <span className={`h-2 w-2 rounded-full ${nivel.punto}`} />
      {nivel.texto}
    </span>
  )
}
