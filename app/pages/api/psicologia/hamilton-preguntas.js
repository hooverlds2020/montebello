const { pool } = require('../../../lib/db');
const { getPsicologiaDesdeRequest } = require('../../../lib/auth-psicologia');

// Lista los 14 items de la Escala de Hamilton. Solo usuarios con sesion
// de psicologia pueden verlos/editarlos (mismo candado que el resto del
// modulo /psicologia) - el panel de administracion general no interviene
// aqui, este instrumento nunca ha sido parte de ese panel.
export default async function handler(req, res) {
  const sesion = getPsicologiaDesdeRequest(req);
  if (!sesion) {
    return res.status(401).json({ error: 'No autenticado' });
  }
  if (req.method !== 'GET') {
    res.setHeader('Allow', ['GET']);
    return res.status(405).end();
  }

  const { rows } = await pool.query(
    'SELECT id, subescala, orden_global, texto FROM hamilton_preguntas ORDER BY orden_global'
  );
  return res.status(200).json(rows);
}
