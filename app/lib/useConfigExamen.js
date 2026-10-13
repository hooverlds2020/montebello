import { useState } from 'react';
import { INSTITUCION_POR_DEFECTO, limpiarCacheInstitucion } from './useInstitucion';

// Estado y operaciones de la configuracion general del examen (umbral, tiempo,
// intentos e instrucciones). Extraido de admin/index.js sin cambios de logica.
export default function useConfigExamen({ mostrarToast }) {
  const [umbralAprobacion, setUmbralAprobacion] = useState(60);
  const [editandoUmbral, setEditandoUmbral] = useState(false);
  const [umbralInput, setUmbralInput] = useState(60);
  const [tiempoLimiteMinutos, setTiempoLimiteMinutos] = useState(120);
  const [editandoTiempo, setEditandoTiempo] = useState(false);
  const [tiempoInput, setTiempoInput] = useState(120);
  const [intentosPermitidos, setIntentosPermitidos] = useState(0);
  const [editandoIntentos, setEditandoIntentos] = useState(false);
  const [intentosInput, setIntentosInput] = useState(0);
  const [instrucciones, setInstrucciones] = useState('');
  const [editandoInstrucciones, setEditandoInstrucciones] = useState(false);
  const [instruccionesInput, setInstruccionesInput] = useState('');
  const [datosInstitucion, setDatosInstitucion] = useState(INSTITUCION_POR_DEFECTO);

  async function cargarUmbral() {
    const res = await fetch('/api/admin/configuracion');
    const data = await res.json();
    setUmbralAprobacion(data.umbral_aprobacion);
    setUmbralInput(data.umbral_aprobacion);
    setTiempoLimiteMinutos(data.tiempo_limite_minutos);
    setTiempoInput(data.tiempo_limite_minutos);
    setIntentosPermitidos(data.intentos_permitidos ?? 0);
    setIntentosInput(data.intentos_permitidos ?? 0);
    setInstrucciones(data.instrucciones || '');
    setInstruccionesInput(data.instrucciones || '');
    setDatosInstitucion({
      nombreInstitucion: data.nombre_institucion || INSTITUCION_POR_DEFECTO.nombreInstitucion,
      razonSocial: data.razon_social || INSTITUCION_POR_DEFECTO.razonSocial,
      directoraNombre: data.directora_nombre || INSTITUCION_POR_DEFECTO.directoraNombre,
      directoraCargo: data.directora_cargo || INSTITUCION_POR_DEFECTO.directoraCargo,
      direccion: data.direccion || INSTITUCION_POR_DEFECTO.direccion,
      telefono1: data.telefono_1 || INSTITUCION_POR_DEFECTO.telefono1,
      telefono2: data.telefono_2 ?? INSTITUCION_POR_DEFECTO.telefono2,
      sitioWeb: data.sitio_web ?? INSTITUCION_POR_DEFECTO.sitioWeb,
    });
  }

  async function guardarUmbral() {
    const res = await fetch('/api/admin/configuracion', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ umbralAprobacion: umbralInput }),
    });
    if (!res.ok) {
      const data = await res.json();
      mostrarToast(data.error, 'error');
      return;
    }
    setUmbralAprobacion(umbralInput);
    setEditandoUmbral(false);
    mostrarToast('Umbral de aprobación actualizado', 'exito');
  }

  async function guardarTiempo() {
    const res = await fetch('/api/admin/configuracion', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ tiempoLimiteMinutos: tiempoInput }),
    });
    if (!res.ok) {
      const data = await res.json();
      mostrarToast(data.error, 'error');
      return;
    }
    setTiempoLimiteMinutos(tiempoInput);
    setEditandoTiempo(false);
    mostrarToast('Tiempo del examen actualizado (aplica a exámenes nuevos)', 'exito');
  }

  async function guardarIntentos() {
    const res = await fetch('/api/admin/configuracion', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ intentosPermitidos: intentosInput }),
    });
    if (!res.ok) {
      const data = await res.json();
      mostrarToast(data.error, 'error');
      return;
    }
    setIntentosPermitidos(intentosInput);
    setEditandoIntentos(false);
    mostrarToast('Límite de intentos actualizado', 'exito');
  }

  async function guardarInstrucciones() {
    const res = await fetch('/api/admin/configuracion', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ instrucciones: instruccionesInput }),
    });
    if (!res.ok) {
      const data = await res.json();
      mostrarToast(data.error, 'error');
      return;
    }
    setInstrucciones(instruccionesInput);
    setEditandoInstrucciones(false);
    mostrarToast('Instrucciones del examen actualizadas', 'exito');
  }

  async function guardarDatosInstitucion(datos) {
    const res = await fetch('/api/admin/configuracion', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        nombreInstitucion: datos.nombreInstitucion,
        razonSocial: datos.razonSocial,
        directoraNombre: datos.directoraNombre,
        directoraCargo: datos.directoraCargo,
        direccion: datos.direccion,
        telefono1: datos.telefono1,
        telefono2: datos.telefono2 || '',
        sitioWeb: datos.sitioWeb || '',
      }),
    });
    if (!res.ok) {
      const data = await res.json();
      mostrarToast(data.error, 'error');
      return;
    }
    setDatosInstitucion({
      nombreInstitucion: datos.nombreInstitucion.trim(),
      razonSocial: datos.razonSocial.trim(),
      directoraNombre: datos.directoraNombre.trim(),
      directoraCargo: datos.directoraCargo.trim(),
      direccion: datos.direccion.trim(),
      telefono1: datos.telefono1.trim(),
      telefono2: (datos.telefono2 || '').trim(),
      sitioWeb: (datos.sitioWeb || '').trim(),
    });
    limpiarCacheInstitucion();
    mostrarToast('Datos de la institución actualizados', 'exito');
  }

  return {
    cargarUmbral,
    datosInstitucion,
    guardarDatosInstitucion,
    editandoInstrucciones,
    editandoIntentos,
    editandoTiempo,
    editandoUmbral,
    guardarInstrucciones,
    guardarIntentos,
    guardarTiempo,
    guardarUmbral,
    instrucciones,
    instruccionesInput,
    intentosInput,
    intentosPermitidos,
    setEditandoInstrucciones,
    setEditandoIntentos,
    setEditandoTiempo,
    setEditandoUmbral,
    setInstrucciones,
    setInstruccionesInput,
    setIntentosInput,
    setIntentosPermitidos,
    setTiempoInput,
    setTiempoLimiteMinutos,
    setUmbralAprobacion,
    setUmbralInput,
    tiempoInput,
    tiempoLimiteMinutos,
    umbralAprobacion,
    umbralInput,
  };
}
