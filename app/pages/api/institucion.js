const { pool } = require('../../lib/db');

// Datos publicos de la institucion para pantallas sin sesion de administrador
// (boleta del alumno, verificacion por QR). Nombre, razon social y contacto;
// la directora y cualquier otro dato quedan en el API de administracion.
const POR_DEFECTO = {
  nombreInstitucion: 'Instituto Educativo Montebello',
  razonSocial: 'Instituto Montebello A.C.',
  direccion: '6a. Av. Ote. Sur 31 B, Barrio Pilita Seca',
  telefono1: '963 159 75 28',
  telefono2: '963 593 70 94',
  sitioWeb: 'www.institutoeducativomontebello.com',
};

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', ['GET']);
    return res.status(405).end();
  }
  try {
    const { rows } = await pool.query(
      'SELECT nombre_institucion, razon_social, direccion, telefono_1, telefono_2, sitio_web FROM configuracion ORDER BY id LIMIT 1'
    );
    const fila = rows[0];
    if (!fila) return res.status(200).json(POR_DEFECTO);
    return res.status(200).json({
      nombreInstitucion: fila.nombre_institucion || POR_DEFECTO.nombreInstitucion,
      razonSocial: fila.razon_social || POR_DEFECTO.razonSocial,
      direccion: fila.direccion || POR_DEFECTO.direccion,
      telefono1: fila.telefono_1 || POR_DEFECTO.telefono1,
      // el segundo telefono y el sitio web pueden quedar vacios a proposito
      telefono2: fila.telefono_2 === null || fila.telefono_2 === undefined ? POR_DEFECTO.telefono2 : fila.telefono_2,
      sitioWeb: fila.sitio_web === null || fila.sitio_web === undefined ? POR_DEFECTO.sitioWeb : fila.sitio_web,
    });
  } catch (e) {
    // Si las columnas aun no existen o la base no responde, la boleta sigue mostrando el texto de siempre.
    return res.status(200).json(POR_DEFECTO);
  }
}
