// Borrador de respuestas en el navegador, para los tests que se guardan hasta
// el final (vocacional y bienestar). Si la sesión caduca o la página se
// recarga a la mitad, el alumno recupera lo que ya había marcado.
//
// Se usa sessionStorage (no localStorage) a propósito: el borrador vive solo
// en esa pestaña y desaparece al cerrarla, así que no queda información de un
// alumno en una computadora compartida. Además la clave incluye el id del
// alumno, para que otro alumno en la misma pestaña nunca vea el borrador ajeno.

export function claveBorrador(modulo, alumnoId) {
  return `montebello_borrador_${modulo}_${alumnoId}`;
}

export function leerBorrador(clave) {
  try {
    const crudo = window.sessionStorage.getItem(clave);
    return crudo ? JSON.parse(crudo) : null;
  } catch (e) {
    return null;
  }
}

export function guardarBorrador(clave, valor) {
  try {
    window.sessionStorage.setItem(clave, JSON.stringify(valor));
  } catch (e) {
    // Si el navegador no deja guardar (modo privado, sin espacio), el test
    // sigue funcionando igual; solo se pierde la protección.
  }
}

export function borrarBorrador(clave) {
  try {
    window.sessionStorage.removeItem(clave);
  } catch (e) {
    // sin acción
  }
}
