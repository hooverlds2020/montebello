import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/router';
import { claveBorrador, leerBorrador, guardarBorrador, borrarBorrador } from '../lib/borrador';

// Metadata de las 5 areas (nombre + carreras sugeridas), tomada
// directamente del "Listado de profesiones por area" del PDF oficial.
// Es solo texto descriptivo para la pantalla de resultado -- no participa
// en el calculo, asi que vive en el codigo, no en la base de datos.
const AREAS_INFO = {
  I: {
    nombre: 'Arte y Creatividad',
    profesiones: 'Diseño gráfico, diseño y decoración de interiores, diseño de jardines, diseño de modas, diseño de joyas, artes plásticas (pintura, escultura, danza, teatro, artesanía, cerámica), dibujo publicitario, restauración y museología, modelaje, fotografía, gestión gráfica y publicitaria, locución y publicidad, actuación, camarografía, arte industrial, producción audiovisual y multimedia, comunicación y producción en radio y televisión, diseño del paisaje, cine y video, comunicación escénica para televisión, música.',
  },
  II: {
    nombre: 'Ciencias Sociales',
    profesiones: 'Psicología, trabajo social, idiomas, educación internacional, historia y geografía, periodismo, periodismo digital, derecho, ciencias políticas, sociología, antropología, arqueología, gestión social y desarrollo, consejería familiar, comunicación y publicidad, administración educativa, educación especial, psicopedagogía, estimulación temprana, traducción simultánea, lingüística, educación de párvulos, bibliotecología, museología, relaciones internacionales y diplomacia, hotelería y turismo, teología.',
  },
  III: {
    nombre: 'Económica, Administrativa y Financiera',
    profesiones: 'Administración de empresas, contabilidad, auditoría, ventas, márquetin estratégico, gestión y negocios internacionales, gestión empresarial, gestión financiera, ingeniería comercial, comercio exterior, banca y finanzas, gestión de recursos humanos, ciencias económicas y financieras, ciencias empresariales, comercio electrónico, emprendimiento, gestión de organismos públicos, gestión de centros educativos.',
  },
  IV: {
    nombre: 'Ciencia y Tecnología',
    profesiones: 'Ingeniería en sistemas computacionales, geología, ingeniería civil, arquitectura, electrónica, telemática, telecomunicaciones, ingeniería mecatrónica (robótica), imagen y sonido, minas, petróleo y metalurgia, ingeniería mecánica, ingeniería industrial, física, matemáticas aplicadas, ingeniería en estadística, ingeniería automotriz, biotecnología ambiental, ingeniería geográfica, carreras militares, astronomía.',
  },
  V: {
    nombre: 'Ciencias Ecológicas, Biológicas y de la Salud',
    profesiones: 'Biología, bioquímica, farmacia, biología marina, bioanálisis, biotecnología, ciencias ambientales, zootecnia, veterinaria, nutrición y estética, cosmetología, dietética y estética, medicina, obstetricia, urgencias médicas, odontología, enfermería, oceanografía, agronomía, horticultura y fruticultura, ingeniería de alimentos, gastronomía, cultura física, deportes y rehabilitación, gestión ambiental, ingeniería ambiental, optometría.',
  },
};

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

