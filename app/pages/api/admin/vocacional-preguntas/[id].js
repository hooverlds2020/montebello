const { pool } = require('../../../../lib/db');
const { estaAutenticado } = require('../../../../lib/auth');

// Edita el texto de una actividad por su id. Deliberadamente solo acepta
// `texto` -- area y orden_global NUNCA se aceptan aqui, para que no sea
// posible mover una actividad de area por accidente y descuadrar el
// calculo de puntajes por area en vocacional/guardar.js.
export default async function handler(req, res) {
  if (!estaAutenticado(req)) {
    return res.status(401).json({ error: 'No autorizado' });
  }

  const { id } = req.query;

  if (req.method === 'PUT') {
    const { texto } = req.body || {};
    if (!texto || !texto.trim()) {
      return res.status(400).json({ error: 'El texto no puede quedar vacio' });
    }
    const { rows } = await pool.query(
      'UPDATE vocacional_preguntas SET texto = $1, actualizado_en = NOW() WHERE id = $2 RETURNING id, area, orden_area, orden_global, texto',
      [texto.trim(), id]
    );
    if (!rows[0]) {
      return res.status(404).json({ error: 'Actividad no encontrada' });
    }
    return res.status(200).json(rows[0]);
  }

  res.setHeader('Allow', ['PUT']);
  return res.status(405).end();
}
