// Resultados de solo lectura de los modulos "Lectura de velocidad" y "Vocacional",
// para revision del personal en el detalle del alumno. Bienestar NO va aqui:
// es confidencial y se consulta aparte, con la clave de psicologia.

import { useState } from 'react';

// Mismos nombres que ve el alumno en su pantalla de resultado (pages/vocacional.js).
export const AREAS_VOCACIONAL = {
  I: 'Arte y Creatividad',
  II: 'Ciencias Sociales',
  III: 'Económica, Administrativa y Financiera',
  IV: 'Ciencia y Tecnología',
  V: 'Ciencias Ecológicas, Biológicas y de la Salud',
};
const ACTIVIDADES_POR_AREA = 16; // cada area del instrumento tiene 16 actividades
export const PROFESIONES_VOCACIONAL = {
  "I": "Diseño gráfico, diseño y decoración de interiores, diseño de jardines, diseño de modas, diseño de joyas, artes plásticas (pintura, escultura, danza, teatro, artesanía, cerámica), dibujo publicitario, restauración y museología, modelaje, fotografía, gestión gráfica y publicitaria, locución y publicidad, actuación, camarografía, arte industrial, producción audiovisual y multimedia, comunicación y producción en radio y televisión, diseño del paisaje, cine y video, comunicación escénica para televisión, música.",
  "II": "Psicología, trabajo social, idiomas, educación internacional, historia y geografía, periodismo, periodismo digital, derecho, ciencias políticas, sociología, antropología, arqueología, gestión social y desarrollo, consejería familiar, comunicación y publicidad, administración educativa, educación especial, psicopedagogía, estimulación temprana, traducción simultánea, lingüística, educación de párvulos, bibliotecología, museología, relaciones internacionales y diplomacia, hotelería y turismo, teología.",
  "III": "Administración de empresas, contabilidad, auditoría, ventas, márquetin estratégico, gestión y negocios internacionales, gestión empresarial, gestión financiera, ingeniería comercial, comercio exterior, banca y finanzas, gestión de recursos humanos, ciencias económicas y financieras, ciencias empresariales, comercio electrónico, emprendimiento, gestión de organismos públicos, gestión de centros educativos.",
  "IV": "Ingeniería en sistemas computacionales, geología, ingeniería civil, arquitectura, electrónica, telemática, telecomunicaciones, ingeniería mecatrónica (robótica), imagen y sonido, minas, petróleo y metalurgia, ingeniería mecánica, ingeniería industrial, física, matemáticas aplicadas, ingeniería en estadística, ingeniería automotriz, biotecnología ambiental, ingeniería geográfica, carreras militares, astronomía.",
  "V": "Biología, bioquímica, farmacia, biología marina, bioanálisis, biotecnología, ciencias ambientales, zootecnia, veterinaria, nutrición y estética, cosmetología, dietética y estética, medicina, obstetricia, urgencias médicas, odontología, enfermería, oceanografía, agronomía, horticultura y fruticultura, ingeniería de alimentos, gastronomía, cultura física, deportes y rehabilitación, gestión ambiental, ingeniería ambiental, optometría."
};
// Copiadas de pages/vocacional.js (AREAS_INFO) al aplicar la Fase 7; son las mismas que ve el alumno.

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
  const [fijada, setFijada] = useState(null); // area abierta con clic (celular/tablet)
  const [encima, setEncima] = useState(null); // area abierta con el mouse
  const areas = vocacional
    ? Object.keys(AREAS_VOCACIONAL)
        .map((clave) => ({ clave, nombre: AREAS_VOCACIONAL[clave], puntaje: Number(vocacional.puntajes?.[clave]) || 0 }))
        .sort((a, b) => b.puntaje - a.puntaje)
    : [];
  const destacadas = areas.slice(0, 2);
  const otras = areas.slice(2);
  const barra = (puntaje, color) => (
    <div style={{ height: 8, borderRadius: 999, background: '#eef0f3', overflow: 'hidden' }}>
      <div style={{ width: `${Math.min(100, (puntaje / ACTIVIDADES_POR_AREA) * 100)}%`, height: '100%', borderRadius: 999, background: color }} />
    </div>
  );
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

          {destacadas.map((a, i) => (
            <div key={a.clave} style={{ marginBottom: 12, padding: '14px 16px', borderRadius: 12, border: i === 0 ? '1px solid #4a90d9' : '1px solid #e5e7eb', background: i === 0 ? '#e8f1fb' : '#f8fafc' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 12 }}>
                <span style={{ fontSize: 11, fontWeight: 'bold', letterSpacing: 0.6, color: '#4a90d9', textTransform: 'uppercase' }}>{i + 1}ª opción</span>
                <span style={{ fontSize: 13, fontWeight: 'bold', color: '#333', whiteSpace: 'nowrap' }}>{a.puntaje} de {ACTIVIDADES_POR_AREA}</span>
              </div>
              <h4 style={{ margin: '2px 0 8px 0', fontSize: 16 }}>{a.nombre}</h4>
              {barra(a.puntaje, '#4a90d9')}
              <p style={{ margin: '10px 0 0 0', fontSize: 12.5, color: '#555', lineHeight: 1.6 }}>{PROFESIONES_VOCACIONAL[a.clave]}</p>
            </div>
          ))}

          <p style={{ margin: '18px 0 8px 0', fontSize: 12, fontWeight: 'bold', color: '#9aa1ac', textTransform: 'uppercase', letterSpacing: 0.4 }}>
            Otras áreas <span style={{ fontWeight: 500, textTransform: 'none' }}>· pasa el mouse o toca para ver las carreras</span>
          </p>
          {otras.map((a) => {
            const abierta = encima === a.clave || fijada === a.clave;
            return (
              <div
                key={a.clave}
                onMouseEnter={() => setEncima(a.clave)}
                onMouseLeave={() => setEncima(null)}
                onClick={() => setFijada(fijada === a.clave ? null : a.clave)}
                style={{ marginBottom: 8, padding: '10px 14px', borderRadius: 10, border: '1px solid #eef0f3', background: abierta ? '#f8fafc' : '#fff', cursor: 'pointer' }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, fontSize: 13, marginBottom: 4 }}>
                  <span style={{ fontWeight: 500 }}>{a.nombre}</span>
                  <span style={{ color: '#555', whiteSpace: 'nowrap' }}>{a.puntaje} de {ACTIVIDADES_POR_AREA}</span>
                </div>
                {barra(a.puntaje, '#b6c4d6')}
                {abierta && (
                  <p style={{ margin: '10px 0 0 0', fontSize: 12.5, color: '#555', lineHeight: 1.6 }}>{PROFESIONES_VOCACIONAL[a.clave]}</p>
                )}
              </div>
            );
          })}

          <p style={{ margin: '14px 0 0 0', fontSize: 11, color: '#aaa' }}>
            Resultado orientativo de intereses; no es un diagnóstico ni una calificación.
          </p>
        </>
      )}
    </div>
  );
}

export default function ResultadosExtraAlumno({ tab, lectura, vocacional }) {
  if (tab !== 'lectura' && tab !== 'vocacional') return null;
  // Altura minima = la de la pantalla: asi la pagina siempre es lo bastante larga para tener
  // barra de desplazamiento y no 'brinca' de lado al cambiar entre pestanas largas y cortas.
  return (
    <div style={{ minHeight: '100vh' }}>
      {tab === 'lectura' ? <LecturaVelocidad lectura={lectura} /> : <Vocacional vocacional={vocacional} />}
    </div>
  );
}
