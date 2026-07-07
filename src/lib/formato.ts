export function formatearFecha(valor: string | null, conHora = false): string {
  if (!valor) return '—'
  const fecha = new Date(valor)
  if (Number.isNaN(fecha.getTime())) return valor
  return fecha.toLocaleDateString('es', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    ...(conHora ? { hour: '2-digit', minute: '2-digit' } : {}),
  })
}

export function formatearNumero(valor: number | null, sufijo = ''): string {
  if (valor === null || valor === undefined) return '—'
  return `${Number(valor).toLocaleString('es', { maximumFractionDigits: 1 })}${sufijo}`
}
