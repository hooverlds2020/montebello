import { useEffect, useState } from 'react';
import { useRouter } from 'next/router';

const ESCALA = [
  { v: 0, l: 'Ausente' },
  { v: 1, l: 'Leve' },
  { v: 2, l: 'Moderado' },
  { v: 3, l: 'Grave' },
  { v: 4, l: 'Muy grave' },
];

// Circulo de progreso (mismo patron que en /bienestar): SVG con un circulo
// de fondo y otro que se rellena segun el %, sin librerias extra.
function CirculoProgreso({ porcentaje }) {
  const radio = 26;
  const circunferencia = 2 * Math.PI * radio;
  const offset = circunferencia - (porcentaje / 100) * circunferencia;
  return (
    <div style={{ position: 'relative', width: 64, height: 64, flexShrink: 0 }}>
      <svg width="64" height="64" viewBox="0 0 64 64">
        <circle cx="32" cy="32" r={radio} fill="none" stroke="#eee" strokeWidth="5" />
        <circle
          cx="32" cy="32" r={radio} fill="none" stroke="#4a90d9" strokeWidth="5"
          strokeDasharray={circunferencia} strokeDashoffset={offset} strokeLinecap="round"
          transform="rotate(-90 32 32)" style={{ transition: 'stroke-dashoffset 0.25s ease' }}
        />
      </svg>
      <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 13, fontWeight: 700, color: '#333' }}>
        {porcentaje}%
      </div>
    </div>
  );
}

