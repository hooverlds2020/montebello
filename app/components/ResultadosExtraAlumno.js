// Resultados de solo lectura de los modulos "Lectura de velocidad" y "Vocacional",
// para revision del personal en el detalle del alumno. Bienestar NO va aqui:
// es confidencial y se consulta aparte, con la clave de psicologia.

// Mismos nombres que ve el alumno en su pantalla de resultado (pages/vocacional.js).
const AREAS_VOCACIONAL = {
  I: 'Arte y Creatividad',
  II: 'Ciencias Sociales',
  III: 'Económica, Administrativa y Financiera',
  IV: 'Ciencia y Tecnología',
  V: 'Ciencias Ecológicas, Biológicas y de la Salud',
};
const ACTIVIDADES_POR_AREA = 16; // cada area del instrumento tiene 16 actividades

const tarjeta = { background: '#fff', border: '1px solid #e5e7eb', borderRadius: 16, padding: 20, marginBottom: 20 };

function formatoTiempo(segundos) {
  if (segundos == null || !Number.isFinite(Number(segundos))) return '—';
  const total = Math.round(Number(segundos));
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')} min`;
}

function Dato({ etiqueta, valor, nota }) {
  return (
    <div style={{ background: '#f8fafc', border: '1px solid #eef0f3', borderRadius: 12, padding: '12px 14px' }}>
      <p style={{ margin: 0, fontSize: 11, fontWeight: 'bold', color: '#9aa1ac', textTransform: 'uppercase', letterSpacing: 0.4 }}>{etiqueta}</p>
      <p style={{ margin: '6px 0 0 0', fontSize: 22, fontWeight: 800, color: '#111' }}>{valor}</p>
      {nota && <p style={{ margin: '2px 0 0 0', fontSize: 12, color: '#888' }}>{nota}</p>}
    </div>
  );
}

function Vacio({ children }) {
  return <p style={{ color: '#888', margin: '8px 0 0 0' }}>{children}</p>;
}

function LecturaVelocidad({ lectura }) {
  return (
    <div style={tarjeta}>
      <h3 style={{ margin: 0, fontSize: 18 }}>⏱️ Lectura de velocidad</h3>
      {!lectura && <Vacio>Este alumno aún no ha presentado la lectura de velocidad.</Vacio>}
      {lectura && (
        <>
          <p style={{ margin: '4px 0 16px 0', fontSize: 13, color: '#888' }}>
            Intento más reciente{lectura.titulo ? ` · “${lectura.titulo}”` : ''}
          </p>
          {lectura.estado !== 'finalizado' ? (
            <p style={{ margin: 0, padding: '10px 14px', background: '#fffbeb', border: '1px solid #fde68a', borderRadius: 10, fontSize: 13, color: '#92400e' }}>
              El alumno inició la lectura pero todavía no la termina. Los resultados aparecerán cuando la finalice.
            </p>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 12 }}>
              <Dato etiqueta="Palabras por minuto" valor={lectura.ppm != null ? lectura.ppm : '—'} />
              <Dato etiqueta="Tiempo de lectura" valor={formatoTiempo(lectura.tiempoSegundos)} nota={lectura.totalPalabras ? `Texto de ${lectura.totalPalabras} palabras` : null} />
              <Dato
                etiqueta="Comprensión"
                valor={lectura.totalPreguntas > 0 ? `${lectura.aciertos} de ${lectura.totalPreguntas}` : '—'}
                nota={lectura.totalPreguntas > 0 ? `${Math.round((lectura.aciertos / lectura.totalPreguntas) * 100)}% de aciertos` : null}
              />
            </div>
          )}
        </>
      )}
    </div>
  );
}

function Vocacional({ vocacional }) {
  const areas = vocacional
    ? Object.keys(AREAS_VOCACIONAL)
        .map((clave) => ({ clave, nombre: AREAS_VOCACIONAL[clave], puntaje: Number(vocacional.puntajes?.[clave]) || 0 }))
        .sort((a, b) => b.puntaje - a.puntaje)
    : [];
  const destacadas = areas.slice(0, 2);
  return (
    <div style={tarjeta}>
      <h3 style={{ margin: 0, fontSize: 18 }}>🧭 Intereses vocacionales</h3>
      {!vocacional && <Vacio>Este alumno aún no ha contestado el test vocacional.</Vacio>}
      {vocacional && (
        <>
          <p style={{ margin: '4px 0 16px 0', fontSize: 13, color: '#888' }}>
            {vocacional.fecha ? `Contestado el ${new Date(vocacional.fecha).toLocaleDateString('es-MX', { day: '2-digit', month: 'long', year: 'numeric' })} · ` : ''}
            Puntaje de interés por área (máximo {ACTIVIDADES_POR_AREA})
          </p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 18 }}>
            <span style={{ fontSize: 12, color: '#555', alignSelf: 'center' }}>Mayor interés:</span>
            {destacadas.map((a) => (
              <span key={a.clave} style={{ fontSize: 13, fontWeight: 'bold', color: '#0d3b66', background: '#e8f1fb', border: '1px solid #c9ddf3', borderRadius: 999, padding: '4px 12px' }}>
                {a.nombre}
              </span>
            ))}
          </div>
          {areas.map((a, i) => (
            <div key={a.clave} style={{ marginBottom: 12 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, fontSize: 13, marginBottom: 4 }}>
                <span style={{ fontWeight: i < 2 ? 'bold' : 500 }}>{a.nombre}</span>
                <span style={{ color: '#555', whiteSpace: 'nowrap' }}>{a.puntaje} de {ACTIVIDADES_POR_AREA}</span>
              </div>
              <div style={{ height: 8, borderRadius: 999, background: '#eef0f3', overflow: 'hidden' }}>
                <div style={{ width: `${Math.min(100, (a.puntaje / ACTIVIDADES_POR_AREA) * 100)}%`, height: '100%', borderRadius: 999, background: i < 2 ? '#4a90d9' : '#b6c4d6' }} />
              </div>
            </div>
          ))}
          <p style={{ margin: '14px 0 0 0', fontSize: 11, color: '#aaa' }}>
            Resultado orientativo de intereses; no es un diagnóstico ni una calificación.
          </p>
        </>
      )}
    </div>
  );
}

export default function ResultadosExtraAlumno({ tab, lectura, vocacional }) {
  if (tab === 'lectura') return <LecturaVelocidad lectura={lectura} />;
  if (tab === 'vocacional') return <Vocacional vocacional={vocacional} />;
  return null;
}
