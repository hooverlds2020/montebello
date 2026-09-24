import { useState, useEffect } from 'react';
import EditorPreguntasBienestar from './EditorPreguntasBienestar';

const TMMS_AFIRMACIONES = [
  'Presto mucha atención a los sentimientos.',
  'Normalmente me preocupo mucho por lo que siento.',
  'Normalmente dedico tiempo a pensar en mis emociones.',
  'Pienso que merece la pena prestar atención a mis emociones y estado de ánimo.',
  'Dejo que mis sentimientos afecten a mis pensamientos.',
  'Pienso en mi estado de ánimo constantemente.',
  'A menudo pienso en mis sentimientos.',
  'Presto mucha atención a cómo me siento.',
  'Tengo claros mis sentimientos.',
  'Frecuentemente puedo definir mis sentimientos.',
  'Casi siempre sé cómo me siento.',
  'Normalmente conozco mis sentimientos sobre las personas.',
  'A menudo me doy cuenta de mis sentimientos en diferentes situaciones.',
  'Siempre puedo decir cómo me siento.',
  'A veces puedo decir cuáles son mis emociones.',
  'Puedo llegar a comprender mis sentimientos.',
  'Aunque a veces me siento triste, suelo tener una visión optimista.',
  'Aunque me sienta mal, procuro pensar en cosas agradables.',
  'Cuando estoy triste, pienso en todos los placeres de la vida.',
  'Intento tener pensamientos positivos aunque me sienta mal.',
  'Si doy demasiadas vueltas a las cosas, complicándolas, trato de calmarme.',
  'Me preocupo por tener un buen estado de ánimo.',
  'Tengo mucha energía cuando me siento feliz.',
  'Cuando estoy enfadado intento cambiar mi estado de ánimo.',
];

  // Panel de "Bienestar" (TMMS-24): lista quién ya contestó (sin datos
  // sensibles) y permite desbloquear el resultado de un alumno con la clave
  // especial de psicología. El resultado nunca se guarda en el estado del
  // componente más allá de mientras está montado — al cambiar de alumno o
  // salir de esta pestaña, se pierde y hay que volver a poner la clave.
  // Panel de "Bienestar" (TMMS-24): lista quién ya contestó (sin datos
  // sensibles) y permite desbloquear el resultado de un alumno con la clave
  // especial de psicología. El resultado nunca se guarda en el estado del
  // componente más allá de mientras está montado — al cambiar de alumno o
  // salir de esta pestaña, se pierde y hay que volver a poner la clave.

