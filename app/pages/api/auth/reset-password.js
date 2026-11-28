const bcrypt = require('bcryptjs');
const { pool } = require('../../../lib/db');
const { hashToken } = require('../../../lib/cuentas');

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', ['POST']);
    return res.status(405).end();
  }

  const token = String((req.body && req.body.token) || '');
  // Sin espacios al inicio/final, igual que en el registro.
  const password = String((req.body && req.body.password) ?? '').trim();
  if (!token || !password) {
    return res.status(400).json({ error: 'Faltan datos' });
  }
  if (password.length < 6) {
    return res.status(400).json({ error: 'La contraseña debe tener al menos 6 caracteres' });
  }

  try {
    const { rows } = await pool.query(
      'SELECT id, alumno_id, expira_en, usado FROM password_resets WHERE token = $1',
      [hashToken(token)]
    );
    const reset = rows[0];

    if (!reset) {
      return res.status(400).json({ error: 'Enlace inválido. Solicita uno nuevo desde "¿Olvidaste tu contraseña?"' });
    }
    if (reset.usado) {
      return res.status(400).json({ error: 'Este enlace ya fue utilizado o fue reemplazado por uno más reciente. Solicita uno nuevo si lo necesitas.' });
    }
    if (new Date(reset.expira_en) < new Date()) {
      return res.status(400).json({ error: 'Este enlace expiró, solicita uno nuevo' });
    }

    const hash = await bcrypt.hash(password, 10);

    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      // Marca como usado solo si sigue sin usar: evita que dos peticiones
      // simultáneas con el mismo enlace lo aprovechen las dos.
      const marcado = await client.query(
        'UPDATE password_resets SET usado = TRUE WHERE id = $1 AND usado = FALSE RETURNING id',
        [reset.id]
      );
      if (marcado.rowCount === 0) {
        await client.query('ROLLBACK');
        return res.status(400).json({ error: 'Este enlace ya fue utilizado' });
      }
      // También cierra la sesión que pudiera tener abierta el alumno.
      await client.query(
        'UPDATE alumnos SET password_hash = $1, sesion_token = NULL, sesion_expira = NULL WHERE id = $2',
        [hash, reset.alumno_id]
      );
      await client.query('COMMIT');
    } catch (e) {
      await client.query('ROLLBACK');
      throw e;
    } finally {
      client.release();
    }

    console.log(`[recuperacion] contrasena_restablecida alumno=${reset.alumno_id}`);
    return res.status(200).json({ ok: true });
  } catch (e) {
    console.error('[recuperacion] ERROR al restablecer:', e.message);
    return res.status(500).json({ error: 'Error al actualizar la contraseña. Intenta de nuevo.' });
  }
}
