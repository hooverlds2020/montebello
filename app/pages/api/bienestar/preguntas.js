const { pool } = require('../../../lib/db');
const { getAlumnoDesdeRequest } = require('../../../lib/auth-alumno');

// Devuelve las 24 afirmaciones en orden, para que el alumno las conteste.
// Solo texto y orden_global — NO se manda la subescala al alumno (no debe
// saber qué mide cada pregunta, eso sesgaría sus respuestas).
export default async function handler(req, res) {
  const sesion = getAlumnoDesdeRequest(req);
  if (!sesion) {
    return res.status(401).json({ error: 'No autenticado' });
  }
  if (req.method !== 'GET') {
    res.setHeader('Allow', ['GET']);
    return res.status(405).end();
  }

  const { rows } = await pool.query(
    'SELECT orden_global, texto FROM tmms_preguntas ORDER BY orden_global'
  );
  return res.status(200).json(rows.map((r) => r.texto));
}