// Editor de los 14 items: el texto se puede corregir, pero la subescala
// (psiquica/somatica) y el orden son fijos porque de ellos depende el
// calculo de ansiedad_psiquica/ansiedad_somatica en el backend.
function EditorItemsHamilton() {
  const [items, setItems] = useState(null);
  const [editandoId, setEditandoId] = useState(null);
  const [textoEdit, setTextoEdit] = useState('');
  const [guardandoId, setGuardandoId] = useState(null);
  const [mensaje, setMensaje] = useState(null);

  useEffect(() => {
    fetch('/api/psicologia/hamilton-preguntas')
      .then((r) => r.json())
      .then(setItems);
  }, []);

  function iniciarEdicion(it) {
    setEditandoId(it.id);
    setTextoEdit(it.texto);
    setMensaje(null);
  }

  async function guardar(id) {
    if (!textoEdit.trim()) {
      setMensaje({ texto: 'El texto no puede quedar vacío', tipo: 'error' });
      return;
    }
    setGuardandoId(id);
    const res = await fetch(`/api/psicologia/hamilton-preguntas/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ texto: textoEdit }),
    });
    const data = await res.json();
    setGuardandoId(null);
    if (!res.ok) {
      setMensaje({ texto: data.error, tipo: 'error' });
      return;
    }
    setItems((prev) => prev.map((it) => (it.id === id ? data : it)));
    setEditandoId(null);
    setMensaje({ texto: 'Ítem actualizado ✓', tipo: 'exito' });
  }

  if (!items) return <p style={{ color: '#888', fontSize: 13 }}>Cargando…</p>;

  const grupos = [
    { clave: 'psiquica', etiqueta: 'Ansiedad psíquica' },
    { clave: 'somatica', etiqueta: 'Ansiedad somática' },
  ].map((g) => ({ ...g, items: items.filter((it) => it.subescala === g.clave).sort((a, b) => a.orden_global - b.orden_global) }));

  return (
    <div>
      <div style={{ background: '#fff8e6', border: '1px solid #f0d060', borderRadius: 10, padding: 14, marginBottom: 20, fontSize: 12, color: '#6b5900' }}>
        ⚠️ Solo se puede corregir la redacción de cada ítem. La subescala y el orden están fijos porque de ellos
        depende el cálculo de ansiedad psíquica/somática — cambiarlos invalidaría el resultado.
      </div>
      {mensaje && (
        <p style={{ fontSize: 12, marginBottom: 12, color: mensaje.tipo === 'error' ? '#c0392b' : '#2e7d32' }}>{mensaje.texto}</p>
      )}
      {grupos.map((grupo) => (
        <div key={grupo.clave} style={{ marginBottom: 20 }}>
          <h4 style={{ fontSize: 13, fontWeight: 700, color: '#555', margin: '0 0 8px 0' }}>{grupo.etiqueta}</h4>
          {grupo.items.map((it) => (
            <div key={it.id} style={{ background: '#fff', border: '1px solid #e5e7eb', borderRadius: 8, padding: 10, marginBottom: 6 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                <span style={{ fontSize: 11, fontWeight: 700, color: '#4a90d9', flexShrink: 0 }}>#{it.orden_global}</span>
                {editandoId === it.id ? (
                  <input
                    value={textoEdit}
                    onChange={(e) => setTextoEdit(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && guardar(it.id)}
                    autoFocus
                    style={{ flex: 1, height: 32, padding: '0 8px', borderRadius: 6, border: '1px solid #4a90d9', fontSize: 13, boxSizing: 'border-box' }}
                  />
                ) : (
                  <span style={{ flex: 1, fontSize: 13, color: '#333' }}>{it.texto}</span>
                )}
                {editandoId === it.id ? (
                  <div style={{ display: 'flex', gap: 4, flexShrink: 0 }}>
                    <button onClick={() => guardar(it.id)} disabled={guardandoId === it.id} style={{ width: 28, height: 28, border: 'none', borderRadius: 6, background: '#4a90d9', color: '#fff', cursor: 'pointer', fontSize: 12 }}>✓</button>
                    <button onClick={() => setEditandoId(null)} style={{ width: 28, height: 28, border: '1px solid #ddd', borderRadius: 6, background: '#fff', cursor: 'pointer', fontSize: 12 }}>✕</button>
                  </div>
                ) : (
                  <button onClick={() => iniciarEdicion(it)} style={{ width: 28, height: 28, flexShrink: 0, border: 'none', borderRadius: 6, background: '#eef1f5', cursor: 'pointer', fontSize: 12 }}>✏️</button>
                )}
              </div>
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}

export default function Psicologia() {
  const router = useRouter();
  const [usuario, setUsuario] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [busqueda, setBusqueda] = useState('');
  const [resultadosBusqueda, setResultadosBusqueda] = useState([]);
  const [alumnoSeleccionado, setAlumnoSeleccionado] = useState(null);
  const [historial, setHistorial] = useState(null);
  const [capturando, setCapturando] = useState(false);
  const [itemsTexto, setItemsTexto] = useState(null);
  const [items, setItems] = useState(Array(14).fill(null));
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState('');
  const [menuConfigAbierto, setMenuConfigAbierto] = useState(false);
  const [borrandoEvalId, setBorrandoEvalId] = useState(null);

  useEffect(() => {
    fetch('/api/psicologia/me')
      .then((res) => {
        if (!res.ok) throw new Error();
        return res.json();
      })
      .then((data) => {
        setUsuario(data);
        setCargando(false);
      })
      .catch(() => router.push('/psicologia/login'));

    fetch('/api/psicologia/hamilton-preguntas')
      .then((r) => r.json())
      .then((rows) => {
        if (Array.isArray(rows)) {
          setItemsTexto(rows.sort((a, b) => a.orden_global - b.orden_global).map((r) => r.texto));
        }
      });
  }, []);

  async function buscar(q) {
    setBusqueda(q);
    if (!q.trim()) {
      setResultadosBusqueda([]);
      return;
    }
    const res = await fetch(`/api/psicologia/buscar-alumnos?q=${encodeURIComponent(q)}`);
    setResultadosBusqueda(await res.json());
  }

  async function seleccionarAlumno(a) {
    setAlumnoSeleccionado(a);
    setResultadosBusqueda([]);
    setBusqueda('');
    setCapturando(false);
    setItems(Array(14).fill(null));
    setError('');
    const res = await fetch(`/api/psicologia/hamilton?alumnoId=${a.id}`);
    setHistorial(await res.json());
  }

  async function recargarHistorial() {
    const res = await fetch(`/api/psicologia/hamilton?alumnoId=${alumnoSeleccionado.id}`);
    setHistorial(await res.json());
  }

  async function guardarEvaluacion() {
    setError('');
    if (items.some((v) => v == null)) {
      setError('Debes calificar los 14 ítems.');
      return;
    }
    setGuardando(true);
    const res = await fetch('/api/psicologia/hamilton', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ alumnoId: alumnoSeleccionado.id, items }),
    });
    const data = await res.json();
    setGuardando(false);
    if (!res.ok) {
      setError(data.error);
      return;
    }
    setCapturando(false);
    setItems(Array(14).fill(null));
    recargarHistorial();
  }

  async function borrarEvaluacion(evaluacionId) {
    const res = await fetch('/api/psicologia/hamilton', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ evaluacionId, alumnoId: alumnoSeleccionado.id }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error);
      setBorrandoEvalId(null);
      return;
    }
    setBorrandoEvalId(null);
    recargarHistorial();
  }

  async function cerrarSesion() {
    await fetch('/api/psicologia/logout', { method: 'POST' });
    router.push('/psicologia/login');
  }

  function responder(indice, valor) {
    const copia = [...items];
    copia[indice] = valor;
    setItems(copia);
  }

  if (cargando || !itemsTexto) return <div style={{ padding: 40, textAlign: 'center', color: '#888' }}>Cargando…</div>;

  const totalRespondidos = items.filter((v) => v != null).length;
  const porcentaje = Math.round((totalRespondidos / 14) * 100);

  return (
    <div style={{ maxWidth: 820, margin: '0 auto', padding: '32px 20px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
        <div>
          <h1 style={{ fontSize: 20, margin: 0 }}>Módulo de orientación</h1>
          <p style={{ fontSize: 13, color: '#888', margin: '2px 0 0 0' }}>{usuario.nombre}</p>
        </div>
        <div style={{ display: 'flex', gap: 8, position: 'relative' }}>
          <button
            onClick={() => setMenuConfigAbierto(!menuConfigAbierto)}
            title="Configuración"
            style={{ width: 36, height: 36, border: '1px solid #e5e7eb', background: '#fff', borderRadius: 8, cursor: 'pointer', fontSize: 15 }}
          >
            ⚙️
          </button>
          <button
            onClick={cerrarSesion}
            style={{ height: 36, padding: '0 16px', border: '1px solid #ddd', background: '#fff', borderRadius: 8, fontSize: 13, cursor: 'pointer' }}
          >
            Cerrar sesión
          </button>
          {menuConfigAbierto && (
            <div style={{ position: 'absolute', top: 42, right: 0, width: 360, maxHeight: 420, overflowY: 'auto', background: '#fff', border: '1px solid #e5e7eb', borderRadius: 12, boxShadow: '0 4px 16px rgba(0,0,0,0.08)', zIndex: 10, padding: 14 }}>
              <p style={{ fontSize: 13, fontWeight: 700, margin: '0 0 10px 0' }}>✏️ Editar ítems de Hamilton</p>
              <EditorItemsHamilton />
            </div>
          )}
        </div>
      </div>

      {!alumnoSeleccionado && (
        <div style={{ position: 'relative' }}>
          <input
            placeholder="Buscar alumno por nombre o correo…"
            value={busqueda}
            onChange={(e) => buscar(e.target.value)}
            style={{ width: '100%', height: 44, padding: '0 14px', borderRadius: 10, border: '1px solid #e5e7eb', fontSize: 14, boxSizing: 'border-box' }}
          />
          {resultadosBusqueda.length > 0 && (
            <div style={{ border: '1px solid #e5e7eb', borderRadius: 10, marginTop: 6, overflow: 'hidden' }}>
              {resultadosBusqueda.map((a) => (
                <button
                  key={a.id}
                  onClick={() => seleccionarAlumno(a)}
                  style={{ display: 'block', width: '100%', textAlign: 'left', padding: 12, border: 'none', borderBottom: '1px solid #f0f0f0', background: '#fff', cursor: 'pointer' }}
                >
                  <p style={{ margin: 0, fontSize: 14, fontWeight: 600 }}>{a.nombre}</p>
                  <p style={{ margin: '2px 0 0 0', fontSize: 12, color: '#888' }}>
                    {a.email} · {a.num_evaluaciones} evaluación(es) previa(s)
                  </p>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {alumnoSeleccionado && (
        <div>
          <button
            onClick={() => setAlumnoSeleccionado(null)}
            style={{ background: 'none', border: 'none', color: '#4a90d9', fontSize: 13, cursor: 'pointer', marginBottom: 16, padding: 0 }}
          >
            ← Buscar otro alumno
          </button>

          <div style={{ background: '#fafbfc', border: '1px solid #eee', borderRadius: 12, padding: 16, marginBottom: 20 }}>
            <p style={{ margin: 0, fontSize: 16, fontWeight: 600 }}>{alumnoSeleccionado.nombre}</p>
            <p style={{ margin: '2px 0 0 0', fontSize: 13, color: '#888' }}>{alumnoSeleccionado.email}</p>
          </div>

          {!capturando && (
            <>
              <button
                onClick={() => setCapturando(true)}
                style={{ height: 42, padding: '0 20px', background: '#0f2a44', color: '#fff', border: 'none', borderRadius: 10, fontSize: 14, fontWeight: 600, cursor: 'pointer', marginBottom: 24 }}
              >
                + Nueva evaluación
              </button>

              <h3 style={{ fontSize: 14, fontWeight: 600, marginBottom: 10 }}>Historial</h3>
              {!historial && <p style={{ color: '#888', fontSize: 13 }}>Cargando…</p>}
              {historial && historial.length === 0 && <p style={{ color: '#888', fontSize: 13 }}>Sin evaluaciones previas.</p>}
              {error && <p style={{ color: '#c0392b', fontSize: 13, marginBottom: 10 }}>{error}</p>}
              {historial && historial.map((h) => (
                <div key={h.id} style={{ background: '#fff', border: '1px solid #e5e7eb', borderRadius: 10, padding: 14, marginBottom: 10 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
                    <div style={{ minWidth: 0 }}>
                      <p style={{ margin: '0 0 6px 0', fontSize: 12, color: '#888' }}>
                        {new Date(h.creado_en).toLocaleString('es-MX')} · capturado por {h.capturado_por || 'usuario eliminado'}
                      </p>
                      <p style={{ margin: '0 0 4px 0', fontSize: 13 }}><strong>Puntuación total:</strong> {h.puntuacion_total} — {h.nivel}</p>
                      <p style={{ margin: 0, fontSize: 13 }}>
                        <strong>Ansiedad psíquica:</strong> {h.ansiedad_psiquica} · <strong>Ansiedad somática:</strong> {h.ansiedad_somatica}
                      </p>
                    </div>
                    <button
                      onClick={() => setBorrandoEvalId(borrandoEvalId === h.id ? null : h.id)}
                      title="Borrar esta evaluación (permite repetir el test)"
                      style={{ width: 32, height: 32, flexShrink: 0, border: 'none', borderRadius: 8, background: '#fdeceb', color: '#c0392b', cursor: 'pointer', fontSize: 14 }}
                    >
                      🗑️
                    </button>
                  </div>
                  {borrandoEvalId === h.id && (
                    <div style={{ marginTop: 10, paddingTop: 10, borderTop: '1px solid #f0f0f0' }}>
                      <p style={{ fontSize: 12, color: '#7a1f14', margin: '0 0 8px 0' }}>
                        ⚠️ Esto borra esta evaluación por completo (no se puede deshacer) y le permite al alumno
                        volver a presentar el test.
                      </p>
                      <div style={{ display: 'flex', gap: 8 }}>
                        <button
                          onClick={() => borrarEvaluacion(h.id)}
                          style={{ height: 34, padding: '0 14px', background: '#c0392b', color: '#fff', border: 'none', borderRadius: 8, fontSize: 12, fontWeight: 600, cursor: 'pointer' }}
                        >
                          Sí, borrar
                        </button>
                        <button
                          onClick={() => setBorrandoEvalId(null)}
                          style={{ height: 34, padding: '0 14px', background: '#fff', border: '1px solid #ddd', borderRadius: 8, fontSize: 12, cursor: 'pointer' }}
                        >
                          Cancelar
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </>
          )}

          {capturando && (
            <div>
              <p style={{ fontSize: 13, color: '#888', marginBottom: 16 }}>
                Califica cada ítem según tu observación durante la entrevista (0 = ausente, 4 = muy grave/incapacitante).
              </p>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
                <p style={{ margin: 0, fontSize: 15, fontWeight: 700, color: '#222' }}>
                  {totalRespondidos} de 14 ítems calificados
                </p>
                <CirculoProgreso porcentaje={porcentaje} />
              </div>

              {/* Misma cuadrícula compartida (stepper + contenido en la
                  misma fila de grid) que en /bienestar, para que el
                  numerito de cada ítem quede siempre alineado con su
                  pregunta sin importar cuánto mida el texto o si los
                  botones se envuelven en 2 líneas. */}
              <div
                className="hamilton-grid"
                style={{ display: 'grid', gridTemplateColumns: '40px 1fr', columnGap: 20, position: 'relative' }}
              >
                <div
                  className="hamilton-linea"
                  style={{
                    gridColumn: 1, gridRow: `1 / ${itemsTexto.length + 1}`,
                    justifySelf: 'center', width: 2, background: '#e5e7eb', zIndex: 0,
                  }}
                />

                {itemsTexto.map((_, i) => {
                  const respondido = items[i] != null;
                  return (
                    <div
                      key={`paso-${i}`}
                      className="hamilton-paso"
                      style={{ gridColumn: 1, gridRow: i + 1, display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1 }}
                    >
                      <span
                        title={`Ítem ${i + 1}${respondido ? ' — calificado' : ''}`}
                        style={{
                          width: 30, height: 30, borderRadius: '50%', fontSize: 12, fontWeight: 700,
                          background: respondido ? '#22c55e' : '#eee',
                          color: respondido ? '#fff' : '#888',
                          display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
                        }}
                      >
                        {i + 1}
                      </span>
                    </div>
                  );
                })}

                {itemsTexto.map((texto, i) => (
                  <div
                    key={`item-${i}`}
                    style={{ gridColumn: 2, gridRow: i + 1, paddingBottom: 14, marginBottom: 14, borderBottom: i < itemsTexto.length - 1 ? '1px solid #f0f0f0' : 'none' }}
                  >
                    <p style={{ margin: '0 0 8px 0', fontSize: 14 }}>{texto}</p>
                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                      {ESCALA.map((op) => (
                        <button
                          key={op.v}
                          onClick={() => responder(i, op.v)}
                          style={{
                            flex: '1 0 80px', padding: '8px 4px', borderRadius: 8, cursor: 'pointer', fontSize: 12, textAlign: 'center',
                            border: items[i] === op.v ? '2px solid #4a90d9' : '1px solid #ddd',
                            background: items[i] === op.v ? '#eaf2fb' : '#fff',
                            color: items[i] === op.v ? '#3a5b7a' : '#555',
                            fontWeight: items[i] === op.v ? 600 : 400,
                          }}
                        >
                          {op.v} — {op.l}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>

              {error && <p style={{ color: '#c0392b', fontSize: 13, marginTop: 4, marginBottom: 12 }}>{error}</p>}
              <div style={{ display: 'flex', gap: 10 }}>
                <button
                  onClick={guardarEvaluacion}
                  disabled={guardando}
                  style={{ height: 42, padding: '0 20px', background: guardando ? '#a9c6e8' : '#4a90d9', color: '#fff', border: 'none', borderRadius: 10, fontSize: 14, fontWeight: 600, cursor: guardando ? 'default' : 'pointer' }}
                >
                  {guardando ? 'Guardando…' : 'Guardar evaluación'}
                </button>
                <button
                  onClick={() => { setCapturando(false); setItems(Array(14).fill(null)); setError(''); }}
                  style={{ height: 42, padding: '0 20px', background: '#fff', border: '1px solid #ddd', borderRadius: 10, fontSize: 14, cursor: 'pointer' }}
                >
                  Cancelar
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      <style jsx global>{`
        @media (max-width: 560px) {
          .hamilton-grid { grid-template-columns: 1fr !important; }
          .hamilton-paso, .hamilton-linea { display: none !important; }
        }
      `}</style>
    </div>
  );
}
