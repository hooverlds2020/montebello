const { pool } = require('../../../lib/db');
const { getAlumnoDesdeRequest } = require('../../../lib/auth-alumno');

// Mismo patron que bienestar/estado.js: prerrequisito = haber terminado
// la Lectura de velocidad en una sesion ANTERIOR, y solo se presenta una
// vez. Vocacional va DESPUES de Lectura y ANTES de Bienestar en la
// secuencia del diagnostico.
export default async function handler(req, res) {
  const sesion = getAlumnoDesdeRequest(req);
  if (!sesion) {
    return res.status(401).json({ error: 'No autenticado' });
  }

  const { rows: yaRespondido } = await pool.query(
    'SELECT id FROM vocacional_respuestas WHERE alumno_id = $1 LIMIT 1',
    [sesion.alumnoId]
  );
  if (yaRespondido[0]) {
    return res.status(200).json({ disponible: false, motivo: 'ya_respondido' });
  }

  const { rows: lectura } = await pool.query(
    `SELECT sesion_finalizacion FROM lecturas_velocidad_intentos WHERE alumno_id = $1 AND estado = 'finalizado' ORDER BY id DESC LIMIT 1`,
    [sesion.alumnoId]
  );
  if (!lectura[0]) {
    return res.status(200).json({ disponible: false, motivo: 'requisito_pendiente' });
  }
  if (lectura[0].sesion_finalizacion && lectura[0].sesion_finalizacion === sesion.sesionId) {
    return res.status(200).json({ disponible: false, motivo: 'espera_nueva_sesion' });
  }

  return res.status(200).json({ disponible: true });
}
