const jwt = require('jsonwebtoken');

const SECRET = process.env.ALUMNO_JWT_SECRET || 'cambia-este-secreto-antes-de-produccion';
const COOKIE_NAME = 'montebello_alumno_session';
const DURACION_SEGUNDOS = 6 * 60 * 60;

function crearTokenAlumno(alumnoId, sesionId) {
  return jwt.sign({ role: 'alumno', alumnoId, sesionId }, SECRET, { expiresIn: '6h' });
}

function verificarTokenAlumno(token) {
  try {
    const payload = jwt.verify(token, SECRET);
    if (payload.role !== 'alumno') return null;
    return payload;
  } catch {
    return null;
  }
}

function parseCookies(req) {
  const raw = req.headers.cookie || '';
  return Object.fromEntries(
    raw.split(';').filter(Boolean).map((c) => {
      const [k, ...v] = c.trim().split('=');
      return [k, decodeURIComponent(v.join('='))];
    })
  );
}

function getAlumnoDesdeRequest(req) {
  const cookies = parseCookies(req);
  const token = cookies[COOKIE_NAME];
  if (!token) return null;
  return verificarTokenAlumno(token);
}

// Marca "Secure" solo cuando el sitio se sirve por HTTPS (SITE_URL), para no
// romper pruebas locales por http.
function sufijoSecure() {
  return process.env.NODE_ENV === 'production' && String(process.env.SITE_URL || '').startsWith('https://')
    ? '; Secure'
    : '';
}

function cookieSesion(token) {
  return `${COOKIE_NAME}=${token}; HttpOnly; Path=/; Max-Age=${DURACION_SEGUNDOS}; SameSite=Lax${sufijoSecure()}`;
}

function cookieBorrar() {
  return `${COOKIE_NAME}=; HttpOnly; Path=/; Max-Age=0; SameSite=Lax${sufijoSecure()}`;
}

module.exports = {
  crearTokenAlumno, verificarTokenAlumno, getAlumnoDesdeRequest,
  cookieSesion, cookieBorrar, COOKIE_NAME,
};
