import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import Logo from '../components/Logo'
import {
  TrafficCone,
  MessageCircle,
  Sparkles,
  CalendarPlus,
  BarChart2,
  Target,
  type LucideIcon,
} from 'lucide-react'

/* ─── Mockup del panel para el hero (hecho con divs, sin imágenes) ─── */
function HeroMockup() {
  const casos = [
    { nombre: 'Juan Pérez · 8vo B', señales: 4, nivel: 'bg-danger', chip: 'Alta', chipCls: 'bg-danger-soft text-danger' },
    { nombre: 'María Quispe · 7mo A', señales: 2, nivel: 'bg-warning', chip: 'Media', chipCls: 'bg-warning-soft text-warning' },
    { nombre: 'Luis Torres · 8vo A', señales: 1, nivel: 'bg-positive', chip: 'Baja', chipCls: 'bg-positive-soft text-positive' },
  ]
  return (
    <div className="relative mx-auto max-w-3xl">
      {/* Chips flotantes */}
      <div className="absolute -left-4 top-8 z-10 hidden -rotate-3 rounded-2xl bg-paper px-4 py-3 shadow-pop md:block">
        <p className="text-xs font-semibold text-ink-faint">Asistencia</p>
        <p className="text-sm font-bold text-ink">
          78% → <span className="text-positive">91% ▲</span>
        </p>
      </div>
      <div className="absolute -right-6 top-24 z-10 hidden rotate-2 rounded-2xl bg-night px-4 py-3 text-cream shadow-pop md:block">
        <p className="text-xs font-semibold opacity-60">Telegram</p>
        <p className="text-sm font-semibold">"Juan anda distraído…"</p>
      </div>
      <div className="absolute -bottom-5 left-10 z-10 hidden rotate-1 rounded-full bg-positive px-4 py-2 text-sm font-bold text-white shadow-pop md:flex items-center gap-1.5">
        <CheckIcon className="h-3.5 w-3.5" /> Caso cerrado con mejora
      </div>

      {/* Ventana */}
      <div className="rounded-[1.75rem] bg-night p-2.5 shadow-pop">
        <div className="overflow-hidden rounded-3xl bg-cream">
          <div className="flex items-center gap-1.5 border-b border-line bg-paper px-4 py-3">
            <span className="h-2.5 w-2.5 rounded-full bg-danger/70" />
            <span className="h-2.5 w-2.5 rounded-full bg-warning/70" />
            <span className="h-2.5 w-2.5 rounded-full bg-positive/70" />
            <span className="ml-3 rounded-full bg-cream px-3 py-1 text-[11px] font-medium text-ink-faint">
              EduAlerta — casos de hoy
            </span>
          </div>
          <div className="space-y-2.5 p-4 sm:p-6">
            {casos.map((c) => (
              <div key={c.nombre} className="card flex items-center justify-between gap-3 p-4">
                <div className="flex items-center gap-3">
                  <span className={`h-3 w-3 rounded-full ${c.nivel}`} />
                  <div>
                    <p className="text-sm font-semibold text-ink">{c.nombre}</p>
                    <p className="text-xs text-ink-faint">{c.señales} señales de profesores</p>
                  </div>
                </div>
                <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${c.chipCls}`}>
                  {c.chip}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

/** Mini icono de check para uso inline */
function CheckIcon({ className }: { className?: string }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round"
      className={className ?? 'h-4 w-4'}>
      <polyline points="20 6 9 17 4 12" />
    </svg>
  )
}

const PASOS = [
  {
    n: '01',
    titulo: 'El profesor avisa como siempre',
    texto:
      'Un mensaje corto por Telegram — "Juan anda distraído" — basta. Sin formularios, sin apps nuevas que aprender.',
  },
  {
    n: '02',
    titulo: 'EduAlerta arma el caso',
    texto:
      'Cruza la señal con notas, asistencia e historial, le pone prioridad en un semáforo y propone un plan de acción concreto.',
  },
  {
    n: '03',
    titulo: 'Tú decides y el sistema sigue',
    texto:
      'Apruebas o ajustas el plan, agendas reuniones con un clic, y EduAlerta vigila los datos hasta confirmar la mejora.',
  },
]

const FUNCIONES: { Icon: LucideIcon; titulo: string; texto: string }[] = [
  {
    Icon: TrafficCone,
    titulo: 'Semáforo de prioridad',
    texto: 'Rojo, amarillo o verde: de un vistazo sabes por quién empezar hoy.',
  },
  {
    Icon: MessageCircle,
    titulo: 'Alertas por Telegram',
    texto: 'Los profesores reportan por el chat que ya usan. Cero fricción.',
  },
  {
    Icon: Sparkles,
    titulo: 'Planes redactados con IA',
    texto: 'Cada caso llega con una sugerencia accionable lista para ajustar y aprobar.',
  },
  {
    Icon: CalendarPlus,
    titulo: 'Reuniones con un toque',
    texto: 'Cita a la familia por Telegram o correo; pueden confirmar o proponer otra fecha desde el chat.',
  },
  {
    Icon: BarChart2,
    titulo: 'Notas y asistencia',
    texto: 'Sube el Excel de siempre y el sistema detecta solo quién empeora y quién mejora.',
  },
  {
    Icon: Target,
    titulo: 'Cierre con evidencia',
    texto: 'Cada caso cerrado muestra el antes y el después, y qué plan logró la mejora.',
  },
]

export default function Landing() {
  const { session } = useAuth()

  return (
    <div className="min-h-screen bg-cream">
      {/* ─── Nav ─── */}
      <header className="sticky top-0 z-40 border-b border-line/60 bg-cream/80 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link to="/">
            <Logo />
          </Link>
          <nav className="hidden items-center gap-7 text-sm font-medium text-ink-soft md:flex">
            <a href="#como-funciona" className="hover:text-ink transition-colors">
              Cómo funciona
            </a>
            <a href="#funciones" className="hover:text-ink transition-colors">
              Funciones
            </a>
            <a href="#resultados" className="hover:text-ink transition-colors">
              Resultados
            </a>
          </nav>
          <div className="flex items-center gap-2.5">
            {session ? (
              <Link to="/app" className="btn btn-primary px-5 py-2">
                Ir al panel
              </Link>
            ) : (
              <>
                <Link to="/login" className="btn btn-ghost px-4 py-2">
                  Iniciar sesión
                </Link>
                <Link to="/registro" className="btn btn-primary px-5 py-2">
                  Crear cuenta
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* ─── Hero ─── */}
      <section className="mx-auto max-w-6xl px-4 pb-20 pt-14 sm:px-6 sm:pt-20">
        <div className="mx-auto max-w-3xl text-center">
          <h1 className="font-display text-4xl font-semibold leading-[1.08] tracking-tight text-ink sm:text-6xl">
            Ningún estudiante
            <br />
            se queda atrás sin que
            <br />
            <em className="text-primary not-italic">alguien lo note</em>
          </h1>
          <p className="mx-auto mt-6 max-w-xl text-base leading-relaxed text-ink-soft sm:text-lg">
            EduAlerta convierte los avisos de tus profesores y los datos de asistencia en casos
            con prioridad, plan de acción y seguimiento — hasta confirmar que el estudiante
            mejoró.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Link to="/registro" className="btn btn-primary px-7 py-3 text-base">
              Empezar ahora
            </Link>
            <a href="#como-funciona" className="btn btn-outline px-7 py-3 text-base">
              Ver cómo funciona
            </a>
          </div>
        </div>
        <div className="mt-14 sm:mt-16">
          <HeroMockup />
        </div>
      </section>

      {/* ─── Cómo funciona ─── */}
      <section id="como-funciona" className="bg-paper py-20 sm:py-24">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="text-center">
            <p className="kicker">Cómo funciona</p>
            <h2 className="mx-auto mt-3 max-w-2xl font-display text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
              Del “me preocupa este alumno” a un caso resuelto
            </h2>
          </div>
          <div className="mt-12 grid gap-5 md:grid-cols-3">
            {PASOS.map((paso) => (
              <div
                key={paso.n}
                className="rounded-3xl border border-line/70 bg-cream p-7 transition-shadow hover:shadow-card"
              >
                <span className="font-display text-4xl font-semibold text-primary/30">
                  {paso.n}
                </span>
                <h3 className="mt-4 font-display text-xl font-semibold text-ink">{paso.titulo}</h3>
                <p className="mt-2.5 text-sm leading-relaxed text-ink-soft">{paso.texto}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ─── Funciones ─── */}
      <section id="funciones" className="py-20 sm:py-24">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="text-center">
            <p className="kicker">Qué incluye</p>
            <h2 className="mx-auto mt-3 max-w-2xl font-display text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
              Todo el acompañamiento, en un solo lugar
            </h2>
          </div>
          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {FUNCIONES.map((f) => (
              <div key={f.titulo} className="card p-6">
                <span className="grid h-11 w-11 place-items-center rounded-2xl bg-primary-soft text-primary">
                  <f.Icon className="h-5 w-5" />
                </span>
                <h3 className="mt-4 text-base font-bold text-ink">{f.titulo}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-ink-soft">{f.texto}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ─── Resultados ─── */}
      <section id="resultados" className="pb-20 sm:pb-24">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="grid gap-5 md:grid-cols-5">
            <div className="flex flex-col justify-between rounded-3xl bg-primary p-8 text-white md:col-span-2">
              <p className="kicker !text-white/60">Seguimiento medible</p>
              <div className="mt-10">
                <p className="font-display text-6xl font-semibold sm:text-7xl">100%</p>
                <p className="mt-2 text-sm font-medium leading-relaxed text-white/80">
                  de los casos con evidencia de inicio a fin: qué pasó, qué se hizo y cuánto mejoró.
                </p>
              </div>
            </div>
            <div className="flex flex-col justify-between rounded-3xl bg-night p-8 text-cream md:col-span-3">
              <p className="font-display text-2xl font-medium leading-snug sm:text-3xl">
                “SIAGIE guarda el dato. EduAlerta te dice qué hacer con él — y comprueba que
                funcionó.”
              </p>
              <div className="mt-8 flex items-center gap-3">
                <span className="grid h-10 w-10 place-items-center overflow-hidden rounded-full bg-white p-1">
                  <img src="/edualerta.png" alt="EduAlerta" className="h-full w-full object-contain" />
                </span>
                <div>
                  <p className="text-sm font-semibold">Hecho para coordinación escolar</p>
                  <p className="text-xs text-cream/60">Tutoría · Psicología · Dirección</p>
                </div>
              </div>
            </div>
          </div>

          {/* CTA final */}
          <div className="mt-5 rounded-3xl bg-paper px-8 py-12 text-center shadow-card sm:py-16">
            <h2 className="mx-auto max-w-xl font-display text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
              Empieza a acompañar mejor esta misma semana
            </h2>
            <p className="mx-auto mt-3 max-w-md text-sm text-ink-soft sm:text-base">
              Crea tu cuenta, carga tu primer corte de notas y deja que las señales lleguen solas.
            </p>
            <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
              <Link to="/registro" className="btn btn-primary px-7 py-3 text-base">
                Crear cuenta gratis
              </Link>
              <Link to="/login" className="btn btn-ghost px-5 py-3">
                Ya tengo cuenta →
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ─── Footer ─── */}
      <footer className="bg-night text-cream">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-6 px-4 py-10 sm:flex-row sm:px-6">
          <Logo claro />
          <p className="text-xs text-cream/50">
            EduAlerta — acompañamiento estudiantil con seguimiento real. © {new Date().getFullYear()}
          </p>
          <div className="flex gap-5 text-xs font-medium text-cream/70">
            <a href="#como-funciona" className="hover:text-cream transition-colors">
              Cómo funciona
            </a>
            <a href="#funciones" className="hover:text-cream transition-colors">
              Funciones
            </a>
            <Link to="/login" className="hover:text-cream transition-colors">
              Iniciar sesión
            </Link>
          </div>
        </div>
      </footer>
    </div>
  )
}
