import { useState, useEffect } from 'react';

export default function EditorPreguntasVocacional({ mostrarToast }) {
    const [items, setItems] = useState(null);
    const [editandoId, setEditandoId] = useState(null);
    const [textoEdit, setTextoEdit] = useState('');
    const [guardandoId, setGuardandoId] = useState(null);
    const [busqueda, setBusqueda] = useState('');

    useEffect(() => {
      fetch('/api/admin/vocacional-preguntas')
        .then((r) => r.json())
        .then(setItems);
    }, []);

    function iniciarEdicion(it) {
      setEditandoId(it.id);
      setTextoEdit(it.texto);
    }

    async function guardar(id) {
      if (!textoEdit.trim()) {
        mostrarToast('El texto no puede quedar vacio', 'error');
        return;
      }
      setGuardandoId(id);
      const res = await fetch(`/api/admin/vocacional-preguntas/${id}`, {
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
      setItems((prev) => prev.map((it) => (it.id === id ? data : it)));
      setEditandoId(null);
      mostrarToast('Actividad actualizada ✓', 'exito');
    }

    if (!items) return <p style={{ color: '#888', fontSize: 13 }}>Cargando...</p>;

    const etiquetasArea = {
      I: '🎨 I. Arte y Creatividad',
      II: '👥 II. Ciencias Sociales',
      III: '💼 III. Economica, Administrativa y Financiera',
      IV: '⚙️ IV. Ciencia y Tecnologia',
      V: '🌿 V. Ciencias Ecologicas, Biologicas y de la Salud',
    };
    const q = busqueda.trim().toLowerCase();
    const itemsFiltrados = q ? items.filter((it) => it.texto.toLowerCase().includes(q)) : items;
    const grupos = ['I', 'II', 'III', 'IV', 'V'].map((clave) => ({
      clave,
      etiqueta: etiquetasArea[clave],
      items: itemsFiltrados.filter((it) => it.area === clave).sort((a, b) => a.orden_area - b.orden_area),
    }));

    return (
      <div>
        <div style={{ background: '#fff8e6', border: '1px solid #f0d060', borderRadius: 10, padding: 14, marginBottom: 20, fontSize: 12, color: '#6b5900' }}>
          ⚠️ Solo se puede corregir la redaccion de cada actividad. El area y el orden estan fijos porque de
          ellos depende el calculo del resultado por area, cambiarlos invalidaria el resultado.
        </div>
        <input
          placeholder="Buscar actividad..."
          value={busqueda}
          onChange={(e) => setBusqueda(e.target.value)}
          style={{ width: '100%', height: 40, padding: '0 14px', borderRadius: 10, border: '1px solid #e5e7eb', fontSize: 14, boxSizing: 'border-box', marginBottom: 20 }}
        />
        {grupos.map((grupo) => (
          <div key={grupo.clave} style={{ marginBottom: 24 }}>
            <h3 style={{ fontSize: 13, fontWeight: 700, color: '#555', margin: '0 0 10px 0' }}>
              {grupo.etiqueta} <span style={{ fontWeight: 400, color: '#aaa' }}>({grupo.items.length})</span>
            </h3>
            {grupo.items.map((it) => (
              <div key={it.id} style={{ background: '#fff', border: '1px solid #e5e7eb', borderRadius: 10, padding: 12, marginBottom: 8 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                  <span style={{ fontSize: 11, fontWeight: 700, color: '#4a90d9', flexShrink: 0 }}>#{it.orden_global}</span>
                  {editandoId === it.id ? (
                    <input
                      value={textoEdit}
                      onChange={(e) => setTextoEdit(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && guardar(it.id)}
                      autoFocus
                      style={{ flex: 1, height: 34, padding: '0 10px', borderRadius: 6, border: '1px solid #4a90d9', fontSize: 13, boxSizing: 'border-box' }}
                    />
                  ) : (
                    <span style={{ flex: 1, fontSize: 13, color: '#333' }}>{it.texto}</span>
                  )}
                  {editandoId === it.id ? (
                    <div style={{ display: 'flex', gap: 4, flexShrink: 0 }}>
                      <button
                        onClick={() => guardar(it.id)}
                        disabled={guardandoId === it.id}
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
                      onClick={() => iniciarEdicion(it)}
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
