-- ============================================================
-- Puente / VigIA — Captura de observaciones por Telegram (Fase 8)
-- Ejecutar en el SQL Editor de Supabase DESPUÉS de 00, 01 y 02.
--
-- Guarda el chat de Telegram del profesor que reporta a un alumno,
-- para que las preguntas de seguimiento post-reunión se le envíen
-- automáticamente sin que la coordinadora busque ningún chat ID.
-- ============================================================

ALTER TABLE observaciones
  ADD COLUMN IF NOT EXISTS chat_id TEXT;

-- Búsqueda rápida del último profesor que reportó a un alumno
CREATE INDEX IF NOT EXISTS idx_observaciones_alumno_chat
  ON observaciones (alumno, fecha DESC)
  WHERE chat_id IS NOT NULL;
