import { useState } from 'react';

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

  return {
    cargarUmbral,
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
