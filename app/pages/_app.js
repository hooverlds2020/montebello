// Páginas del alumno que requieren sesión. Si una llamada a la API responde
// 401 (sesión vencida o cerrada), se lleva al alumno a iniciar sesión de nuevo
// con un aviso claro, en lugar de dejarlo con un error suelto en pantalla.
const PAGINAS_ALUMNO = ['/examen', '/lectura', '/vocacional', '/bienestar'];
// /api/vocacional/guardar y /api/bienestar/guardar: ahí las respuestas viven en
// la pantalla hasta el final; si la sesión caducó, la página debe mostrar el
// error y conservarlas (no mandar al login y perderlas).
const API_SIN_REDIRECCION = [
  '/api/auth/login', '/api/auth/register', '/api/auth/forgot-password', '/api/auth/reset-password', '/api/auth/logout',
  '/api/vocacional/guardar', '/api/bienestar/guardar',
];

// Se instala al cargar el módulo (antes de que cualquier página haga su
// primer fetch), y una sola vez aunque Next recargue en desarrollo.
if (typeof window !== 'undefined' && !window.__montebelloFetchEnvuelto) {
  window.__montebelloFetchEnvuelto = true;
  const fetchOriginal = window.fetch.bind(window);
  window.fetch = async (...args) => {
    const respuesta = await fetchOriginal(...args);
    try {
      if (respuesta.status === 401 && PAGINAS_ALUMNO.includes(window.location.pathname)) {
        const entrada = args[0];
        const url = typeof entrada === 'string' ? entrada : (entrada && entrada.url) || '';
        const ruta = url.replace(/^https?:\/\/[^/]+/, '').split('?')[0];
        if (ruta.startsWith('/api/') && !API_SIN_REDIRECCION.includes(ruta) && !ruta.startsWith('/api/admin')) {
          window.location.href = '/login?expirada=1';
        }
      }
    } catch (e) {
      // si algo falla aquí, no se interrumpe la respuesta original
    }
    return respuesta;
  };
}

export default function MyApp({ Component, pageProps }) {
  return <Component {...pageProps} />;
}
