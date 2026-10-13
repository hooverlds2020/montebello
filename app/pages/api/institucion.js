const { pool } = require('../../lib/db');

// Datos publicos de la institucion para pantallas sin sesion de administrador
// (boleta del alumno, verificacion por QR). Solo nombre y razon social; la
// directora y cualquier otro dato quedan en el API de administracion.
const POR_DEFECTO = {
  nombreInstitucion: 'Instituto Educativo Montebello',
  razonSocial: 'Instituto Montebello A.C.',
};

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', ['GET']);
    return res.status(405).end();
  }
  try {
    const { rows } = await pool.query(
      'SELECT nombre_institucion, razon_social FROM configuracion ORDER BY id LIMIT 1'
    );
    const fila = rows[0];
    if (!fila) return res.status(200).json(POR_DEFECTO);
    return res.status(200).json({
      nombreInstitucion: fila.nombre_institucion || POR_DEFECTO.nombreInstitucion,
      razonSocial: fila.razon_social || POR_DEFECTO.razonSocial,
    });
  } catch (e) {
    // Si la columna aun no existe o la base no responde, la boleta sigue mostrando el texto de siempre.
    return res.status(200).json(POR_DEFECTO);
  }
}
