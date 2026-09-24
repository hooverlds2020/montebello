const { pool } = require('../../../lib/db');
const { estaAutenticado } = require('../../../lib/auth');

// Acceso de doble candado: primero hay que estar logueado como admin del
// panel (estaAutenticado), Y ADEMÁS conocer la clave especial de psicología
// (CLAVE_PSICOLOGIA en variables de entorno) — un admin operativo normal
// que no tenga esa clave no puede ver este resultado aunque tenga acceso al
// panel. Cada consulta exitosa queda registrada en accesos_psicologia.
//
// El borrado (DELETE) usa el mismo doble candado: requiere sesión de admin
// Y la clave de psicología (enviada en el body, no en query, porque DELETE
// normalmente no debería llevar datos sensibles en la URL/logs).
export default async function handler(req, res) {
  if (!estaAutenticado(req)) {
    return res.status(401).json({ error: 'No autorizado' });
  }

  // La clave vive en la BD (editable desde el panel); si nunca se configuró
  // ahí, se usa la de la variable de entorno como respaldo.
  const { rows: configRows } = await pool.query('SELECT clave_psicologia FROM configuracion ORDER BY id LIMIT 1');
  const claveEfectiva = configRows[0]?.clave_psicologia || process.env.CLAVE_PSICOLOGIA;

  if (!claveEfectiva) {
    return res.status(500).json({ error: 'La clave de psicología no está configurada todavía. Configúrala desde el panel.' });
  }

  if (req.method === 'DELETE') {
    const { alumnoId, clave } = req.body || {};

    if (clave !== claveEfectiva) {
      return res.status(403).json({ error: 'Clave incorrecta' });
    }
    if (!alumnoId) {
      return res.status(400).json({ error: 'Falta alumnoId' });
    }

    const { rowCount } = await pool.query('DELETE FROM tmms_respuestas WHERE alumno_id = $1', [alumnoId]);
    if (rowCount === 0) {
      return res.status(404).json({ error: 'Este alumno no tenía resultado de Bienestar que borrar.' });
    }

    return res.status(200).json({ ok: true });
  }

  // --- GET: comportamiento original, sin cambios ---
  const { alumnoId, clave } = req.query;

  if (clave !== claveEfectiva) {
    return res.status(403).json({ error: 'Clave incorrecta' });
  }

  const { rows } = await pool.query(
    `SELECT * FROM tmms_respuestas WHERE alumno_id = $1 ORDER BY id DESC LIMIT 1`,
    [alumnoId]
  );
  if (!rows[0]) {
    return res.status(404).json({ error: 'Este alumno no ha presentado Bienestar todavía.' });
  }

  const ip = (req.headers['x-forwarded-for'] || req.socket?.remoteAddress || '').toString().split(',')[0].trim();
  await pool.query('INSERT INTO accesos_psicologia (alumno_id, ip) VALUES ($1, $2)', [alumnoId, ip || null]);

  const r = rows[0];
  return res.status(200).json({
    percepcion: r.percepcion,
    comprension: r.comprension,
    regulacion: r.regulacion,
    nivelPercepcion: r.nivel_percepcion,
    nivelComprension: r.nivel_comprension,
    nivelRegulacion: r.nivel_regulacion,
    fecha: r.creado_en,
  });
}
