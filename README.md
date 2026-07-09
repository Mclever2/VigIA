# Puente — Frontend (VigIA)

Panel web para la coordinación escolar: revisa los casos que genera el
sistema de observaciones (WhatsApp/Telegram → n8n → Supabase), aprueba y
ajusta sugerencias, cierra casos y carga cortes de notas y asistencia.

**Stack:** Vite + React + TypeScript · Tailwind CSS · Supabase (Postgres +
Auth) · TanStack Query · SheetJS (xlsx) · n8n (webhooks + Telegram) · Cloud Run.

## Estructura

```
src/                  Frontend — landing pública (/), login (/login), registro (/registro)
                      y panel protegido (/app): casos de hoy, panorama, detalle,
                      cerrados y cargar datos
sql/                  00_tablas_base.sql        → crea observaciones y sugerencias (si no existen)
                      01_extension_esquema.sql  → columnas de estado, notas_asistencia, RLS
                      02_nota2_esquema.sql      → reuniones, escalamiento y encuestas
n8n/                  5 workflows para importar en n8n Cloud (+ README con pasos)
Dockerfile, nginx.conf, cloudbuild.yaml   Despliegue en Cloud Run
```

## Puesta en marcha (pasos manuales pendientes)

1. **Supabase — esquema:** ejecuta en orden en el SQL Editor del proyecto:
   `sql/00_tablas_base.sql` (crea `observaciones` y `sugerencias` si aún no
   existen), luego `sql/01_extension_esquema.sql` y luego
   `sql/02_nota2_esquema.sql`. Si te sale `relation "sugerencias" does not
   exist`, es justo porque te saltaste el paso 00.
2. **Supabase — cuentas:** la app tiene registro público en `/registro`
   (Supabase Auth envía correo de confirmación). También puedes crear
   cuentas a mano en Authentication → Users → Add user. ⚠️ Con las
   políticas RLS actuales, cualquier cuenta registrada ve todos los
   datos: si el acceso debe ser solo para el equipo del colegio,
   desactiva los registros en Authentication → Sign In / Up cuando
   termine la etapa de pruebas.
3. **n8n:** importa los cinco workflows de `n8n/` y sigue `n8n/README.md`
   (credenciales de Postgres/Gmail/Telegram/Anthropic, bot de Telegram,
   correo destinatario, activar, copiar URLs de webhook).
4. **Variables:** copia `.env.example` a `.env` y llena:
   - `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY` (Dashboard → Settings → API)
   - `VITE_N8N_CERRAR_CASO_URL`, `VITE_N8N_CARGAR_NOTAS_URL`,
     `VITE_N8N_AGENDAR_REUNION_URL`, `VITE_N8N_ENCUESTA_URL` (paso 3)
5. **Desarrollo local:** `npm install && npm run dev`

## Despliegue en Cloud Run

Las variables `VITE_*` se compilan dentro del bundle en `vite build`, así
que deben existir **antes del build** (build args), no como env vars de
runtime del contenedor.

Mismo esquema que mentoria-web (Cloud Build construye la imagen con las
VITE_* como build-args, Cloud Run la sirve con nginx). Los valores reales ya
están como `substitutions` por defecto en `cloudbuild.yaml`:

```bash
gcloud config set project mentoria-upao-2026   # o el proyecto que uses

# 1) Construir y subir la imagen (lee cloudbuild.yaml con los valores ya puestos)
gcloud builds submit . --config cloudbuild.yaml

# 2) Desplegar en Cloud Run
gcloud run deploy edualerta \
  --image gcr.io/mentoria-upao-2026/edualerta \
  --region us-central1 \
  --memory 256Mi --cpu 1 --min-instances 0 \
  --allow-unauthenticated --port 8080
```

Para actualizar la app: repite los pasos 1 y 2. Si cambia un webhook de n8n,
edita la substitution en `cloudbuild.yaml` y reconstruye.

Después del primer deploy: en Supabase → Authentication → URL Configuration,
pon la URL del servicio como **Site URL** (para los correos de confirmación
de registro).

La anon key de Supabase es pública por diseño (el acceso real lo controlan
las políticas RLS + login); los webhooks de n8n también terminan visibles en
el bundle del navegador, así que no hay secreto nuevo en `cloudbuild.yaml`.
La `sb_secret` y las credenciales de n8n NUNCA van aquí.

## Flujo del sistema

1. Profesores mandan observaciones por WhatsApp/Telegram → workflow n8n
   existente las guarda en `observaciones` y genera/actualiza `sugerencias`
   con un LLM. (Ese workflow no se toca.)
2. La coordinadora entra al panel: en **Panorama** ve las notas/asistencia de
   cada alumno con un semáforo (ordenable por "quién tiene más señales" o por
   asistencia más baja); en **Casos de hoy** ve los casos abiertos, abre el
   detalle, **aprueba** (se guarda la línea base de asistencia/promedio),
   **ajusta** el plan y asigna una **persona responsable**.
3. Dentro del caso puede **agendar reuniones** (aviso por Telegram con botones
   para confirmar o pedir otra fecha, o por Gmail) y **hacer preguntas al
   docente**; las respuestas y reprogramaciones vuelven solas por el bot de
   Telegram.
4. Con el caso aprobado puede **cerrarlo** con un resultado → webhook n8n
   actualiza Supabase y avisa por Gmail.
5. Periódicamente sube el .xlsx de **notas y asistencia** → webhook n8n
   inserta el corte y aplica detección automática:
   - cierra casos que mejoraron respecto a su línea base;
   - marca como **`estancada`** los casos aprobados que empeoraron, para que
     la coordinadora los **escale** a otra persona (p. ej. psicología) con un
     nuevo plan y una línea base fresca;
   - abre casos `pendiente` nuevos cuando los datos de un alumno sin caso
     empeoran.
6. El **caso cerrado** muestra la mejora antes/después (asistencia y promedio)
   y el plan que la logró, como referencia para casos futuros.
