// Limitador de intentos en memoria (un solo contenedor, así que basta).
// Se reinicia si el contenedor se reinicia; es suficiente para frenar
// adivinanzas de contraseña y abuso del envío de correos de recuperación.

const buckets = global._limiteBuckets || (global._limiteBuckets = new Map());

if (!global._limiteLimpieza) {
  global._limiteLimpieza = setInterval(() => {
    const ahora = Date.now();
    for (const [k, b] of buckets) {
      if (b.reinicio <= ahora) buckets.delete(k);
    }
  }, 10 * 60 * 1000);
  if (global._limiteLimpieza.unref) global._limiteLimpieza.unref();
}

// Milisegundos que faltan para que se libere la clave; 0 si no está bloqueada.
function bloqueadoPor(clave, max) {
  const b = buckets.get(clave);
  if (!b || b.reinicio <= Date.now()) return 0;
  return b.cuenta >= max ? b.reinicio - Date.now() : 0;
}

// Anota un intento (fallido o solicitud) dentro de la ventana de tiempo.
function anotar(clave, ventanaMs) {
  const ahora = Date.now();
  let b = buckets.get(clave);
  if (!b || b.reinicio <= ahora) {
    b = { cuenta: 0, reinicio: ahora + ventanaMs };
    buckets.set(clave, b);
  }
  b.cuenta += 1;
  return b.cuenta;
}

function limpiar(clave) {
  buckets.delete(clave);
}

// IP real del cliente: Caddy manda X-Forwarded-For.
function ipDe(req) {
  const xff = req.headers['x-forwarded-for'];
  if (xff) return String(xff).split(',')[0].trim();
  return (req.socket && req.socket.remoteAddress) || 'desconocida';
}

module.exports = { bloqueadoPor, anotar, limpiar, ipDe };
