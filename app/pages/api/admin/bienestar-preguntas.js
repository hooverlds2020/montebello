const { pool } = require('../../../lib/db');
const { estaAutenticado } = require('../../../lib/auth');

// Lista las 24 preguntas del TMMS-24 para el editor del admin. La
// subescala y el orden son de solo lectura (vienen de la migración y
// nunca se tocan desde aquí) — solo el texto es editable, ver
// bienestar-preguntas/[id].js para el PUT.
export default async function handler(req, res) {
  if (!estaAutenticado(req)) {
    return res.status(401).json({ error: 'No autorizado' });
  }
  if (req.method !== 'GET') {
    res.setHeader('Allow', ['GET']);
    return res.status(405).end();
  }

  const { rows } = await pool.query(
    'SELECT id, subescala, orden_subescala, orden_global, texto FROM tmms_preguntas ORDER BY orden_global'
  );
  return res.status(200).json(rows);
}
