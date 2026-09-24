const { pool } = require('../../../../lib/db');
const { estaAutenticado } = require('../../../../lib/auth');

// Edita el texto de una pregunta del TMMS-24 por su id. Deliberadamente
// solo acepta `texto` en el body — subescala y orden_global NUNCA se
// aceptan aquí, para que no sea posible desde la UI (ni por error, ni por
// un request manual) mover una pregunta de subescala y descuadrar el
// cálculo de percepción/comprensión/regulación en guardar.js.
export default async function handler(req, res) {
  if (!estaAutenticado(req)) {
    return res.status(401).json({ error: 'No autorizado' });
  }

  const { id } = req.query;

  if (req.method === 'PUT') {
    const { texto } = req.body || {};
    if (!texto || !texto.trim()) {
      return res.status(400).json({ error: 'El texto de la pregunta no puede quedar vacío' });
    }
    const { rows } = await pool.query(
      'UPDATE tmms_preguntas SET texto = $1, actualizado_en = NOW() WHERE id = $2 RETURNING id, subescala, orden_subescala, orden_global, texto',
      [texto.trim(), id]
    );
    if (!rows[0]) {
      return res.status(404).json({ error: 'Pregunta no encontrada' });
    }
    return res.status(200).json(rows[0]);
  }

  res.setHeader('Allow', ['PUT']);
  return res.status(405).end();
}
