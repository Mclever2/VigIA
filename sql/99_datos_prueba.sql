-- ============================================================
-- Puente / VigIA — Datos de PRUEBA (opcional)
-- Ejecutar en el SQL Editor de Supabase DESPUÉS de 00, 01 y 02.
-- Crea un caso listo para probar el flujo completo sin esperar
-- a que un profesor mande una observación real.
--
-- Para limpiar todo al terminar las pruebas, ejecuta el bloque
-- "LIMPIEZA" del final.
-- ============================================================

-- Alumno Prueba: 2 observaciones de un profesor + caso pendiente
INSERT INTO observaciones (alumno, canal, remitente, texto, fecha) VALUES
  ('Alumno Prueba', 'telegram', 'Prof. Demo',
   'Se muestra distraído en clase y no entregó las últimas dos tareas.',
   NOW() - INTERVAL '3 days'),
  ('Alumno Prueba', 'telegram', 'Prof. Demo',
   'Hoy volvió a faltar, es la tercera falta de la semana.',
   NOW() - INTERVAL '1 day');

INSERT INTO sugerencias (alumno, numero_senales, sugerencia, prioridad, actualizado_en, estado)
VALUES (
  'Alumno Prueba', 2,
  'Conversar en privado con el alumno para entender qué está pasando. Citar a la familia esta semana para revisar las faltas. Coordinar con los profesores un seguimiento diario de asistencia durante 2 semanas.',
  'alta', NOW(), 'pendiente'
)
ON CONFLICT (alumno) DO UPDATE SET
  numero_senales = EXCLUDED.numero_senales,
  sugerencia    = EXCLUDED.sugerencia,
  prioridad     = EXCLUDED.prioridad,
  actualizado_en = NOW(),
  estado        = 'pendiente',
  resultado     = NULL,
  asistencia_inicial = NULL,
  promedio_inicial   = NULL,
  responsable   = NULL,
  nota_estancada = NULL;

-- Un corte de notas previo, para que "Aprobar" tenga línea base (78% / 11.5)
INSERT INTO notas_asistencia (alumno, fecha_corte, asistencia_pct, promedio_notas)
VALUES ('Alumno Prueba', CURRENT_DATE - 14, 78, 11.5);

-- ============================================================
-- LIMPIEZA (ejecutar solo al terminar las pruebas)
-- ============================================================
-- DELETE FROM encuestas_docente WHERE alumno IN ('Alumno Prueba', 'Ana Torres', 'Luis Ramos');
-- DELETE FROM reuniones        WHERE alumno IN ('Alumno Prueba', 'Ana Torres', 'Luis Ramos');
-- DELETE FROM notas_asistencia WHERE alumno IN ('Alumno Prueba', 'Ana Torres', 'Luis Ramos');
-- DELETE FROM sugerencias      WHERE alumno IN ('Alumno Prueba', 'Ana Torres', 'Luis Ramos');
-- DELETE FROM observaciones    WHERE alumno IN ('Alumno Prueba', 'Ana Torres', 'Luis Ramos');
