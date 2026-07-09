-- ============================================================
-- Puente / VigIA — Tablas base
-- Ejecuta esto PRIMERO, solo si tu proyecto de Supabase todavía
-- NO tiene las tablas observaciones y sugerencias (las que alimenta
-- el workflow de captura de n8n).
--
-- Es idempotente: si las tablas ya existen, no las toca (IF NOT
-- EXISTS) y puedes ejecutarlo igual sin romper nada.
--
-- Orden completo:  00_tablas_base  →  01_extension_esquema  →  02_nota2_esquema
-- ============================================================

-- Observaciones que mandan los profesores por WhatsApp/Telegram
-- (las escribe el workflow de captura de n8n).
CREATE TABLE IF NOT EXISTS observaciones (
  id BIGSERIAL PRIMARY KEY,
  alumno TEXT NOT NULL,
  canal TEXT,
  remitente TEXT,
  texto TEXT,
  fecha TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_observaciones_alumno ON observaciones (alumno, fecha);

-- Casos/sugerencias por alumno (una fila por alumno; el LLM la genera
-- y actualiza). alumno es la clave primaria.
CREATE TABLE IF NOT EXISTS sugerencias (
  alumno TEXT PRIMARY KEY,
  numero_senales INTEGER NOT NULL DEFAULT 0,
  sugerencia TEXT,
  prioridad TEXT,
  actualizado_en TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Activa RLS en sugerencias: las políticas "solo autenticado" que crea
-- 01_extension_esquema.sql solo surten efecto si RLS está habilitado.
-- (n8n escribe por conexión directa a Postgres y no le afecta.)
ALTER TABLE sugerencias ENABLE ROW LEVEL SECURITY;
