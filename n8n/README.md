# Workflows nuevos de n8n (Fase 5)

Son **adicionales** al workflow de captura de observaciones que ya tienes
funcionando — **no lo toques ni lo reemplaces**.

| Archivo | Qué hace | Webhook (path) |
|---|---|---|
| `cerrar-caso.json` | Cierra un caso desde el panel: UPDATE en `sugerencias` + aviso por Gmail | `puente-cerrar-caso` |
| `cargar-notas-deteccion.json` | Recibe el .xlsx procesado, inserta en `notas_asistencia` y detecta mejoras/deterioros | `puente-cargar-notas` |

## Cómo importarlos

1. En n8n Cloud: **Workflows → ⋯ → Import from File** y elige cada JSON.
2. Después de importar, n8n marcará los nodos que necesitan credenciales.
   Asigna las que **ya tienes** del workflow de captura:
   - Nodos **Postgres** → tu credencial de conexión directa a Supabase
     (la misma que usa el workflow existente).
   - Nodos **Gmail** → tu credencial de Gmail (créala si aún no tienes una:
     Credentials → Gmail OAuth2).
   - Nodo **Anthropic Chat Model** → tu credencial de Anthropic existente.
     Elige el modelo que prefieras (quedó `claude-sonnet-5` como valor inicial).
3. En los nodos de **Gmail**, cambia el destinatario
   `CAMBIAR-CORREO-DESTINO@ejemplo.com` por el correo real de la coordinación
   (hay uno en cada workflow).
4. **Activa** ambos workflows (toggle "Active").
5. Copia la **URL de producción** de cada webhook (pestaña del nodo Webhook →
   Production URL) y pégalas en el `.env` del frontend:
   - `VITE_N8N_CERRAR_CASO_URL` ← URL de `puente-cerrar-caso`
   - `VITE_N8N_CARGAR_NOTAS_URL` ← URL de `puente-cargar-notas`

## Qué hace cada uno

### Cerrar caso
Recibe `{ alumno, resultado }` del frontend →
`UPDATE sugerencias SET estado='cerrada', resultado=…, actualizado_en=NOW()` →
correo por Gmail avisando el cierre → responde `{ ok: true }` al frontend.

### Cargar notas y detección automática
Recibe un arreglo de `{ alumno, asistencia_pct, promedio_notas }`:

1. Inserta cada fila en `notas_asistencia` con `fecha_corte = hoy`.
2. Por cada alumno consulta su caso en `sugerencias` y su corte anterior.
3. Reglas (umbrales ajustables en el nodo **Evaluar reglas**):
   - **Caso `aprobada` que mejora** — asistencia subió **10+ puntos** o el
     promedio subió **2+ puntos** respecto a la línea base guardada al
     aprobar → cierra el caso automáticamente con un resultado autogenerado
     (p. ej. "Asistencia mejoró de 70% a 85%") y avisa por Gmail.
   - **Sin caso y empeora** — asistencia cayó **10+ puntos**, o quedó
     **debajo de 85%**, o el promedio cayó **2+ puntos** → el nodo de
     Anthropic redacta una sugerencia a partir de la alerta
     ("Alerta automática por datos: asistencia de X cayó a Y%…") y se crea
     una fila en `sugerencias` con `estado='pendiente'` (prioridad alta si
     el problema es de asistencia, media si es solo de notas).
   - En cualquier otro escenario no hace nada.

El webhook responde de inmediato (el procesamiento con el LLM sigue en
segundo plano), así el frontend no espera.

## Prueba rápida (opcional, desde la pestaña de ejecución de n8n)

```bash
curl -X POST "https://TU-INSTANCIA.app.n8n.cloud/webhook/puente-cerrar-caso" \
  -H "Content-Type: application/json" \
  -d '{"alumno":"Alumno Prueba","resultado":"Prueba de cierre"}'

curl -X POST "https://TU-INSTANCIA.app.n8n.cloud/webhook/puente-cargar-notas" \
  -H "Content-Type: application/json" \
  -d '[{"alumno":"Alumno Prueba","asistencia_pct":72,"promedio_notas":6.1}]'
```
