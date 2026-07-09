/**
 * Marca EduAlerta: isotipo (birrete con señal de alerta, /public/edualerta.png)
 * sobre una loseta blanca para que funcione igual en fondos claros y oscuros.
 * - claro: wordmark en crema (para fondos noche)
 * - compacto: oculta el wordmark en pantallas pequeñas
 */
export default function Logo({
  claro = false,
  compacto = false,
}: {
  claro?: boolean
  compacto?: boolean
}) {
  return (
    <span className="flex items-center gap-2">
      <span
        className={`grid h-9 w-9 shrink-0 place-items-center overflow-hidden rounded-xl bg-white p-1 ${
          claro ? '' : 'border border-line/70'
        }`}
      >
        <img src="/edualerta.png" alt="EduAlerta" className="h-full w-full object-contain" />
      </span>
      <span
        className={`font-display text-xl font-semibold tracking-tight ${
          claro ? 'text-cream' : 'text-ink'
        } ${compacto ? 'hidden sm:inline' : ''}`}
      >
        EduAlerta
      </span>
    </span>
  )
}
