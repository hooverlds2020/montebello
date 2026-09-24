const { pool } = require('../../../lib/db');
const { getAlumnoDesdeRequest } = require('../../../lib/auth-alumno');

// Prerrequisito: haber terminado el test Vocacional, EN UNA SESION
// ANTERIOR (no en la misma en que lo termino). Bienestar es el ultimo
// paso de la secuencia del diagnostico: Materias -> Lectura de velocidad
// -> Vocacional -> Bienestar.
export default async function handler(req, res) {
  const sesion = getAlumnoDesdeRequest(req);
  if (!sesion) {
    return res.status(401).json({ error: 'No autenticado' });
  }

  // ¿Ya contestó Bienestar antes? Solo se presenta una vez.
  const { rows: yaRespondido } = await pool.query(
    'SELECT id FROM tmms_respuestas WHERE alumno_id = $1 LIMIT 1',
    [sesion.alumnoId]
  );
  if (yaRespondido[0]) {
    return res.status(200).json({ disponible: false, motivo: 'ya_respondido' });
  }

  const { rows: vocacional } = await pool.query(
    'SELECT sesion_finalizacion FROM vocacional_respuestas WHERE alumno_id = $1 LIMIT 1',
    [sesion.alumnoId]
  );
  if (!vocacional[0]) {
    return res.status(200).json({ disponible: false, motivo: 'requisito_pendiente' });
  }
  if (vocacional[0].sesion_finalizacion && vocacional[0].sesion_finalizacion === sesion.sesionId) {
    return res.status(200).json({ disponible: false, motivo: 'espera_nueva_sesion' });
  }

  const { rows: alumno } = await pool.query('SELECT genero FROM alumnos WHERE id = $1', [sesion.alumnoId]);

  return res.status(200).json({ disponible: true, generoGuardado: alumno[0]?.genero || null });
}
