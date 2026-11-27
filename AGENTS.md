# AGENTS.md — Reglas de trabajo para asistentes de código

Proyecto: **Montebello Diagnóstico**, plataforma de exámenes diagnósticos preuniversitarios
(modelo CENEVAL) del Instituto Educativo Montebello. Lee también `ARCHITECTURE.md`.

## Comandos habituales (en el servidor)

- Directorio del proyecto: `/home/dockerdata/montebello-diagnostico`
- Contenedores: `montebello-app` (Next.js) y `montebello-db` (Postgres 16).
- Consultar la base:
  `docker exec -i montebello-db psql -U montebello -d montebello_diagnostico -c "SELECT ..."`
- Publicar un cambio de código:
  `docker compose build --no-cache && docker compose up -d && docker restart caddy`
- Respaldo de la base antes de cambios de datos o de esquema:
  `docker exec montebello-db pg_dump -U montebello montebello_diagnostico > ~/montebello_antes_<motivo>_$(date +%F).sql`
- Respaldo del repositorio: `git bundle create ~/montebello_$(date +%F).bundle --all`

## Reglas de trabajo

1. **Antes de editar un archivo**, haz copia en `~/respaldos_montebello/` (nunca dentro de `app/`).
2. **Parches con anclas exactas**: el texto a reemplazar debe aparecer exactamente 1 vez; si no, abortar sin cambiar nada.
3. **Revisa `git diff`** antes de compilar. Un commit por cambio lógico, mensaje claro en español.
4. **Antes de compilar/reiniciar, confirma que no hay exámenes en curso**:
   `SELECT id, alumno_id FROM examenes WHERE estado='en_progreso';` debe dar 0 filas.
   Reiniciar el contenedor corta la sesión de quien esté contestando.
5. Cambios de esquema: `ALTER TABLE ... ADD COLUMN IF NOT EXISTS` y también reflejarlos en `db/init.sql`.
6. No usar `--force` en git ni borrar datos sin respaldo previo y confirmación del usuario.
7. Probar siempre con un alumno real de prueba (con y sin vocacional) lo que toque la ficha o los resultados.

## Seguridad

- **Ningún secreto en el repositorio.** Contraseñas, `*_JWT_SECRET`, SMTP y similares viven en `.env`
  (ver `.env.example`). No pegarlos en chats, commits ni logs.
- Los tokens de GitHub se usan solo en la terminal del servidor y no se guardan en la URL del remote.
- Contraseñas de alumnos con hash; sesión única por alumno (`alumnos.sesion_token`).
- Validar y sanear todo input en los endpoints de `app/pages/api`.

## Confidencialidad (importante)

- El módulo **Bienestar** (test emocional / Hamilton) es **confidencial**. Se consulta solo con la clave
  de psicología. **Nunca** aparece en la ficha de registro, boleta, QR, correos ni en listas del panel
  general de alumnos.
- Los resultados que se envíen a padres de familia requieren que el instituto decida qué se envía.

## Convenciones del código

- Next.js **pages router** (14.x), JavaScript (sin TypeScript), estilos en línea y un bloque `<style>` en `admin/index.js`.
- El número de "Pregunta N" se calcula en el cliente; `reactivos.orden` es decimal (permite insertar entre dos preguntas).
- Las preguntas ya respondidas o asignadas a un examen no se pueden borrar (llaves foráneas); el API responde 409.
- La impresión de la ficha usa `window.print()` y reglas `@media print` en `admin/index.js`
  (clases `ocultar-al-imprimir`, `solo-impresion`, `ficha-registro`, `ficha-hoja-2`).