export default function PanelBienestar({ mostrarToast }) {
    const [lista, setLista] = useState(null);
    const [alumnoAbiertoId, setAlumnoAbiertoId] = useState(null);
    const [claveInput, setClaveInput] = useState('');
    const [resultado, setResultado] = useState(null);
    const [errorClave, setErrorClave] = useState('');
    const [consultando, setConsultando] = useState(false);
    const [mostrandoAfirmaciones, setMostrandoAfirmaciones] = useState(false);
    const [menuConfigAbierto, setMenuConfigAbierto] = useState(false);
    const [mostrandoEditorPreguntas, setMostrandoEditorPreguntas] = useState(false);
    const [claveActualInput, setClaveActualInput] = useState('');
    const [claveNuevaInput, setClaveNuevaInput] = useState('');
    const [mensajeCambioClave, setMensajeCambioClave] = useState(null); // { texto, tipo }
    const [busqueda, setBusqueda] = useState('');
    const [pagina, setPagina] = useState(1);
    const POR_PAGINA = 20;

    // --- Borrado individual con clave de psicología ---
    // `borrandoAlumnoId` controla qué fila muestra el mini-formulario de
    // "escribe la clave para borrar" (solo uno a la vez, distinto del que
    // se usa para "Ver resultado" — pueden estar abiertos ambos a la vez
    // en filas distintas sin pisarse).
    const [borrandoAlumnoId, setBorrandoAlumnoId] = useState(null);
    const [claveBorrarInput, setClaveBorrarInput] = useState('');
    const [errorClaveBorrar, setErrorClaveBorrar] = useState('');
    const [eliminando, setEliminando] = useState(false);

    async function cambiarClavePsicologia() {
      setMensajeCambioClave(null);
      const res = await fetch('/api/admin/cambiar-clave-psicologia', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ claveActual: claveActualInput, claveNueva: claveNuevaInput }),
      });
      const data = await res.json();
      if (!res.ok) {
        setMensajeCambioClave({ texto: data.error, tipo: 'error' });
        return;
      }
      setClaveActualInput('');
      setClaveNuevaInput('');
      setMensajeCambioClave({ texto: 'Clave actualizada correctamente.', tipo: 'exito' });
    }

    useEffect(() => {
      fetch('/api/admin/bienestar-lista')
        .then((r) => r.json())
        .then(setLista);
    }, []);

    async function consultar(alumnoId) {
      setErrorClave('');
      setConsultando(true);
      const res = await fetch(`/api/bienestar/resultado?alumnoId=${alumnoId}&clave=${encodeURIComponent(claveInput)}`);
      const data = await res.json();
      setConsultando(false);
      if (!res.ok) {
        setErrorClave(data.error);
        return;
      }
      setResultado(data);
    }

    function cerrarDetalle() {
      setAlumnoAbiertoId(null);
      setClaveInput('');
      setResultado(null);
      setErrorClave('');
    }

    // Cierra el mini-formulario de borrado y limpia lo capturado.
    function cerrarBorrado() {
      setBorrandoAlumnoId(null);
      setClaveBorrarInput('');
      setErrorClaveBorrar('');
    }

    async function confirmarBorrado(alumnoId) {
      setErrorClaveBorrar('');
      setEliminando(true);
      const res = await fetch('/api/bienestar/resultado', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ alumnoId, clave: claveBorrarInput }),
      });
      const data = await res.json();
      setEliminando(false);
      if (!res.ok) {
        setErrorClaveBorrar(data.error);
        return;
      }
      // Quita al alumno de la lista local sin recargar todo desde el servidor
      setLista((prev) => prev.filter((a) => a.alumno_id !== alumnoId));
      if (alumnoAbiertoId === alumnoId) cerrarDetalle();
      cerrarBorrado();
      mostrarToast('Resultado de Bienestar borrado ✓', 'exito');
    }

    if (!lista) return <p style={{ color: '#888', fontSize: 13 }}>Cargando…</p>;

    const listaFiltrada = lista.filter((a) => {
      const q = busqueda.trim().toLowerCase();
      if (!q) return true;
      return a.nombre.toLowerCase().includes(q) || a.email.toLowerCase().includes(q);
    });
    const totalPaginas = Math.max(1, Math.ceil(listaFiltrada.length / POR_PAGINA));
    const paginaSegura = Math.min(pagina, totalPaginas);
    const listaPagina = listaFiltrada.slice((paginaSegura - 1) * POR_PAGINA, paginaSegura * POR_PAGINA);

    return (
      <>
        {/* Encabezado: buscador + engrane con configuración (afirmaciones,
            cambio de clave) — todo lo administrativo queda escondido detrás
            del engrane para que la pantalla no se sienta saturada. */}
        <div style={{ display: 'flex', gap: 8, marginBottom: 16, position: 'relative' }}>
          <input
            placeholder="Buscar alumno por nombre o correo…"
            value={busqueda}
            onChange={(e) => { setBusqueda(e.target.value); setPagina(1); }}
            style={{ flex: 1, height: 40, padding: '0 14px', borderRadius: 10, border: '1px solid #e5e7eb', fontSize: 14, boxSizing: 'border-box' }}
          />
          <button
            onClick={() => setMenuConfigAbierto(!menuConfigAbierto)}
            title="Configuración de Bienestar"
            style={{ width: 40, height: 40, flexShrink: 0, border: '1px solid #e5e7eb', background: '#fff', borderRadius: 10, cursor: 'pointer', fontSize: 16 }}
          >
            ⚙️
          </button>

          {menuConfigAbierto && (
            <div style={{ position: 'absolute', top: 46, right: 0, width: 340, background: '#fff', border: '1px solid #e5e7eb', borderRadius: 12, boxShadow: '0 4px 16px rgba(0,0,0,0.08)', zIndex: 10, padding: 14 }}>
              <button
                onClick={() => setMostrandoAfirmaciones(!mostrandoAfirmaciones)}
                style={{ width: '100%', textAlign: 'left', background: 'none', border: 'none', cursor: 'pointer', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 13, fontWeight: 600, marginBottom: 8 }}
              >
                📄 Ver las 24 afirmaciones
                <span>{mostrandoAfirmaciones ? '▲' : '▼'}</span>
              </button>
              {mostrandoAfirmaciones && (
                <div style={{ maxHeight: 240, overflowY: 'auto', marginBottom: 12, paddingRight: 4 }}>
                  <p style={{ fontSize: 11, color: '#888', margin: '0 0 8px 0' }}>
                    Instrumento estándar (TMMS-24) — de referencia, no editable.
                  </p>
                  <ol style={{ fontSize: 12, color: '#333', paddingLeft: 18, margin: 0 }}>
                    {TMMS_AFIRMACIONES.map((texto, i) => (
                      <li key={i} style={{ marginBottom: 5 }}>{texto}</li>
                    ))}
                  </ol>
                </div>
              )}

              <button
                onClick={() => setMostrandoEditorPreguntas(!mostrandoEditorPreguntas)}
                style={{ width: '100%', textAlign: 'left', background: 'none', border: 'none', cursor: 'pointer', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 13, fontWeight: 600, marginBottom: 8, marginTop: 4, paddingTop: 10, borderTop: '1px solid #f0f0f0' }}
              >
                ✏️ Editar preguntas
                <span>{mostrandoEditorPreguntas ? '▲' : '▼'}</span>
              </button>
              {mostrandoEditorPreguntas && (
                <div style={{ maxHeight: 400, overflowY: 'auto', marginBottom: 12, paddingRight: 4 }}>
                  <EditorPreguntasBienestar mostrarToast={mostrarToast} />
                </div>
              )}

              <div style={{ borderTop: '1px solid #f0f0f0', paddingTop: 10 }}>
                <p style={{ fontSize: 13, fontWeight: 600, margin: '0 0 8px 0' }}>🔑 Cambiar clave de psicología</p>
                <p style={{ fontSize: 11, color: '#888', margin: '0 0 8px 0' }}>
                  Necesitas la clave actual para cambiarla. Déjala vacía si es la primera vez.
                </p>
                <input
                  type="password"
                  placeholder="Clave actual"
                  value={claveActualInput}
                  onChange={(e) => setClaveActualInput(e.target.value)}
                  style={{ width: '100%', height: 34, padding: '0 10px', borderRadius: 8, border: '1px solid #e5e7eb', fontSize: 12, boxSizing: 'border-box', marginBottom: 6 }}
                />
                <input
                  type="password"
                  placeholder="Clave nueva (mínimo 6 caracteres)"
                  value={claveNuevaInput}
                  onChange={(e) => setClaveNuevaInput(e.target.value)}
                  style={{ width: '100%', height: 34, padding: '0 10px', borderRadius: 8, border: '1px solid #e5e7eb', fontSize: 12, boxSizing: 'border-box', marginBottom: 8 }}
                />
                <button
                  onClick={cambiarClavePsicologia}
                  style={{ height: 32, padding: '0 14px', background: '#4a90d9', color: '#fff', border: 'none', borderRadius: 8, fontSize: 12, fontWeight: 600, cursor: 'pointer' }}
                >
                  Guardar nueva clave
                </button>
                {mensajeCambioClave && (
                  <p style={{ fontSize: 11, marginTop: 6, color: mensajeCambioClave.tipo === 'error' ? '#c0392b' : '#2e7d32' }}>
                    {mensajeCambioClave.texto}
                  </p>
                )}
              </div>
            </div>
          )}
        </div>

        {listaFiltrada.length === 0 && (
          <p style={{ color: '#888', fontSize: 13 }}>
            {lista.length === 0 ? 'Aún ningún alumno ha completado esta actividad.' : 'Ningún alumno coincide con la búsqueda.'}
          </p>
        )}

        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {listaPagina.map((a) => (
            <div key={a.alumno_id} style={{ background: '#fff', border: '1px solid #e5e7eb', borderRadius: 12, padding: 14 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                <div style={{ minWidth: 0 }}>
                  <p style={{ margin: 0, fontSize: 14, fontWeight: 600 }}>{a.nombre}</p>
                  <p style={{ margin: '2px 0 0 0', fontSize: 12, color: '#888' }}>
                    {a.email} · {new Date(a.creado_en).toLocaleDateString('es-MX')}
                  </p>
                </div>
                <div style={{ display: 'flex', gap: 6, flexShrink: 0 }}>
                  <button
                    onClick={() => {
                      if (alumnoAbiertoId === a.alumno_id) { cerrarDetalle(); return; }
                      cerrarBorrado();
                      setAlumnoAbiertoId(a.alumno_id);
                      setResultado(null);
                      setClaveInput('');
                      setErrorClave('');
                    }}
                    style={{ fontSize: 12, border: '1px solid #ddd', background: '#fff', borderRadius: 999, padding: '7px 14px', cursor: 'pointer' }}
                  >
                    {alumnoAbiertoId === a.alumno_id ? 'Cerrar' : '🔒 Ver resultado'}
                  </button>
                  <button
                    onClick={() => {
                      if (borrandoAlumnoId === a.alumno_id) { cerrarBorrado(); return; }
                      cerrarDetalle();
                      setBorrandoAlumnoId(a.alumno_id);
                      setClaveBorrarInput('');
                      setErrorClaveBorrar('');
                    }}
                    title="Borrar resultado de Bienestar de este alumno"
                    style={{
                      width: 34, height: 34, flexShrink: 0, border: 'none', borderRadius: 8, cursor: 'pointer',
                      background: '#fdeceb', color: '#c0392b', fontSize: 15,
                    }}
                  >
                    🗑️
                  </button>
                </div>
              </div>

              {alumnoAbiertoId === a.alumno_id && (
                <div style={{ marginTop: 12, paddingTop: 12, borderTop: '1px solid #f0f0f0' }}>
                  {!resultado && (
                    <div style={{ display: 'flex', gap: 8 }}>
                      <input
                        type="password"
                        placeholder="Clave de psicología"
                        value={claveInput}
                        onChange={(e) => setClaveInput(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && consultar(a.alumno_id)}
                        style={{ flex: 1, height: 38, padding: '0 12px', borderRadius: 8, border: '1px solid #e5e7eb', fontSize: 13, boxSizing: 'border-box' }}
                      />
                      <button
                        onClick={() => consultar(a.alumno_id)}
                        disabled={consultando || !claveInput}
                        style={{ height: 38, padding: '0 16px', background: '#4a90d9', color: '#fff', border: 'none', borderRadius: 8, fontSize: 13, fontWeight: 600, cursor: 'pointer' }}
                      >
                        {consultando ? '...' : 'Ver'}
                      </button>
                    </div>
                  )}
                  {errorClave && <p style={{ color: '#c0392b', fontSize: 12, marginTop: 6 }}>{errorClave}</p>}
                  {resultado && (
                    <div style={{ fontSize: 13, color: '#333' }}>
                      <p style={{ margin: '0 0 6px 0' }}><strong>Percepción:</strong> {resultado.percepcion} — {resultado.nivelPercepcion}</p>
                      <p style={{ margin: '0 0 6px 0' }}><strong>Comprensión:</strong> {resultado.comprension} — {resultado.nivelComprension}</p>
                      <p style={{ margin: 0 }}><strong>Regulación:</strong> {resultado.regulacion} — {resultado.nivelRegulacion}</p>
                    </div>
                  )}
                </div>
              )}

              {/* Mini-formulario de borrado: pide la misma clave de
                  psicología, y exige un clic extra en "Sí, borrar" para
                  evitar un borrado accidental con un solo clic. */}
              {borrandoAlumnoId === a.alumno_id && (
                <div style={{ marginTop: 12, paddingTop: 12, borderTop: '1px solid #f0f0f0' }}>
                  <p style={{ fontSize: 12, color: '#7a1f14', margin: '0 0 8px 0' }}>
                    ⚠️ Esto borra por completo el resultado de Bienestar de <strong>{a.nombre}</strong> (no se puede deshacer). Escribe la clave de psicología para confirmar.
                  </p>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <input
                      type="password"
                      placeholder="Clave de psicología"
                      value={claveBorrarInput}
                      onChange={(e) => setClaveBorrarInput(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && claveBorrarInput && confirmarBorrado(a.alumno_id)}
                      style={{ flex: 1, height: 38, padding: '0 12px', borderRadius: 8, border: '1px solid #e5e7eb', fontSize: 13, boxSizing: 'border-box' }}
                    />
                    <button
                      onClick={() => confirmarBorrado(a.alumno_id)}
                      disabled={eliminando || !claveBorrarInput}
                      style={{ height: 38, padding: '0 16px', background: '#c0392b', color: '#fff', border: 'none', borderRadius: 8, fontSize: 13, fontWeight: 600, cursor: 'pointer', opacity: (eliminando || !claveBorrarInput) ? 0.6 : 1 }}
                    >
                      {eliminando ? '...' : 'Sí, borrar'}
                    </button>
                    <button
                      onClick={cerrarBorrado}
                      style={{ height: 38, padding: '0 14px', background: '#fff', border: '1px solid #ddd', borderRadius: 8, fontSize: 13, cursor: 'pointer' }}
                    >
                      Cancelar
                    </button>
                  </div>
                  {errorClaveBorrar && <p style={{ color: '#c0392b', fontSize: 12, marginTop: 6 }}>{errorClaveBorrar}</p>}
                </div>
              )}
            </div>
          ))}
        </div>

        {totalPaginas > 1 && (
          <div style={{ display: 'flex', justifyContent: 'center', gap: 8, marginTop: 20 }}>
            <button
              onClick={() => setPagina((p) => Math.max(1, p - 1))}
              disabled={paginaSegura === 1}
              style={{ padding: '6px 12px', borderRadius: 8, border: '1px solid #ddd', background: '#fff', cursor: paginaSegura === 1 ? 'default' : 'pointer', fontSize: 13, color: paginaSegura === 1 ? '#ccc' : '#333' }}
            >
              ← Anterior
            </button>
            <span style={{ fontSize: 13, color: '#888', alignSelf: 'center' }}>
              Página {paginaSegura} de {totalPaginas}
            </span>
            <button
              onClick={() => setPagina((p) => Math.min(totalPaginas, p + 1))}
              disabled={paginaSegura === totalPaginas}
              style={{ padding: '6px 12px', borderRadius: 8, border: '1px solid #ddd', background: '#fff', cursor: paginaSegura === totalPaginas ? 'default' : 'pointer', fontSize: 13, color: paginaSegura === totalPaginas ? '#ccc' : '#333' }}
            >
              Siguiente →
            </button>
          </div>
        )}
      </>
    );
  }

