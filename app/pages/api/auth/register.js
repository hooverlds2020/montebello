const bcrypt = require('bcryptjs');
const { pool } = require('../../../lib/db');
const { crearTokenAlumno, cookieSesion } = require('../../../lib/auth-alumno');
const { enmascararCorreo, soloDigitos } = require('../../../lib/cuentas');

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', ['POST']);
    return res.status(405).end();
  }

  const body = req.body || {};
  const nombre = String(body.nombre || '').trim();
  const email = String(body.email || '').trim().toLowerCase();
  const telefono = String(body.telefono || '').trim();
  const preparatoriaProcedencia = String(body.preparatoriaProcedencia || '').trim();
  // Se guarda sin espacios al inicio/final: el teclado del celular los agrega
  // al autocompletar y después el alumno no sabe por qué no puede entrar.
  const password = String(body.password ?? '').trim();
  const confirmarNuevaCuenta = body.confirmarNuevaCuenta === true;

  if (!nombre) {
    return res.status(400).json({ error: 'El nombre es obligatorio' });
  }
  if (nombre.length > 200) {
    return res.status(400).json({ error: 'El nombre es demasiado largo' });
  }
  if (!email || !/^\S+@\S+\.\S+$/.test(email) || email.length > 200) {
    return res.status(400).json({ error: 'Correo inválido' });
  }
  if (!telefono) {
    return res.status(400).json({ error: 'El teléfono es obligatorio' });
  }
  if (telefono.length > 30) {
    return res.status(400).json({ error: 'El teléfono es demasiado largo' });
  }
  if (!preparatoriaProcedencia) {
    return res.status(400).json({ error: 'La escuela de procedencia es obligatoria' });
  }
  if (password.length < 6) {
    return res.status(400).json({ error: 'La contraseña debe tener al menos 6 caracteres' });
  }

  try {
    // 1) Mismo correo: la cuenta ya existe. Se avisa con claridad y se ofrece
    //    iniciar sesión o recuperar la contraseña.
    const { rows: mismoCorreo } = await pool.query('SELECT id FROM alumnos WHERE email = $1', [email]);
    if (mismoCorreo.length > 0) {
      return res.status(409).json({
        codigo: 'CORREO_EXISTENTE',
        error: 'Este correo ya tiene una cuenta registrada. Inicia sesión o recupera tu contraseña.',
      });
    }

    // 2) Mismo nombre o mismo teléfono con OTRO correo: probablemente la
    //    persona ya se registró antes (con un correo parecido o escrito
    //    distinto). Se avisa, pero se deja continuar si confirma que es otra
    //    persona. El correo se muestra enmascarado.
    if (!confirmarNuevaCuenta) {
      const digitos = soloDigitos(telefono);
      const { rows: parecidas } = await pool.query(
        `SELECT email FROM alumnos
         WHERE lower(trim(nombre)) = lower($1::text)
            OR (length($2::text) >= 7 AND regexp_replace(coalesce(telefono, ''), '\\D', '', 'g') = $2::text)
         ORDER BY id LIMIT 3`,
        [nombre, digitos]
      );
      if (parecidas.length > 0) {
        return res.status(409).json({
          codigo: 'POSIBLE_DUPLICADO',
          correos: parecidas.map((r) => enmascararCorreo(r.email)),
          error: 'Parece que ya tienes una cuenta registrada con tus datos.',
        });
      }
    }

    const hash = await bcrypt.hash(password, 10);
    const { rows } = await pool.query(
      'INSERT INTO alumnos (nombre, email, password_hash, telefono, preparatoria_procedencia) VALUES ($1, $2, $3, $4, $5) RETURNING id, nombre, email',
      [nombre, email, hash, telefono, preparatoriaProcedencia]
    );
    const alumno = rows[0];

    const token = crearTokenAlumno(alumno.id);
    res.setHeader('Set-Cookie', cookieSesion(token));
    return res.status(201).json({ ok: true, alumno });
  } catch (e) {
    if (e.code === '23505') {
      // Dos registros simultáneos con el mismo correo.
      return res.status(409).json({
        codigo: 'CORREO_EXISTENTE',
        error: 'Este correo ya tiene una cuenta registrada. Inicia sesión o recupera tu contraseña.',
      });
    }
    console.error('[registro] ERROR inesperado:', e.message);
    return res.status(500).json({ error: 'Error al registrar. Intenta de nuevo.' });
  }
}
