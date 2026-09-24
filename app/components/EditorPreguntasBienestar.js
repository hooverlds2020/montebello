import { useState, useEffect } from 'react';

  // Se abre desde el botón "✏️ Editar preguntas" dentro del engrane de
  // PanelBienestar (reemplaza al bloque de solo-lectura "Ver las 24
  // afirmaciones" que había antes).
  //
  // Editor de las 24 preguntas del TMMS-24: el texto se puede corregir,
  // pero la subescala (Atención/Claridad/Regulación) y el orden NUNCA se
  // editan desde aquí — son parte del instrumento validado y de eso
  // depende el cálculo de percepción/comprensión/regulación en
  // guardar.js. Por eso no hay botón de "agregar" ni "borrar" pregunta.
export default function EditorPreguntasBienestar({ mostrarToast }) {
    const [preguntas, setPreguntas] = useState(null);
    const [editandoId, setEditandoId] = useState(null);
    const [textoEdit, setTextoEdit] = useState('');
    const [guardandoId, setGuardandoId] = useState(null);

    useEffect(() => {
      fetch('/api/admin/bienestar-preguntas')
        .then((r) => r.json())
        .then(setPreguntas);
    }, []);

    function iniciarEdicion(p) {
      setEditandoId(p.id);
      setTextoEdit(p.texto);
    }

    async function guardar(id) {
      if (!textoEdit.trim()) {
        mostrarToast('El texto no puede quedar vacío', 'error');
        return;
      }
      setGuardandoId(id);
      const res = await fetch(`/api/admin/bienestar-preguntas/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ texto: textoEdit }),
      });
      const data = await res.json();
      setGuardandoId(null);
      if (!res.ok) {
        mostrarToast(data.error, 'error');
        return;
      }
      setPreguntas((prev) => prev.map((p) => (p.id === id ? data : p)));
      setEditandoId(null);
      mostrarToast('Pregunta actualizada ✓', 'exito');
    }

    if (!preguntas) return <p style={{ color: '#888', fontSize: 13 }}>Cargando…</p>;

    const etiquetasSubescala = { atencion: '🎯 Atención', claridad: '💡 Claridad', regulacion: '⚖️ Regulación' };
    const grupos = ['atencion', 'claridad', 'regulacion'].map((clave) => ({
      clave,
      etiqueta: etiquetasSubescala[clave],
      items: preguntas.filter((p) => p.subescala === clave).sort((a, b) => a.orden_subescala - b.orden_subescala),
    }));

    return (
      <div>
        <div style={{ background: '#fff8e6', border: '1px solid #f0d060', borderRadius: 10, padding: 14, marginBottom: 20, fontSize: 12, color: '#6b5900' }}>
          ⚠️ Solo se puede corregir la redacción de cada pregunta. La subescala y el orden están fijos porque
          de ellos depende el cálculo de Atención/Claridad/Regulación — cambiarlos invalidaría el resultado.
        </div>

        {grupos.map((grupo) => (
          <div key={grupo.clave} style={{ marginBottom: 24 }}>
            <h3 style={{ fontSize: 13, fontWeight: 700, color: '#555', margin: '0 0 10px 0' }}>
              {grupo.etiqueta} <span style={{ fontWeight: 400, color: '#aaa' }}>({grupo.items.length} preguntas)</span>
            </h3>
            {grupo.items.map((p) => (
              <div key={p.id} style={{ background: '#fff', border: '1px solid #e5e7eb', borderRadius: 10, padding: 12, marginBottom: 8 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                  <span style={{ fontSize: 11, fontWeight: 700, color: '#4a90d9', flexShrink: 0 }}>#{p.orden_global}</span>
                  {editandoId === p.id ? (
                    <input
                      value={textoEdit}
                      onChange={(e) => setTextoEdit(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && guardar(p.id)}
                      autoFocus
                      style={{ flex: 1, height: 34, padding: '0 10px', borderRadius: 6, border: '1px solid #4a90d9', fontSize: 13, boxSizing: 'border-box' }}
                    />
                  ) : (
                    <span style={{ flex: 1, fontSize: 13, color: '#333' }}>{p.texto}</span>
                  )}
                  {editandoId === p.id ? (
                    <div style={{ display: 'flex', gap: 4, flexShrink: 0 }}>
                      <button
                        onClick={() => guardar(p.id)}
                        disabled={guardandoId === p.id}
                        style={{ width: 30, height: 30, border: 'none', borderRadius: 6, background: '#4a90d9', color: '#fff', cursor: 'pointer', fontSize: 13 }}
                      >
                        ✓
                      </button>
                      <button
                        onClick={() => setEditandoId(null)}
                        style={{ width: 30, height: 30, border: '1px solid #ddd', borderRadius: 6, background: '#fff', cursor: 'pointer', fontSize: 13 }}
                      >
                        ✕
                      </button>
                    </div>
                  ) : (
                    <button
                      onClick={() => iniciarEdicion(p)}
                      title="Editar texto"
                      style={{ width: 30, height: 30, flexShrink: 0, border: 'none', borderRadius: 6, background: '#eef1f5', cursor: 'pointer', fontSize: 13 }}
                    >
                      ✏️
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        ))}
      </div>
    );
  }