export default function Vocacional() {
  const router = useRouter();
  const [cargando, setCargando] = useState(true);
  const [estado, setEstado] = useState(null);
  const [actividades, setActividades] = useState(null);
  const [respuestas, setRespuestas] = useState(Array(80).fill(null)); // null | true | false
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState('');
  const [resultado, setResultado] = useState(null); // { puntajes } una vez terminado
  const [borradorRecuperado, setBorradorRecuperado] = useState(false);
  const claveRef = useRef(null); // clave del borrador de ESTE alumno

  useEffect(() => {
    fetch('/api/auth/me')
      .then((res) => {
        if (!res.ok) throw new Error();
        return res.json();
      })
      .then((yo) => {
        claveRef.current = claveBorrador('vocacional', yo.id);
        Promise.all([
          fetch('/api/vocacional/estado').then((r) => r.json()),
          fetch('/api/vocacional/preguntas').then((r) => r.json()),
        ]).then(([d, preguntas]) => {
          setEstado(d);
          if (Array.isArray(preguntas)) setActividades(preguntas);
          // Recupera lo que ya había marcado si se interrumpió a la mitad.
          const borrador = leerBorrador(claveRef.current);
          if (
            Array.isArray(borrador) && borrador.length === 80 &&
            borrador.every((r) => r === null || typeof r === 'boolean') &&
            borrador.some((r) => r !== null)
          ) {
            setRespuestas(borrador);
            setBorradorRecuperado(true);
          }
          setCargando(false);
        });
      })
      .catch(() => router.push('/login'));
  }, []);

  // Guarda el borrador cada vez que el alumno marca algo.
  useEffect(() => {
    if (cargando || resultado || !claveRef.current) return;
    if (respuestas.some((r) => r != null)) guardarBorrador(claveRef.current, respuestas);
  }, [respuestas, cargando, resultado]);

  async function enviar() {
    setError('');
    if (respuestas.some((r) => r == null)) {
      setError('Debes marcar las 80 actividades antes de continuar.');
      return;
    }
    setEnviando(true);
    const res = await fetch('/api/vocacional/guardar', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ respuestas }),
    });
    const data = await res.json();
    setEnviando(false);
    if (!res.ok) {
      if (res.status === 401) {
        setError('Tu sesión terminó, pero tus respuestas siguen aquí. Abre el inicio de sesión en otra pestaña, entra de nuevo y vuelve a presionar el botón para guardar.');
      } else {
        setError(data.error);
      }
      return;
    }
    borrarBorrador(claveRef.current);
    setResultado(data);
  }

  async function cerrarSesion() {
    borrarBorrador(claveRef.current);
    await fetch('/api/auth/logout', { method: 'POST' });
    router.push('/login');
  }

  const contenedor = { maxWidth: 820, margin: '0 auto', padding: '32px 20px' };

  if (cargando || !actividades) {
    return <div style={{ padding: 40, textAlign: 'center', color: '#888' }}>Cargando…</div>;
  }

  // --- Pantalla de resultado ---
  if (resultado) {
    const orden = ['I', 'II', 'III', 'IV', 'V']
      .map((clave) => ({ clave, puntaje: resultado.puntajes[clave], ...AREAS_INFO[clave] }))
      .sort((a, b) => b.puntaje - a.puntaje);
    const [primera, segunda] = orden;

    return (
      <div style={contenedor}>
        <div style={{ textAlign: 'center', marginBottom: 28 }}>
          <div style={{ fontSize: 32, marginBottom: 8 }}>🎯</div>
          <h2 style={{ fontSize: 20, margin: '0 0 6px 0' }}>Tus resultados</h2>
          <p style={{ fontSize: 13, color: '#888', margin: 0 }}>
            Estas son tus 2 áreas de mayor interés vocacional. Compártelas y platícalas con tus papás y orientadores.
          </p>
        </div>

        {[primera, segunda].map((area, i) => (
          <div
            key={area.clave}
            style={{
              background: i === 0 ? '#eaf2fb' : '#fafbfc',
              border: `1px solid ${i === 0 ? '#4a90d9' : '#eee'}`,
              borderRadius: 14, padding: 20, marginBottom: 16,
            }}
          >
            <p style={{ margin: '0 0 4px 0', fontSize: 11, fontWeight: 700, color: '#4a90d9', textTransform: 'uppercase', letterSpacing: 0.5 }}>
              {i === 0 ? '1ª opción' : '2ª opción'}
            </p>
            <h3 style={{ margin: '0 0 10px 0', fontSize: 18 }}>{area.nombre}</h3>
            <p style={{ margin: 0, fontSize: 13, color: '#555', lineHeight: 1.6 }}>{area.profesiones}</p>
          </div>
        ))}

        <div style={{ background: '#fdf3e3', border: '1px solid #f0d9a8', borderRadius: 12, padding: 16, marginBottom: 24, fontSize: 12, color: '#8a6416' }}>
          💡 Recuerda: no te preocupes si el resultado no coincide con lo que habías pensado — investiga la oferta
          educativa local afines a estas áreas u otras alternativas, y conversa sobre esto con tus padres, maestros
          y orientadores.
        </div>

        <div style={{ textAlign: 'center' }}>
          <button
            onClick={cerrarSesion}
            style={{ padding: '10px 24px', background: '#fff', color: '#2e7d32', border: '1px solid #2e7d32', borderRadius: 8, fontSize: 14, fontWeight: 600, cursor: 'pointer' }}
          >
            Cerrar sesión
          </button>
        </div>
      </div>
    );
  }

  if (estado && !estado.disponible) {
    const mensajes = {
      requisito_pendiente: 'Esta sección se habilitará más adelante.',
      espera_nueva_sesion: 'Esta sección se habilitará la próxima vez que inicies sesión.',
      ya_respondido: 'Ya completaste esta actividad. ¡Gracias!',
    };
    return (
      <div style={contenedor}>
        <div style={{ background: '#fdf3e3', border: '1px solid #f0d9a8', borderRadius: 12, padding: 28, textAlign: 'center' }}>
          <div style={{ fontSize: 28, marginBottom: 8 }}>🔒</div>
          <p style={{ margin: 0, color: '#8a6416', fontSize: 15 }}>
            {mensajes[estado.motivo] || 'Esta sección no está disponible por ahora.'}
          </p>
        </div>
      </div>
    );
  }

  const totalRespondidas = respuestas.filter((r) => r != null).length;
  const porcentaje = Math.round((totalRespondidas / 80) * 100);

  function responder(indice, valor) {
    const copia = [...respuestas];
    copia[indice] = valor;
    setRespuestas(copia);
  }

  return (
    <div style={contenedor}>
      <h2 style={{ fontSize: 18, marginBottom: 4 }}>Test vocacional</h2>
      {borradorRecuperado && (
        <p style={{ background: '#eaf4ff', border: '1px solid #bcd9f5', color: '#1d4f7c', fontSize: 13, padding: '8px 12px', borderRadius: 8, margin: '8px 0 12px 0' }}>
          Recuperamos las respuestas que ya habías marcado. Puedes continuar donde te quedaste.
        </p>
      )}
      <p style={{ fontSize: 13, color: '#888', marginBottom: 20 }}>
        Lee cada actividad y marca si te interesa o no. No hay respuestas correctas ni incorrectas — responde
        con sinceridad, esto es para ayudarte a conocer mejor tu orientación vocacional.
      </p>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
        <p style={{ margin: 0, fontSize: 15, fontWeight: 700, color: '#222' }}>
          {totalRespondidas} de 80 actividades marcadas
        </p>
        <CirculoProgreso porcentaje={porcentaje} />
      </div>

      <div
        className="vocacional-grid"
        style={{ display: 'grid', gridTemplateColumns: '40px 1fr', columnGap: 20, position: 'relative' }}
      >
        <div
          className="vocacional-linea"
          style={{
            gridColumn: 1, gridRow: `1 / ${actividades.length + 1}`,
            justifySelf: 'center', width: 2, background: '#e5e7eb', zIndex: 0,
          }}
        />

        {actividades.map((_, i) => {
          const respondida = respuestas[i] != null;
          return (
            <div
              key={`paso-${i}`}
              className="vocacional-paso"
              style={{ gridColumn: 1, gridRow: i + 1, display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1 }}
            >
              <span
                title={`Actividad ${i + 1}${respondida ? ' — marcada' : ''}`}
                style={{
                  width: 26, height: 26, borderRadius: '50%', fontSize: 11, fontWeight: 700,
                  background: respondida ? '#22c55e' : '#eee',
                  color: respondida ? '#fff' : '#888',
                  display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
                }}
              >
                {i + 1}
              </span>
            </div>
          );
        })}

        {actividades.map((texto, i) => (
          <div
            key={`actividad-${i}`}
            style={{ gridColumn: 2, gridRow: i + 1, paddingBottom: 16, marginBottom: 16, borderBottom: i < actividades.length - 1 ? '1px solid #f0f0f0' : 'none' }}
          >
            <p style={{ margin: '0 0 10px 0', fontSize: 14 }}>{texto}</p>
            <div style={{ display: 'flex', gap: 8 }}>
              <button
                onClick={() => responder(i, true)}
                style={{
                  flex: 1, padding: '9px 6px', borderRadius: 8, cursor: 'pointer', fontSize: 13, textAlign: 'center',
                  border: respuestas[i] === true ? '2px solid #22c55e' : '1px solid #ddd',
                  background: respuestas[i] === true ? '#eafaf1' : '#fff',
                  color: respuestas[i] === true ? '#1e7d34' : '#555',
                  fontWeight: respuestas[i] === true ? 600 : 400,
                }}
              >
                👍 Me interesa
              </button>
              <button
                onClick={() => responder(i, false)}
                style={{
                  flex: 1, padding: '9px 6px', borderRadius: 8, cursor: 'pointer', fontSize: 13, textAlign: 'center',
                  border: respuestas[i] === false ? '2px solid #c0392b' : '1px solid #ddd',
                  background: respuestas[i] === false ? '#fdeceb' : '#fff',
                  color: respuestas[i] === false ? '#a02418' : '#555',
                  fontWeight: respuestas[i] === false ? 600 : 400,
                }}
              >
                👎 No me interesa
              </button>
            </div>
          </div>
        ))}
      </div>

      {error && <p style={{ color: '#c0392b', fontSize: 13, marginTop: 4, marginBottom: 12 }}>{error}</p>}

      <div style={{ textAlign: 'center', marginTop: 20 }}>
        <button
          onClick={enviar}
          disabled={enviando}
          style={{
            padding: '12px 28px', color: '#fff', border: 'none', borderRadius: 8, fontSize: 16, fontWeight: 600,
            background: enviando ? '#a9c6e8' : '#4a90d9', cursor: enviando ? 'default' : 'pointer',
          }}
        >
          {enviando ? 'Guardando…' : 'Terminar'}
        </button>
      </div>

      <style jsx global>{`
        @media (max-width: 560px) {
          .vocacional-grid { grid-template-columns: 1fr !important; }
          .vocacional-paso, .vocacional-linea { display: none !important; }
        }
      `}</style>
    </div>
  );
}
