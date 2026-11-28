const crypto = require('crypto');

// "briseida.rivera@gmail.com" -> "bri***@gmail.com"
function enmascararCorreo(email) {
  const [local, dominio] = String(email || '').split('@');
  if (!dominio) return '***';
  const visibles = local.slice(0, Math.min(3, Math.max(1, local.length - 1)));
  return `${visibles}***@${dominio}`;
}

function soloDigitos(texto) {
  return String(texto || '').replace(/\D/g, '');
}

// Los enlaces de recuperación se guardan con hash: si alguien viera la tabla
// no podría usar los enlaces pendientes.
function hashToken(token) {
  return crypto.createHash('sha256').update(String(token)).digest('hex');
}

module.exports = { enmascararCorreo, soloDigitos, hashToken };
