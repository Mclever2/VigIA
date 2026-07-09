-- ============================================================
-- Puente / VigIA — Esquema NOTA 2 (Fase 7)
-- Reuniones, escalamiento a otra persona y preguntas al docente.
-- Pegar en el SQL Editor de Supabase DESPUÉS de 01_extension_esquema.sql.
-- n8n sigue escribiendo por conexión directa a Postgres: las políticas
-- RLS solo controlan el acceso desde el frontend.
-- ============================================================

-- 1) sugerencias: responsable del caso + estado 'estancada' + motivo
ALTER TABLE sugerencias
  ADD COLUMN IF NOT EXISTS responsable TEXT,
  ADD COLUMN IF NOT EXISTS nota_estancada TEXT;

-- Ampliar el CHECK de estado para incluir 'estancada'
-- (caso aprobado que, tras nuevas notas, NO mejoró y necesita otro plan
--  posiblemente con otra persona — p. ej. psicología en vez de tutoría).
ALTER TABLE sugerencias DROP CONSTRAINT IF EXISTS sugerencias_estado_check;
ALTER TABLE sugerencias
  ADD CONSTRAINT sugerencias_estado_check
  CHECK (estado IN ('pendiente','aprobada','estancada','cerrada'));

-- 2) Reuniones del caso (citaciones + reprogramación por Telegram)
CREATE TABLE IF NOT EXISTS reuniones (
  id BIGSERIAL PRIMARY KEY,
  alumno TEXT NOT NULL,
  fecha_reunion TIMESTAMPTZ NOT NULL,
  lugar TEXT,
  con_quien TEXT,                -- p. ej. "familia + tutora" / "psicóloga"
  canal TEXT,                    -- 'telegram' | 'gmail'
  destinatario TEXT,             -- chat_id de Telegram o correo
  estado TEXT NOT NULL DEFAULT 'propuesta'
    CHECK (estado IN ('propuesta','confirmada','reprogramada','realizada','cancelada')),
  notas TEXT,
  creado_en TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_reuniones_alumno ON reuniones (alumno, fecha_reunion);
CREATE INDEX IF NOT EXISTS idx_reuniones_destinatario ON reuniones (destinatario, estado);

ALTER TABLE reuniones ENABLE ROW LEVEL SECURITY;
CREATE POLICY "lectura autenticada reuniones" ON reuniones
  FOR SELECT USING (auth.role() = 'authenticated');
CREATE POLICY "insert autenticada reuniones" ON reuniones
  FOR INSERT WITH CHECK (auth.role() = 'authenticated');
CREATE POLICY "update autenticada reuniones" ON reuniones
  FOR UPDATE USING (auth.role() = 'authenticated')
  WITH CHECK (auth.role() = 'authenticated');

-- 3) Preguntas al docente sobre el desempeño del alumno
CREATE TABLE IF NOT EXISTS encuestas_docente (
  id BIGSERIAL PRIMARY KEY,
  alumno TEXT NOT NULL,
  docente TEXT,
  canal TEXT,                    -- 'telegram' | 'gmail'
  destinatario TEXT,             -- chat_id de Telegram o correo del docente
  preguntas JSONB NOT NULL DEFAULT '[]'::jsonb,
  respuestas TEXT,               -- respuesta libre del docente
  estado TEXT NOT NULL DEFAULT 'enviada'
    CHECK (estado IN ('enviada','respondida')),
  creado_en TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  respondido_en TIMESTAMPTZ
);
CREATE INDEX IF NOT EXISTS idx_encuestas_alumno ON encuestas_docente (alumno, creado_en);
CREATE INDEX IF NOT EXISTS idx_encuestas_destinatario ON encuestas_docente (destinatario, estado);

ALTER TABLE encuestas_docente ENABLE ROW LEVEL SECURITY;
CREATE POLICY "lectura autenticada encuestas" ON encuestas_docente
  FOR SELECT USING (auth.role() = 'authenticated');
CREATE POLICY "insert autenticada encuestas" ON encuestas_docente
  FOR INSERT WITH CHECK (auth.role() = 'authenticated');
