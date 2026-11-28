const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const { pool } = require('../../../lib/db');
const { crearTokenAlumno, cookieSesion } = require('../../../lib/auth-alumno');
const { bloqueadoPor, anotar, limpiar, ipDe } = require('../../../lib/limite');

const VENTANA_MS = 15 * 60 * 1000;
const MAX_FALLOS_POR_CORREO = 8;
const MAX_FALLOS_POR_IP = 60; // alto a propósito: en el plantel muchos alumnos comparten la misma IP

const MENSAJE_CREDENCIALES =
  'Correo o contraseña incorrectos. Revisa que el correo sea el mismo con el que te registraste y que la contraseña no tenga espacios de más. Si no la recuerdas, usa "¿Olvidaste tu contraseña?".';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', ['POST']);
    return res.status(405).end();
  }

  const email = String((req.body && req.body.email) || '').trim().toLowerCase();
  const password = String((req.body && req.body.password) ?? '');
  if (!email || !password) {
    return res.status(400).json({ error: 'Correo y contraseña son obligatorios' });
  }

  const ip = ipDe(req);
  const claveCorreo = `login:correo:${email}`;
  const claveIp = `login:ip:${ip}`;

  const espera = Math.max(bloqueadoPor(claveCorreo, MAX_FALLOS_POR_CORREO), bloqueadoPor(claveIp, MAX_FALLOS_POR_IP));
  if (espera > 0) {
    const minutos = Math.ceil(espera / 60000);
    return res.status(429).json({
      error: `Demasiados intentos fallidos. Espera ${minutos} minuto${minutos === 1 ? '' : 's'} e inténtalo de nuevo, o usa "¿Olvidaste tu contraseña?".`,
    });
  }

  try {
    const { rows } = await pool.query(
      'SELECT id, nombre, email, password_hash FROM alumnos WHERE email = $1',
      [email]
    );
    const alumno = rows[0];

    // El alumno siempre ve el mismo mensaje (no revela si el correo existe),
    // pero en el log del servidor queda el motivo real para poder diagnosticar.
    if (!alumno) {
      anotar(claveCorreo, VENTANA_MS);
      anotar(claveIp, VENTANA_MS);
      console.warn(`[login] FALLO motivo=correo_no_registrado correo=${email} ip=${ip}`);
      return res.status(401).json({ error: MENSAJE_CREDENCIALES });
    }

    // Primero la contraseña tal cual; si no coincide y traía espacios al
    // inicio o al final (el teclado del celular los agrega al autocompletar),
    // se prueba también sin ellos.
    let correcta = await bcrypt.compare(password, alumno.password_hash);
    const recortada = password.trim();
    if (!correcta && recortada !== password && recortada.length > 0) {
      correcta = await bcrypt.compare(recortada, alumno.password_hash);
    }

    if (!correcta) {
      anotar(claveCorreo, VENTANA_MS);
      anotar(claveIp, VENTANA_MS);
      console.warn(
        `[login] FALLO motivo=contrasena_incorrecta alumno=${alumno.id} largo=${password.length} espacios_extremos=${recortada !== password} ip=${ip}`
      );
      return res.status(401).json({ error: MENSAJE_CREDENCIALES });
    }

    limpiar(claveCorreo);

    // Sesión única DESACTIVADA a petición del instituto (causaba demasiada
    // fricción cuando alguien no cerraba bien una pestaña). Se deja el resto
    // de la infraestructura (columnas en la BD, botón "liberar sesión" en el
    // admin) por si se quiere reactivar más adelante — el candado real era
    // este bloque, ahora deshabilitado.
    // const sesionVigente = alumno.sesion_token && alumno.sesion_expira && new Date(alumno.sesion_expira) > new Date();
    // if (sesionVigente) {
    //   return res.status(409).json({
    //     error: 'Ya hay una sesión activa con este usuario. Si eres tú, cierra la otra pestaña/navegador y espera unos minutos, o contacta al instituto si no puedes acceder.',
    //   });
    // }

    const sesionId = crypto.randomUUID();
    const expira = new Date(Date.now() + 6 * 60 * 60 * 1000);
    await pool.query(
      'UPDATE alumnos SET sesion_token = $1, sesion_expira = $2 WHERE id = $3',
      [sesionId, expira, alumno.id]
    );

    const token = crearTokenAlumno(alumno.id, sesionId);
    res.setHeader('Set-Cookie', cookieSesion(token));
    return res.status(200).json({ ok: true, alumno: { id: alumno.id, nombre: alumno.nombre, email: alumno.email } });
  } catch (e) {
    console.error('[login] ERROR inesperado:', e.message);
    return res.status(500).json({ error: 'No se pudo iniciar sesión por un problema del servidor. Intenta de nuevo en un momento.' });
  }
}
