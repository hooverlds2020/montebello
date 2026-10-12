import { useState } from 'react';

// Estado y operaciones de la seccion Alumnos (lista, detalle, ficha, historial).
// Extraido de admin/index.js sin cambios de logica.
export default function useAlumnos({ mostrarToast, pedirConfirmacion, categorias }) {
  const [resultadosResumen, setResultadosResumen] = useState(null);
  const [busquedaAlumno, setBusquedaAlumno] = useState('');
  const [filtroFechaAlumno, setFiltroFechaAlumno] = useState('');
  const [paginaAlumnos, setPaginaAlumnos] = useState(1);
  const ALUMNOS_POR_PAGINA = 20;
  const [alumnoSeleccionadoId, setAlumnoSeleccionadoId] = useState(null);
  const [detalleAlumno, setDetalleAlumno] = useState(null);
  const [mostrandoFicha, setMostrandoFicha] = useState(false);
  const [fichaInput, setFichaInput] = useState({});
  const [editandoPerfilAlumno, setEditandoPerfilAlumno] = useState(false);
  const [perfilInput, setPerfilInput] = useState({});
  const [menuOpcionesAbierto, setMenuOpcionesAbierto] = useState(false);
  const [cargandoAlumnos, setCargandoAlumnos] = useState(false);

  async function cargarResumenAlumnos() {
    setCargandoAlumnos(true);
    const res = await fetch('/api/admin/resultados');
    const data = await res.json();
    setResultadosResumen(data);
    setCargandoAlumnos(false);
  }

  async function verDetalleAlumno(id) {
    setAlumnoSeleccionadoId(id);
    setDetalleAlumno(null);
    setMostrandoFicha(false);
    setEditandoPerfilAlumno(false);
    setMenuOpcionesAbierto(false);
    const res = await fetch(`/api/admin/alumnos/${id}`);
    const data = await res.json();
    setDetalleAlumno(data);

    // Precarga en el estado real (no solo visual) el puntaje por defecto de
    // cada área mostrada en boleta con el dato real "aciertos de total"
    // (ej. "13 de 30"), tal como en el formato físico. Si ya había algo
    // guardado antes, se respeta y no se pisa.
    const guardadoPrevio = data.alumno.ficha_registro || {};
    const porCategoria = data.historial?.[0]?.porCategoria || [];
    const puntajesPorArea = { ...(guardadoPrevio.puntajesPorArea || {}) };
    for (const c of categorias.filter((cat) => cat.mostrar_en_boleta)) {
      const etiqueta = c.etiqueta_boleta || c.nombre;
      if (puntajesPorArea[etiqueta] !== undefined && puntajesPorArea[etiqueta] !== '') continue;
      const match = porCategoria.find((pc) => {
        const nombreReal = pc.categoria.includes(' › ') ? pc.categoria.split(' › ').pop() : pc.categoria;
        return nombreReal === c.nombre;
      });
      if (match) puntajesPorArea[etiqueta] = `${match.correctas} de ${match.total}`;
    }
    // Precarga también los 4 campos de "Resultados de examen de comprensión
    // lectora" con el resultado real del módulo de Lectura, si ya lo
    // presentó. Respeta lo ya capturado a mano si algo se hubiera guardado antes.
    const camposLectura = {};
    if (data.lectura && data.lectura.estado === 'finalizado') {
      if (guardadoPrevio.palabrasTexto === undefined || guardadoPrevio.palabrasTexto === '') {
        camposLectura.palabrasTexto = data.lectura.totalPalabras;
      }
      if (guardadoPrevio.tiempoLecturaMin === undefined || guardadoPrevio.tiempoLecturaMin === '') {
        camposLectura.tiempoLecturaMin = data.lectura.tiempoSegundos != null ? +(data.lectura.tiempoSegundos / 60).toFixed(2) : '';
      }
      if (guardadoPrevio.aciertosLectura === undefined || guardadoPrevio.aciertosLectura === '') {
        camposLectura.aciertosLectura = data.lectura.totalPreguntas > 0
          ? `${data.lectura.aciertos}/${data.lectura.totalPreguntas} · ${Math.round((data.lectura.aciertos / data.lectura.totalPreguntas) * 100)}%`
          : '';
      }
    }

    setFichaInput({ ...guardadoPrevio, puntajesPorArea, ...camposLectura });

    setPerfilInput({
      nombre: data.alumno.nombre,
      email: data.alumno.email,
      telefono: data.alumno.telefono || '',
      preparatoria_procedencia: data.alumno.preparatoria_procedencia || '',
    });
  }

  async function guardarPerfilAlumno() {
    const res = await fetch(`/api/admin/alumnos/${detalleAlumno.alumno.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(perfilInput),
    });
    const data = await res.json();
    if (!res.ok) {
      mostrarToast(data.error, 'error');
      return;
    }
    mostrarToast('Perfil actualizado ✓', 'exito');
    setEditandoPerfilAlumno(false);
    verDetalleAlumno(detalleAlumno.alumno.id);
  }

  function actualizarCampoFicha(campo, valor) {
    setFichaInput((prev) => ({ ...prev, [campo]: valor }));
  }

  function actualizarPuntajeArea(categoria, valor) {
    setFichaInput((prev) => ({
      ...prev,
      puntajesPorArea: { ...(prev.puntajesPorArea || {}), [categoria]: valor },
    }));
  }

  async function guardarFicha() {
    const res = await fetch(`/api/admin/alumnos/${detalleAlumno.alumno.id}/ficha`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ficha_registro: fichaInput }),
    });
    if (!res.ok) {
      const data = await res.json();
      mostrarToast(data.error, 'error');
      return;
    }
    mostrarToast('Ficha guardada ✓', 'exito');
  }

  function borrarHistorialAlumno(id, nombre) {
    pedirConfirmacion(
      `¿Borrar TODO el historial de "${nombre}"? Se borra su examen de diagnóstico, su lectura de velocidad, y la Ficha de Registro se vacía por completo. La cuenta del alumno se conserva (puede volver a presentar todo desde cero), pero esta acción no se puede deshacer.`,
      async () => {
        const res = await fetch(`/api/admin/alumnos/${id}?soloHistorial=1`, { method: 'DELETE' });
        if (!res.ok) {
          const data = await res.json();
          mostrarToast(data.error, 'error');
          return;
        }
        mostrarToast('Historial borrado ✓', 'exito');
        verDetalleAlumno(id);
        cargarResumenAlumnos();
      }
    );
  }

  function liberarSesionAlumno(id, nombre) {
    pedirConfirmacion(
      `¿Cerrar la sesión activa de "${nombre}"? Úsalo si se quedó atorado sin poder entrar porque otro dispositivo/pestaña no cerró bien la suya.`,
      async () => {
        const res = await fetch(`/api/admin/alumnos/${id}/liberar-sesion`, { method: 'POST' });
        if (!res.ok) {
          const data = await res.json();
          mostrarToast(data.error, 'error');
          return;
        }
        mostrarToast('Sesión liberada ✓', 'exito');
      }
    );
  }

  function borrarAlumnoCompleto(id, nombre) {
    pedirConfirmacion(
      `¿Borrar por completo la cuenta de "${nombre}" junto con todo su historial? Esta acción no se puede deshacer.`,
      async () => {
        const res = await fetch(`/api/admin/alumnos/${id}`, { method: 'DELETE' });
        if (!res.ok) {
          const data = await res.json();
          mostrarToast(data.error, 'error');
          return;
        }
        mostrarToast('Alumno borrado ✓', 'exito');
        setDetalleAlumno(null);
        setAlumnoSeleccionadoId(null);
        cargarResumenAlumnos();
      }
    );
  }

  function exportarCSV() {
    if (!resultadosResumen) return;
    const encabezados = ['Nombre', 'Correo', 'Intentos', 'Correctas', 'Total', 'Porcentaje', 'Fecha de último intento'];
    const filas = resultadosResumen.alumnos.map((a) => [
      a.nombre, a.email, a.intentos, a.correctas, a.total, `${a.porcentaje}%`,
      a.finalizadoEn ? new Date(a.finalizadoEn).toLocaleDateString('es-MX') : '',
    ]);
    const csv = [encabezados, ...filas]
      .map((fila) => fila.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(','))
      .join('\n');
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `resultados_diagnostico_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return {
    ALUMNOS_POR_PAGINA,
    actualizarCampoFicha,
    actualizarPuntajeArea,
    alumnoSeleccionadoId,
    borrarAlumnoCompleto,
    borrarHistorialAlumno,
    busquedaAlumno,
    cargandoAlumnos,
    cargarResumenAlumnos,
    detalleAlumno,
    editandoPerfilAlumno,
    exportarCSV,
    fichaInput,
    filtroFechaAlumno,
    guardarFicha,
    guardarPerfilAlumno,
    liberarSesionAlumno,
    menuOpcionesAbierto,
    mostrandoFicha,
    paginaAlumnos,
    perfilInput,
    resultadosResumen,
    setAlumnoSeleccionadoId,
    setBusquedaAlumno,
    setCargandoAlumnos,
    setDetalleAlumno,
    setEditandoPerfilAlumno,
    setFichaInput,
    setFiltroFechaAlumno,
    setMenuOpcionesAbierto,
    setMostrandoFicha,
    setPaginaAlumnos,
    setPerfilInput,
    setResultadosResumen,
    verDetalleAlumno,
  };
}
