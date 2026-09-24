const { pool } = require('../../../lib/db');
const { getAlumnoDesdeRequest } = require('../../../lib/auth-alumno');

// Mapeo fijo area -> numeros de pregunta (orden_global), tomado
// directamente de la tabla oficial del instrumento Goldenberg-Merchan.
// Se usa para saber, dado el arreglo de 80 respuestas booleanas en
// orden_global, cuantos "true" (me interesa) cayeron en cada area.
const PREGUNTAS_POR_AREA = {
  I:   [4, 9, 12, 20, 28, 31, 35, 39, 43, 46, 50, 65, 67, 68, 75, 77],
  II:  [6, 13, 23, 25, 34, 37, 38, 42, 49, 52, 55, 63, 66, 70, 72, 78],
  III: [5, 10, 15, 19, 21, 26, 29, 33, 36, 44, 53, 56, 59, 62, 71, 80],
  IV:  [1, 7, 11, 17, 18, 24, 30, 41, 48, 51, 58, 60, 61, 64, 73, 79],
  V:   [2, 3, 8, 14, 16, 22, 27, 32, 40, 45, 47, 54, 57, 69, 74, 76],
};

function contarArea(respuestas, numeros) {
  // respuestas es un arreglo 0-indexado; numeros son 1-indexados (orden_global)
  return numeros.reduce((total, n) => total + (respuestas[n - 1] === true ? 1 : 0), 0);
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', ['POST']);
    return res.status(405).end();
  }

  const sesion = getAlumnoDesdeRequest(req);
  if (!sesion) {
    return res.status(401).json({ error: 'No autenticado' });
  }

  const { respuestas } = req.body; // arreglo de 80 booleanos
  if (!Array.isArray(respuestas) || respuestas.length !== 80 || respuestas.some((r) => typeof r !== 'boolean')) {
    return res.status(400).json({ error: 'Debes responder las 80 actividades.' });
  }

  // Evita duplicados: si ya existe una respuesta de este alumno, no crea otra.
  const { rows: existente } = await pool.query('SELECT id FROM vocacional_respuestas WHERE alumno_id = $1', [sesion.alumnoId]);
  if (existente[0]) {
    return res.status(409).json({ error: 'Ya se registró esta actividad anteriormente.' });
  }

  const puntajes = {
    I: contarArea(respuestas, PREGUNTAS_POR_AREA.I),
    II: contarArea(respuestas, PREGUNTAS_POR_AREA.II),
    III: contarArea(respuestas, PREGUNTAS_POR_AREA.III),
    IV: contarArea(respuestas, PREGUNTAS_POR_AREA.IV),
    V: contarArea(respuestas, PREGUNTAS_POR_AREA.V),
  };

  await pool.query(
    `INSERT INTO vocacional_respuestas
       (alumno_id, respuestas, puntaje_area_i, puntaje_area_ii, puntaje_area_iii, puntaje_area_iv, puntaje_area_v, sesion_finalizacion)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
    [sesion.alumnoId, respuestas, puntajes.I, puntajes.II, puntajes.III, puntajes.IV, puntajes.V, sesion.sesionId]
  );

  // A diferencia de Bienestar/Hamilton, este resultado SI se le devuelve
  // al alumno -- el instrumento esta disenado para que el propio
  // sustentante lo vea y lo platique con orientadores/padres.
  return res.status(201).json({ ok: true, puntajes });
}
