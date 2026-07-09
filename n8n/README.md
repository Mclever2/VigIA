# Workflows de n8n

Son **adicionales** al workflow de captura de observaciones que ya tienes
funcionando — **no lo toques ni lo reemplaces**.

| Archivo | Qué hace | Webhook / disparador |
|---|---|---|
| `cerrar-caso.json` | Cierra un caso desde el panel: UPDATE en `sugerencias` + aviso por Gmail | `puente-cerrar-caso` |
| `cargar-notas-deteccion.json` | Recibe el .xlsx procesado, inserta en `notas_asistencia` y detecta mejoras / deterioros / estancamientos | `puente-cargar-notas` |
| `agendar-reunion.json` | Inserta la reunión, envía la citación (Gmail multi-correo o Telegram con botones) y **en modo prueba** manda de inmediato las preguntas de seguimiento al profesor que reportó | `puente-agendar-reunion` |
| `encuesta-docente.json` | Encuesta manual: la coordinadora escribe preguntas y elige destinatario | `puente-encuesta-docente` |
| `telegram-entrante.json` | Bot entrante: **captura observaciones de profesores en lenguaje natural** ("Juan está llegando tarde" → crea/actualiza el caso), confirma/reprograma reuniones y guarda respuestas de docentes | Telegram Trigger (bot) |
| `encuesta-programada.json` | **Modo producción:** cron diario que envía las preguntas al profesor reportante 1 semana después de cada reunión | Schedule (8:00 am) |

> ⚠️ Requiere haber ejecutado `sql/03_captura_telegram.sql` (columna `chat_id`
> en `observaciones`). Si ya tenías importadas versiones anteriores de
> `telegram-entrante` o `agendar-reunion`: **desactiva y elimina la versión
> vieja antes de importar la nueva** (dos workflows activos no pueden
> compartir el mismo webhook path ni el mismo bot). La URL de producción no
> cambia porque el path es el mismo.

> 🤖 **Sobre el workflow de captura original (WhatsApp/Telegram):** esta
> versión del bot entrante ya captura las observaciones de Telegram por sí
> misma. Si tu workflow de captura antiguo escuchaba el MISMO bot, déjalo
> desactivado; si usa otro canal (WhatsApp), puede seguir activo sin conflicto.

## Cómo importarlos

1. En n8n Cloud: **Workflows → ⋯ → Import from File** y elige cada JSON.
2. Después de importar, n8n marcará los nodos que necesitan credenciales:
   - Nodos **Postgres** → tu credencial de conexión directa a Supabase
     (la misma que usa el workflow existente).
   - Nodos **Gmail** → tu credencial de Gmail (Credentials → Gmail OAuth2).
   - Nodos **Telegram** y **Telegram Trigger** → credencial del bot (ver abajo).
   - Nodos **Anthropic Chat Model** → tu credencial de Anthropic existente
     (modelo inicial `claude-sonnet-5`, cámbialo si prefieres).
3. En los nodos de **Gmail**, cambia los destinatarios:
   - `CAMBIAR-CORREO-DESTINO@ejemplo.com` → correo de la coordinación
     (avisos de cierre).
   - `CAMBIAR-CORREO-PSICOLOGA@ejemplo.com` → correo de la **psicóloga del
     colegio** (escalamientos y reincidencias; está en `cargar-notas` ×2 y
     `telegram-entrante` ×1).
4. **Activa** los workflows (toggle "Active").
5. Copia la **URL de producción** de cada webhook y pégalas en el `.env` del
   frontend:
   - `VITE_N8N_CERRAR_CASO_URL` ← `puente-cerrar-caso`
   - `VITE_N8N_CARGAR_NOTAS_URL` ← `puente-cargar-notas`
   - `VITE_N8N_AGENDAR_REUNION_URL` ← `puente-agendar-reunion`
   - `VITE_N8N_ENCUESTA_URL` ← `puente-encuesta-docente`

## Bot de Telegram (gratis, sin riesgo de baneo)

Elegimos Telegram para reuniones y encuestas porque es gratis, bidireccional
y no tiene la restricción de plantillas ni la ventana de 24h de WhatsApp.

1. En Telegram, habla con **@BotFather** → `/newbot` → obtén el **token**.
2. En n8n crea la credencial **Telegram API** con ese token y asígnala a
   todos los nodos Telegram (de los 3 workflows que lo usan).
3. **Importante:** un bot solo admite un webhook, por eso hay **un único**
   workflow entrante (`telegram-entrante.json`). No crees más Telegram
   Trigger sobre el mismo bot.
4. **Chat IDs:** el bot solo puede escribir a quien primero le haya escrito.
   Pide a cada tutor/psicóloga/familia/docente que abra el bot y mande
   cualquier mensaje; para ver su `chat_id` puedes usar el bot **@userinfobot**
   o revisar el update entrante en la ejecución de n8n. Ese número es el que
   la coordinadora pega en el campo "destinatario" al agendar una reunión o
   enviar preguntas.

## Qué hace cada uno

### Cerrar caso
Recibe `{ alumno, resultado }` → `UPDATE sugerencias SET estado='cerrada'…`
→ correo por Gmail → responde `{ ok: true }`.

### Cargar notas y detección automática
Recibe un arreglo de `{ alumno, asistencia_pct, promedio_notas }`:

1. Inserta cada fila en `notas_asistencia` (`fecha_corte = hoy`).
2. Por cada alumno consulta su caso y su corte anterior, y aplica reglas
   (umbrales ajustables en el nodo **Evaluar reglas**):
   - **Caso `aprobada` o `estancada` que mejora** (asistencia +10 o promedio
     +2 sobre la línea base) → cierra automáticamente con resultado
     autogenerado + Gmail.
   - **Caso `aprobada` que empeora** (asistencia −5, promedio −1, o
     asistencia < 80) → **escala automáticamente a la psicóloga del colegio**:
     Anthropic redacta un nuevo plan, el caso queda asignado a "Psicóloga del
     colegio" con línea base fresca, y se le avisa por Gmail (correo fijo del
     nodo — cambia `CAMBIAR-CORREO-PSICOLOGA@ejemplo.com`). Ella coordina la
     reunión con la/el estudiante directamente; el sistema no la agenda.
   - **Sin caso, o caso `cerrada` que recae** (asistencia −10, < 85, o
     promedio −2) → el nodo Anthropic redacta una sugerencia y crea/reabre la
     fila como `pendiente` (limpiando resultado y línea base anteriores). Si
     es **reincidencia** (ya tuvo un caso cerrado), el caso queda asignado a
     la psicóloga desde el inicio y se le avisa por Gmail.
   - **Caso `pendiente`**: no se toca — ya está esperando revisión de la
     coordinadora.

### Agendar reunión
Recibe `{ alumno, fecha_reunion, con_quien, lugar, canal, destinatario, notas }`
→ inserta en `reuniones` (`estado='propuesta'`) → si `canal='telegram'` envía
un mensaje con botones **✅ Confirmar** / **🔄 Pedir otra fecha**; si
`canal='gmail'` manda un correo.

### Preguntas al docente
Recibe `{ alumno, docente, canal, destinatario, preguntas[] }` → inserta en
`encuestas_docente` (`estado='enviada'`) → envía las preguntas por Telegram o
Gmail. La respuesta la captura el workflow entrante.

### Telegram entrante (bidireccional + captura de señales)
Un solo bot maneja todo lo que llega:
- **Botón Confirmar** → `reuniones.estado='confirmada'` + aviso.
- **Botón Pedir otra fecha** → `reuniones.estado='reprogramada'` y le pide al
  usuario que escriba el día.
- **Mensaje de texto** → decide en orden:
  1. Si ese chat tiene una reunión esperando fecha → la reagenda
     (interpreta "el viernes a las 4pm" con Anthropic).
  2. Si tiene una encuesta sin responder → guarda la respuesta en el caso y
     **la evalúa con Anthropic**: si el docente dice que el estudiante mejoró
     → **cierra el caso** automáticamente (resultado "Cierre por seguimiento
     del docente…"); si dice que sigue igual o peor → lo marca **`estancada`**
     para que coordinación lo escale; si es ambigua → solo la registra.
  3. **Si no tiene nada pendiente → lo trata como OBSERVACIÓN de profesor:**
     Anthropic extrae el alumno, resume la situación, asigna prioridad y
     redacta un plan → inserta en `observaciones` (guardando el `chat_id`
     del profesor) → crea el caso en `sugerencias` o le suma una señal si ya
     existe (si estaba cerrado, lo reabre) → confirma al profesor por el chat.
     Si no identifica a un alumno, le pide que lo escriba con nombre.

### Agendar reunión (+ encuesta inmediata de prueba)
Recibe la citación del panel → inserta en `reuniones` → la envía:
- **Gmail**: acepta varios correos separados por coma (tutora + madre).
- **Telegram**: mensaje con botones Confirmar / Pedir otra fecha.

Después de responder al frontend, la rama **modo prueba** busca al último
profesor que reportó al alumno por Telegram (`observaciones.chat_id`), le
redacta 3 preguntas personalizadas con Anthropic y se las envía de inmediato,
registrándolas en `encuestas_docente`. Si el alumno no tiene observaciones
por Telegram, la rama termina sin hacer nada.

**Para pasar a producción:** desconecta la conexión
`Responder al frontend → Buscar profesor reportante` en este workflow y
activa `encuesta-programada.json`, que hace lo mismo pero 1 semana después
de cada reunión (cron diario a las 8:00 am).

## Prueba rápida (opcional)

```bash
curl -X POST "https://TU-INSTANCIA.app.n8n.cloud/webhook/puente-cerrar-caso" \
  -H "Content-Type: application/json" \
  -d '{"alumno":"Alumno Prueba","resultado":"Prueba de cierre, con coma"}'

curl -X POST "https://TU-INSTANCIA.app.n8n.cloud/webhook/puente-cargar-notas" \
  -H "Content-Type: application/json" \
  -d '[{"alumno":"Alumno Prueba","asistencia_pct":72,"promedio_notas":6.1}]'

curl -X POST "https://TU-INSTANCIA.app.n8n.cloud/webhook/puente-agendar-reunion" \
  -H "Content-Type: application/json" \
  -d '{"alumno":"Alumno Prueba","fecha_reunion":"2026-07-15T15:00:00-05:00","con_quien":"Familia + tutora","lugar":"Dirección","canal":"telegram","destinatario":"123456789","notas":""}'

curl -X POST "https://TU-INSTANCIA.app.n8n.cloud/webhook/puente-encuesta-docente" \
  -H "Content-Type: application/json" \
  -d '{"alumno":"Alumno Prueba","docente":"Prof. Ana","canal":"telegram","destinatario":"123456789","preguntas":["¿Cómo lo ves en clase?"]}'
```
