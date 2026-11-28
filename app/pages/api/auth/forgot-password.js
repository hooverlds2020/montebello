const crypto = require('crypto');
const { pool } = require('../../../lib/db');
const { enviarCorreoRecuperacion } = require('../../../lib/mailer');
const { hashToken } = require('../../../lib/cuentas');
const { bloqueadoPor, anotar, ipDe } = require('../../../lib/limite');

const VENTANA_MS = 15 * 60 * 1000;
const MAX_POR_CORREO = 3;
const MAX_POR_IP = 30; // alto: muchos alumnos comparten la IP del plantel

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', ['POST']);
    return res.status(405).end();
  }

  const email = String((req.body && req.body.email) || '').trim().toLowerCase();
  if (!email) {
    return res.status(400).json({ error: 'Correo obligatorio' });
  }

  // Respuesta genérica cuando el correo no existe o se excedió el límite
  // (evita revelar qué correos están registrados y frena el spam de correos).
  const respuestaGenerica = {
    ok: true,
    mensaje: 'Si el correo está registrado, te enviamos un enlace para restablecer tu contraseña. Revisa también la carpeta de spam o correo no deseado.',
  };

  const ip = ipDe(req);
  const claveCorreo = `recuperar:correo:${email}`;
  const claveIp = `recuperar:ip:${ip}`;
  if (bloqueadoPor(claveCorreo, MAX_POR_CORREO) > 0 || bloqueadoPor(claveIp, MAX_POR_IP) > 0) {
    console.warn(`[recuperacion] LIMITE excedido correo=${email} ip=${ip}`);
    return res.status(200).json(respuestaGenerica);
  }
  anotar(claveCorreo, VENTANA_MS);
  anotar(claveIp, VENTANA_MS);

  try {
    const { rows } = await pool.query(
      'SELECT id, nombre, email FROM alumnos WHERE email = $1',
      [email]
    );
    const alumno = rows[0];

    if (!alumno) {
      console.warn(`[recuperacion] correo_no_registrado correo=${email} ip=${ip}`);
      return res.status(200).json(respuestaGenerica);
    }

    // El token viaja en el enlace; en la base solo se guarda su hash. Al pedir
    // uno nuevo, los anteriores sin usar quedan invalidados.
    const token = crypto.randomBytes(32).toString('hex');
    const expiraEn = new Date(Date.now() + 60 * 60 * 1000); // 1 hora

    const client = await pool.connect();
    let resetId;
    try {
      await client.query('BEGIN');
      await client.query('UPDATE password_resets SET usado = TRUE WHERE alumno_id = $1 AND usado = FALSE', [alumno.id]);
      const ins = await client.query(
        'INSERT INTO password_resets (alumno_id, token, expira_en) VALUES ($1, $2, $3) RETURNING id',
        [alumno.id, hashToken(token), expiraEn]
      );
      resetId = ins.rows[0].id;
      await client.query('COMMIT');
    } catch (e) {
      await client.query('ROLLBACK');
      throw e;
    } finally {
      client.release();
    }

    const baseUrl = process.env.SITE_URL || `https://${req.headers.host}`;
    const link = `${baseUrl}/restablecer?token=${token}`;

    try {
      await enviarCorreoRecuperacion(alumno.email, alumno.nombre, link);
      console.log(`[recuperacion] correo enviado alumno=${alumno.id}`);
    } catch (e) {
      console.error(`[recuperacion] ERROR enviando correo alumno=${alumno.id}: ${e.message}`);
      // El enlace no salió: se invalida y se le avisa al alumno de verdad,
      // en vez de dejarlo esperando un correo que no va a llegar.
      await pool.query('UPDATE password_resets SET usado = TRUE WHERE id = $1', [resetId]).catch(() => {});
      return res.status(503).json({
        error: 'No pudimos enviar el correo de recuperación en este momento. Inténtalo más tarde o comunícate con el instituto para que te ayuden a restablecer tu contraseña.',
      });
    }

    return res.status(200).json(respuestaGenerica);
  } catch (e) {
    console.error('[recuperacion] ERROR inesperado:', e.message);
    return res.status(500).json({ error: 'No se pudo procesar la solicitud. Intenta de nuevo en un momento.' });
  }
}
