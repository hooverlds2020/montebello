const nodemailer = require('nodemailer');

function transporterDisponible() {
  return !!(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS);
}

function escaparHtml(texto) {
  return String(texto || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

async function enviarCorreoRecuperacion(destinatario, nombre, link) {
  if (!transporterDisponible()) {
    // En producción un correo que no sale NO debe parecer enviado: se lanza
    // el error para que el alumno sepa que debe pedir ayuda al instituto.
    // (Antes solo se escribía el enlace en el log y el alumno esperaba un
    // correo que nunca llegaba.)
    if (process.env.NODE_ENV === 'production') {
      throw new Error('SMTP no configurado (faltan SMTP_HOST, SMTP_USER o SMTP_PASS en .env)');
    }
    // Solo en desarrollo: se deja el enlace en la consola para pruebas.
    console.log('=== [DESARROLLO · SIN SMTP] Link de recuperación ===');
    console.log(`Para: ${destinatario}`);
    console.log(`Link: ${link}`);
    console.log('====================================================');
    return { simulado: true };
  }

  const puerto = parseInt(process.env.SMTP_PORT || '587', 10);
  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: puerto,
    secure: puerto === 465,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
    // Sin esto, un servidor de correo caído deja la petición colgada.
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 15000,
  });

  await transporter.sendMail({
    from: process.env.SMTP_FROM || process.env.SMTP_USER,
    to: destinatario,
    subject: 'Recuperación de contraseña — Instituto Montebello',
    html: `
      <p>Hola ${escaparHtml(nombre)},</p>
      <p>Recibimos una solicitud para restablecer tu contraseña del sistema de diagnóstico.</p>
      <p><a href="${escaparHtml(link)}">Haz clic aquí para crear una nueva contraseña</a></p>
      <p>Este enlace expira en 1 hora y solo se puede usar una vez. Si tú no solicitaste esto, puedes ignorar este correo.</p>
    `,
    text: `Hola ${nombre},\n\nRecibimos una solicitud para restablecer tu contraseña del sistema de diagnóstico.\nCrea una nueva contraseña aquí: ${link}\n\nEl enlace expira en 1 hora y solo se puede usar una vez. Si tú no lo solicitaste, ignora este correo.`,
  });

  return { simulado: false };
}

module.exports = { enviarCorreoRecuperacion };
