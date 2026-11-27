# ARCHITECTURE.md — Montebello Diagnóstico

## Qué es

Aplicación web para que alumnos aspirantes presenten un examen diagnóstico (modelo CENEVAL) y otras
evaluaciones, y para que el personal del instituto consulte resultados e imprima la **Ficha de registro**.
Sitio: `montebello.clicknube.site` (panel en `/admin`).

## Stack y despliegue

- **Next.js 14 (pages router)** + **PostgreSQL 16**, ambos en Docker (`docker-compose.yml`).
- **Caddy** (contenedor aparte, red externa `proxy-network`) hace de proxy inverso con HTTPS.
- Servidor: VPS `vmi3184516`. Directorio: `/home/dockerdata/montebello-diagnostico`.
- Base: `montebello_diagnostico`, usuario `montebello`; Postgres escucha solo en `127.0.0.1:5434`.
- `./uploads` se monta en `/app/uploads` (imágenes subidas desde el panel).
- Configuración y secretos en `.env` (ver `.env.example`): contraseña de Postgres, `ADMIN_PASSWORD`,
  `ADMIN_JWT_SECRET`, `ALUMNO_JWT_SECRET`, `SITE_URL`, variables `SMTP_*`.
- Ramas: `main` es la oficial (ya incluye `refactor-admin-panel`). Repositorio: `hooverlds2020/montebello`.

## Estructura de carpetas

- `app/pages/` — páginas del alumno: `registro`, `login`, `recuperar`, `restablecer`, `verificar`,
  `examen`, `lectura`, `vocacional`, `bienestar`; `admin/` (panel del personal) y `psicologia/` (acceso del psicólogo).
- `app/pages/api/` — endpoints por módulo: `auth`, `examen`, `lectura`, `vocacional`, `bienestar`,
  `admin`, `psicologia`, `config`, `uploads`, `institucion.js`, `verificar.js`.
- `app/components/` — piezas del panel (`PanelAlumnos`, `PanelBienestar`, `PanelUsuarios`,
  `PanelConfigExamen`, `PanelDatosInstitucion`, `ResultadosExtraAlumno`, `BoletaOficial`, editores de preguntas).
- `app/lib/` — `db.js` (conexión), `auth*.js` (sesiones admin / alumno / psicología), `mailer.js`,
  `formato.js`, hooks del panel (`useAlumnos`, `useConfigExamen`, `useInstitucion`).
- `db/` — `init.sql` y `seed_preguntas.sql` (se cargan al crear la base por primera vez).
- `scripts/` — scripts auxiliares (contenido sin documentar todavía).

## Flujo del alumno

Registro/login → `/examen`. Las actividades siguen una cadena de requisitos fija:
**diagnóstico → lectura de velocidad → vocacional → bienestar**.

- Cada módulo tiene un endpoint `…/estado.js` que responde `disponible` y un `motivo`
  (`diagnostico_pendiente`, `requisito_pendiente`, `espera_nueva_sesion`, `ya_respondido`, `sin_lectura_activa`).
- Regla de "siguiente sesión": tras finalizar una actividad, la siguiente se habilita en un inicio de sesión
  posterior (`sesion_finalizacion` frente a la sesión actual).
- **Sesión única**: `alumnos.sesion_token` impide dos sesiones a la vez; el panel puede liberarla
  (`liberar-sesion.js` solo limpia el candado).

## Módulos

- **Diagnóstico** (`api/examen/*`): `iniciar` arma el examen con las categorías de `cantidad_examen > 0`
  (usa el mínimo entre lo pedido y lo disponible, con `avisos`); retoma un examen `en_progreso`;
  respeta `configuracion.intentos_permitidos`. `resultado` finaliza y calcula correctas/incorrectas/sin contestar por categoría.
- **Lectura de velocidad** (`api/lectura/*`): palabras por minuto y comprensión.
- **Vocacional**: test Goldenberg-Merchan, 80 respuestas sí/no, 5 áreas (I–V) de 16 actividades cada una.
  Se muestran las 2 áreas con mayor puntaje y sus carreras.
- **Bienestar** (confidencial): ver `AGENTS.md`; acceso del personal solo con la clave de psicología.

## Datos principales

- `alumnos`, `examenes`, `examen_reactivos` (respuesta por pregunta), `reactivos`, `opciones`, categorías, `configuracion`.
- `vocacional_respuestas` (`puntaje_area_i … puntaje_area_v`, `creado_en`), `lecturas_velocidad_intentos`,
  `tmms_respuestas`, `hamilton_evaluaciones`, `accesos_hamilton`, `accesos_psicologia`, `password_resets`.
- `alumnos.ficha_registro` (jsonb): campos de la ficha llenados en la entrevista.
- Las llaves foráneas `examen_reactivos → reactivos/opciones` protegen preguntas ya usadas.
  `vocacional_respuestas` no tiene `ON DELETE CASCADE`: se borra a mano antes de borrar un alumno.

## Panel de administración

- `app/pages/admin/index.js` coordina pestañas, configuración y estilos de impresión; el resto vive en `app/components/`.
- **Lista de alumnos**: último intento finalizado por alumno, ordenado por fecha; muestra la fecha del último
  intento y filtra por fecha local.
- **Ficha de registro**: hoja 1 con datos, resultados CENEVAL y comprensión lectora; hoja 2 (solo si el alumno
  hizo el vocacional) con las 2 áreas principales y sus carreras. Ambas hojas tienen marco de alto fijo
  (255 mm) y se imprimen con **Márgenes: Ninguno**.

## Pendientes conocidos

- Plan de actividades por alumno (`alumnos.plan_actividades`) para elegir qué evaluaciones toma cada uno.
- Mostrar "sin contestar" en listas y boleta; anular intentos en blanco.
- Envío de resultados a padres por correo/WhatsApp (con consentimiento; nunca Bienestar).
- Documentar `scripts/`.
