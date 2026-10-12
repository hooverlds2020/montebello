import dynamic from 'next/dynamic';
import { btnStyle } from './estilos';

const ReactQuill = dynamic(() => import('react-quill'), { ssr: false });

// Tarjetas de configuracion del examen (umbral, tiempo, intentos, instrucciones)
// y sus editores. El estado vive en useConfigExamen (lo recibe en `config`).
export default function PanelConfigExamen({ config }) {
  const {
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
    setInstruccionesInput,
    setIntentosInput,
    setTiempoInput,
    setUmbralInput,
    tiempoInput,
    tiempoLimiteMinutos,
    umbralAprobacion,
    umbralInput,
  } = config;
  const tarjetasConfig = [
    { etiqueta: 'Umbral aprobación', valor: `${umbralAprobacion}%`, onEditar: () => setEditandoUmbral(true) },
    { etiqueta: 'Tiempo límite', valor: `${tiempoLimiteMinutos} min`, onEditar: () => setEditandoTiempo(true) },
    { etiqueta: 'Intentos', valor: intentosPermitidos === 0 ? 'Ilimitados' : String(intentosPermitidos), onEditar: () => setEditandoIntentos(true) },
    { etiqueta: 'Instrucciones', valor: instrucciones ? 'Configuradas ✓' : 'Sin configurar', chico: !instrucciones, onEditar: () => setEditandoInstrucciones(true) },
  ];
  return (
    <>
      <div className="alumnos-config-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12, marginBottom: 28 }}>
        {tarjetasConfig.map((t) => (
          <div key={t.etiqueta} style={{ background: '#fff', border: '1px solid #e5e7eb', borderRadius: 16, padding: 16, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ minWidth: 0 }}>
              <p style={{ margin: 0, fontSize: 11, fontWeight: 'bold', color: '#9aa1ac', textTransform: 'uppercase', letterSpacing: 0.4 }}>{t.etiqueta}</p>
              <p style={{ margin: '6px 0 0 0', fontSize: t.chico ? 13 : 18, fontWeight: 'bold', color: t.chico ? '#aaa' : '#222', fontStyle: t.chico ? 'italic' : 'normal' }}>{t.valor}</p>
            </div>
            <button
              onClick={t.onEditar}
              title="Editar"
              style={{ width: 32, height: 32, borderRadius: '50%', border: '1px solid #e5e7eb', background: '#fafbfc', cursor: 'pointer', fontSize: 13, flexShrink: 0 }}
            >
              ✏️
            </button>
          </div>
        ))}
      </div>

      {(editandoUmbral || editandoTiempo || editandoIntentos || editandoInstrucciones) && (
        <div style={{ background: '#fff', border: '1px solid #e5e7eb', borderRadius: 16, padding: 20, marginBottom: 28 }}>
          {editandoUmbral && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <span style={{ fontSize: 13, color: '#666' }}>Umbral de aprobación (verde/rojo en toda la app):</span>
              <input
                type="number" min="0" max="100" value={umbralInput}
                onChange={(e) => setUmbralInput(parseInt(e.target.value, 10) || 0)}
                style={{ width: 60, padding: 4 }}
              />
              <button onClick={guardarUmbral} style={btnStyle('primario', { padding: '4px 10px', fontSize: 12 })}>Guardar</button>
              <button onClick={() => setEditandoUmbral(false)} style={btnStyle('secundario', { padding: '4px 10px', fontSize: 12 })}>Cancelar</button>
            </div>
          )}
          {editandoTiempo && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <span style={{ fontSize: 13, color: '#666' }}>Tiempo límite del examen (para exámenes nuevos):</span>
              <input
                type="number" min="1" max="600" value={tiempoInput}
                onChange={(e) => setTiempoInput(parseInt(e.target.value, 10) || 1)}
                style={{ width: 70, padding: 4 }}
              />
              <span style={{ fontSize: 13 }}>minutos</span>
              <button onClick={guardarTiempo} style={btnStyle('primario', { padding: '4px 10px', fontSize: 12 })}>Guardar</button>
              <button onClick={() => setEditandoTiempo(false)} style={btnStyle('secundario', { padding: '4px 10px', fontSize: 12 })}>Cancelar</button>
            </div>
          )}
          {editandoIntentos && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <span style={{ fontSize: 13, color: '#666' }}>Intentos permitidos por alumno (0 = ilimitados):</span>
              <input
                type="number" min="0" max="20" value={intentosInput}
                onChange={(e) => setIntentosInput(parseInt(e.target.value, 10) || 0)}
                style={{ width: 60, padding: 4 }}
              />
              <button onClick={guardarIntentos} style={btnStyle('primario', { padding: '4px 10px', fontSize: 12 })}>Guardar</button>
              <button onClick={() => setEditandoIntentos(false)} style={btnStyle('secundario', { padding: '4px 10px', fontSize: 12 })}>Cancelar</button>
            </div>
          )}
          {editandoInstrucciones && (
            <div>
              <span style={{ fontSize: 13, color: '#666', display: 'block', marginBottom: 8 }}>
                Instrucciones del examen (se le muestran al alumno antes de empezar, separadas de las lecturas):
              </span>
              <div style={{ background: '#fff', marginBottom: 8 }}>
                <ReactQuill theme="snow" value={instruccionesInput} onChange={setInstruccionesInput} placeholder="Ej. Reglas del examen, tiempo disponible, qué hacer si se corta la luz, etc." />
              </div>
              <button onClick={guardarInstrucciones} style={btnStyle('primario', { marginRight: 8 })}>Guardar</button>
              <button onClick={() => { setInstruccionesInput(instrucciones); setEditandoInstrucciones(false); }} style={btnStyle('secundario')}>Cancelar</button>
            </div>
          )}
        </div>
      )}
    </>
  );
}
