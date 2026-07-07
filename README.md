# Puente — Frontend (VigIA)

Panel web para la coordinación escolar: revisa los casos que genera el
sistema de observaciones (WhatsApp/Telegram → n8n → Supabase), aprueba y
ajusta sugerencias, cierra casos y carga cortes de notas y asistencia.

**Stack:** Vite + React + TypeScript · Tailwind CSS · Supabase (Postgres +
Auth) · TanStack Query · SheetJS (xlsx) · n8n (webhooks) · Cloud Run.

## Estructura

```
src/                  Frontend (páginas: login, casos de hoy, detalle, cerrados, cargar datos)
sql/                  01_extension_esquema.sql → pegar en el SQL Editor de Supabase
n8n/                  Workflows nuevos para importar en n8n Cloud (+ README con pasos)
Dockerfile, nginx.conf, cloudbuild.yaml   Despliegue en Cloud Run
```

## Puesta en marcha (pasos manuales pendientes)

1. **Supabase — esquema:** ejecuta `sql/01_extension_esquema.sql` en el SQL
   Editor del proyecto.
2. **Supabase — usuaria:** crea la cuenta de la coordinadora en
   Authentication → Users → Add user (email + password). No hay registro
   público en la app.
3. **n8n:** importa los dos workflows de `n8n/` y sigue `n8n/README.md`
   (credenciales, correo destinatario de Gmail, activar, copiar URLs de
   webhook).
4. **Variables:** copia `.env.example` a `.env` y llena:
   - `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY` (Dashboard → Settings → API)
   - `VITE_N8N_CERRAR_CASO_URL` y `VITE_N8N_CARGAR_NOTAS_URL` (paso 3)
5. **Desarrollo local:** `npm install && npm run dev`

## Despliegue en Cloud Run

Las variables `VITE_*` se compilan dentro del bundle en `vite build`, así
que deben existir **antes del build** (build args), no como env vars de
runtime del contenedor.

Opción directa con Docker + gcloud (elige PROYECTO y REGION):

```bash
gcloud auth login && gcloud config set project PROYECTO
gcloud artifacts repositories create puente --repository-format=docker --location=REGION  # solo la primera vez

docker build \
  --build-arg VITE_SUPABASE_URL=... \
  --build-arg VITE_SUPABASE_ANON_KEY=... \
  --build-arg VITE_N8N_CERRAR_CASO_URL=... \
  --build-arg VITE_N8N_CARGAR_NOTAS_URL=... \
  -t REGION-docker.pkg.dev/PROYECTO/puente/puente:v1 .

docker push REGION-docker.pkg.dev/PROYECTO/puente/puente:v1

gcloud run deploy puente \
  --image REGION-docker.pkg.dev/PROYECTO/puente/puente:v1 \
  --region REGION --platform managed --allow-unauthenticated --port 8080
```

O con Cloud Build usando `cloudbuild.yaml` (ver comentarios dentro del
archivo; ahí también se explica cómo usar Secret Manager en el paso de
build si no quieres pasar las URLs como substitutions).

La anon key de Supabase es pública por diseño (el acceso real lo controlan
las políticas RLS + login), pero aún así no la subas al repo: vive en tu
`.env` local y en la configuración del build.

## Flujo del sistema

1. Profesores mandan observaciones por WhatsApp/Telegram → workflow n8n
   existente las guarda en `observaciones` y genera/actualiza `sugerencias`
   con un LLM. (Ese workflow no se toca.)
2. La coordinadora entra al panel: ve **Casos de hoy** (semáforo por
   prioridad), abre el detalle, **aprueba** (se guarda la línea base de
   asistencia/promedio), **ajusta** el texto si hace falta.
3. Con el caso aprobado puede **cerrarlo** con un resultado → webhook n8n
   actualiza Supabase y avisa por Gmail.
4. Periódicamente sube el .xlsx de **notas y asistencia** → webhook n8n
   inserta el corte y aplica detección automática: cierra casos que
   mejoraron y abre casos nuevos cuando los datos empeoran.
