import { useEffect, useState } from 'react';

// Datos de la institucion. Si algo falla, se usa el texto de siempre, asi
// una boleta nunca sale con el nombre en blanco.
export const INSTITUCION_POR_DEFECTO = {
  nombreInstitucion: 'Instituto Educativo Montebello',
  razonSocial: 'Instituto Montebello A.C.',
  directoraNombre: 'Rosario Culebro Alfaro',
  directoraCargo: 'Directora del Instituto Montebello',
  direccion: '6a. Av. Ote. Sur 31 B, Barrio Pilita Seca',
  telefono1: '963 159 75 28',
  telefono2: '963 593 70 94',
  sitioWeb: 'www.institutoeducativomontebello.com',
};

let cache = null;

// Despues de guardar en el panel, el siguiente uso vuelve a consultar.
export function limpiarCacheInstitucion() {
  cache = null;
}

// Para pantallas publicas o del alumno: consulta una sola vez /api/institucion.
export default function useInstitucion() {
  const [datos, setDatos] = useState(cache || INSTITUCION_POR_DEFECTO);
  useEffect(() => {
    if (cache) return undefined;
    let vivo = true;
    fetch('/api/institucion')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d && d.nombreInstitucion && d.razonSocial) {
          cache = { ...INSTITUCION_POR_DEFECTO, ...d };
          if (vivo) setDatos(cache);
        }
      })
      .catch(() => {});
    return () => { vivo = false; };
  }, []);
  return datos;
}
