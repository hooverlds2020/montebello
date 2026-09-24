const { pool } = require('../../../lib/db');
const { estaAutenticado } = require('../../../lib/auth');

// Lista las 80 actividades del test vocacional para el editor del admin.
// El area y el orden son de solo lectura -- solo el texto es editable,
// ver vocacional-preguntas/[id].js para el PUT.
export default async function handler(req, res) {
  if (!estaAutenticado(req)) {
    return res.status(401).json({ error: 'No autorizado' });
  }
  if (req.method !== 'GET') {
    res.setHeader('Allow', ['GET']);
    return res.status(405).end();
  }

  const { rows } = await pool.query(
    'SELECT id, area, orden_area, orden_global, texto FROM vocacional_preguntas ORDER BY orden_global'
  );
  return res.status(200).json(rows);
}
