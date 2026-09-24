const { pool } = require('../../../../lib/db');
const { getPsicologiaDesdeRequest } = require('../../../../lib/auth-psicologia');

// Edita el texto de un item de Hamilton por su id. Solo acepta `texto` -
// subescala y orden_global NUNCA se aceptan aqui, para no poder mover un
// item de subescala por accidente y descuadrar el calculo de
// ansiedad_psiquica / ansiedad_somatica en /api/psicologia/hamilton.js.
export default async function handler(req, res) {
  const sesion = getPsicologiaDesdeRequest(req);
  if (!sesion) {
    return res.status(401).json({ error: 'No autenticado' });
  }

  const { id } = req.query;

  if (req.method === 'PUT') {
    const { texto } = req.body || {};
    if (!texto || !texto.trim()) {
      return res.status(400).json({ error: 'El texto no puede quedar vacio' });
    }
    const { rows } = await pool.query(
      'UPDATE hamilton_preguntas SET texto = $1, actualizado_en = NOW() WHERE id = $2 RETURNING id, subescala, orden_global, texto',
      [texto.trim(), id]
    );
    if (!rows[0]) {
      return res.status(404).json({ error: 'Item no encontrado' });
    }
    return res.status(200).json(rows[0]);
  }

  res.setHeader('Allow', ['PUT']);
  return res.status(405).end();
}
