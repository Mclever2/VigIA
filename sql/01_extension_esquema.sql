-- ============================================================
-- Puente / VigIA — Extensión de esquema (Fase 0, Tarea 1)
-- Pegar y ejecutar en el SQL Editor de Supabase.
-- No modifica el workflow existente de n8n: n8n escribe por
-- conexión directa a Postgres y las políticas RLS no le afectan.
-- ============================================================

-- 1) Nuevas columnas en sugerencias (estado del caso + línea base)
ALTER TABLE sugerencias
  ADD COLUMN IF NOT EXISTS estado TEXT NOT NULL DEFAULT 'pendiente'
    CHECK (estado IN ('pendiente','aprobada','cerrada')),
  ADD COLUMN IF NOT EXISTS resultado TEXT,
  ADD COLUMN IF NOT EXISTS asistencia_inicial NUMERIC,
  ADD COLUMN IF NOT EXISTS promedio_inicial NUMERIC;

-- 2) Tabla de cortes de notas y asistencia
CREATE TABLE IF NOT EXISTS notas_asistencia (
  id BIGSERIAL PRIMARY KEY,
  alumno TEXT NOT NULL,
  fecha_corte DATE NOT NULL DEFAULT CURRENT_DATE,
  asistencia_pct NUMERIC,
  promedio_notas NUMERIC,
  creado_en TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_notas_asistencia_alumno
  ON notas_asistencia (alumno, fecha_corte);

-- 3) Login real: cerramos el acceso público y exigimos sesión
DROP POLICY IF EXISTS "lectura publica dashboard" ON sugerencias;

CREATE POLICY "lectura autenticada" ON sugerencias
  FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "escritura autenticada" ON sugerencias
  FOR UPDATE USING (auth.role() = 'authenticated')
  WITH CHECK (auth.role() = 'authenticated');

ALTER TABLE observaciones ENABLE ROW LEVEL SECURITY;
CREATE POLICY "lectura autenticada obs" ON observaciones
  FOR SELECT USING (auth.role() = 'authenticated');

ALTER TABLE notas_asistencia ENABLE ROW LEVEL SECURITY;
CREATE POLICY "lectura autenticada notas" ON notas_asistencia
  FOR SELECT USING (auth.role() = 'authenticated');
CREATE POLICY "escritura autenticada notas" ON notas_asistencia
  FOR INSERT WITH CHECK (auth.role() = 'authenticated');
