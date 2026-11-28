const { pool } = require('../../../lib/db');
const { cookieBorrar, getAlumnoDesdeRequest } = require('../../../lib/auth-alumno');

export default async function handler(req, res) {
  const sesion = getAlumnoDesdeRequest(req);
  if (sesion) {
    try {
      await pool.query(
        'UPDATE alumnos SET sesion_token = NULL, sesion_expira = NULL WHERE id = $1',
        [sesion.alumnoId]
      );
    } catch (e) {
      // Aunque falle la BD, la cookie se borra: el alumno sí debe quedar fuera.
      console.error('[logout] no se pudo limpiar la sesión en la BD:', e.message);
    }
  }
  res.setHeader('Set-Cookie', cookieBorrar());
  return res.status(200).json({ ok: true });
}
