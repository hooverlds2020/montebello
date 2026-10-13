const { pool } = require('../../../lib/db');
const { estaAutenticado } = require('../../../lib/auth');

export default async function handler(req, res) {
  if (!estaAutenticado(req)) {
    return res.status(401).json({ error: 'No autorizado' });
  }

  if (req.method === 'GET') {
    const { rows } = await pool.query(
      'SELECT id, umbral_aprobacion, tiempo_limite_minutos, intentos_permitidos, instrucciones, nombre_institucion, razon_social, directora_nombre, directora_cargo FROM configuracion ORDER BY id LIMIT 1'
    );
    return res.status(200).json(
      rows[0] || {
        umbral_aprobacion: 60, tiempo_limite_minutos: 120, intentos_permitidos: 0, instrucciones: null,
        nombre_institucion: 'Instituto Educativo Montebello', razon_social: 'Instituto Montebello A.C.',
        directora_nombre: 'Rosario Culebro Alfaro', directora_cargo: 'Directora del Instituto Montebello',
      }
    );
  }

  if (req.method === 'PUT') {
    const { umbralAprobacion, tiempoLimiteMinutos, intentosPermitidos, instrucciones } = req.body;
    const { rows } = await pool.query('SELECT id FROM configuracion ORDER BY id LIMIT 1');
    const filaId = rows[0]?.id;

    async function asegurarFila() {
      if (filaId) return filaId;
      const { rows: nueva } = await pool.query('INSERT INTO configuracion DEFAULT VALUES RETURNING id');
      return nueva[0].id;
    }

    if (umbralAprobacion !== undefined) {
      const n = parseInt(umbralAprobacion, 10);
      if (isNaN(n) || n < 0 || n > 100) {
        return res.status(400).json({ error: 'El umbral debe ser un número entre 0 y 100' });
      }
      const id = await asegurarFila();
      await pool.query('UPDATE configuracion SET umbral_aprobacion = $1 WHERE id = $2', [n, id]);
    }

    if (tiempoLimiteMinutos !== undefined) {
      const t = parseInt(tiempoLimiteMinutos, 10);
      if (isNaN(t) || t < 1 || t > 600) {
        return res.status(400).json({ error: 'El tiempo debe ser un número entre 1 y 600 minutos' });
      }
      const id = await asegurarFila();
      await pool.query('UPDATE configuracion SET tiempo_limite_minutos = $1 WHERE id = $2', [t, id]);
    }

    if (intentosPermitidos !== undefined) {
      const i = parseInt(intentosPermitidos, 10);
      if (isNaN(i) || i < 0 || i > 20) {
        return res.status(400).json({ error: 'Los intentos permitidos deben ser un número entre 0 (ilimitados) y 20' });
      }
      const id = await asegurarFila();
      await pool.query('UPDATE configuracion SET intentos_permitidos = $1 WHERE id = $2', [i, id]);
    }

    if (instrucciones !== undefined) {
      const id = await asegurarFila();
      await pool.query('UPDATE configuracion SET instrucciones = $1 WHERE id = $2', [instrucciones || null, id]);
    }

    // Datos de la institucion (nombre, razon social, directora). Todo o nada:
    // se valida primero y se guarda en una sola consulta.
    const { nombreInstitucion, razonSocial, directoraNombre, directoraCargo } = req.body;
    const datosInstitucion = [
      ['nombre_institucion', nombreInstitucion, 'El nombre de la institución'],
      ['razon_social', razonSocial, 'La razón social'],
      ['directora_nombre', directoraNombre, 'El nombre de la directora'],
      ['directora_cargo', directoraCargo, 'El cargo de la directora'],
    ].filter(([, valor]) => valor !== undefined);
    if (datosInstitucion.length > 0) {
      for (const [, valor, etiqueta] of datosInstitucion) {
        const limpio = typeof valor === 'string' ? valor.trim() : '';
        if (limpio.length < 1 || limpio.length > 120) {
          return res.status(400).json({ error: `${etiqueta} debe tener entre 1 y 120 caracteres` });
        }
      }
      const id = await asegurarFila();
      const asignaciones = datosInstitucion.map(([columna], i) => `${columna} = $${i + 1}`).join(', ');
      await pool.query(
        `UPDATE configuracion SET ${asignaciones} WHERE id = $${datosInstitucion.length + 1}`,
        [...datosInstitucion.map(([, valor]) => valor.trim()), id]
      );
    }

    return res.status(200).json({ ok: true });
  }

  res.setHeader('Allow', ['GET', 'PUT']);
  res.status(405).end();
}
