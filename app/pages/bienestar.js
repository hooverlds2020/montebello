import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/router';
import { claveBorrador, leerBorrador, guardarBorrador, borrarBorrador } from '../lib/borrador';

const ESCALA = [
  { valor: 1, texto: 'Nada de acuerdo' },
  { valor: 2, texto: 'Algo de acuerdo' },
  { valor: 3, texto: 'Bastante de acuerdo' },
  { valor: 4, texto: 'Muy de acuerdo' },
  { valor: 5, texto: 'Totalmente de acuerdo' },
];

// Todas las preguntas en una sola "página" (sin paginar) — se dejó así a
// propósito tras probar el paginado por bloques.
const POR_PAGINA = 24;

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

export default function Bienestar() {
  const router = useRouter();
  const [cargando, setCargando] = useState(true);
  const [estado, setEstado] = useState(null);
  const [afirmaciones, setAfirmaciones] = useState(null);
  const [genero, setGenero] = useState('');
  const [respuestas, setRespuestas] = useState(Array(24).fill(null));
  const [pagina, setPagina] = useState(0);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState('');
  const [finalizado, setFinalizado] = useState(false);
  const claveRef = useRef(null); // clave del borrador de ESTE alumno

  useEffect(() => {
    fetch('/api/auth/me')
      .then((res) => {
        if (!res.ok) throw new Error();
        return res.json();
      })
      .then((yo) => {
        claveRef.current = claveBorrador('bienestar', yo.id);
        Promise.all([
          fetch('/api/bienestar/estado').then((r) => r.json()),
          fetch('/api/bienestar/preguntas').then((r) => r.json()),
        ]).then(([d, preguntas]) => {
          setEstado(d);
          if (d.generoGuardado) setGenero(d.generoGuardado);
          if (Array.isArray(preguntas)) setAfirmaciones(preguntas);
          // Recupera lo que ya había respondido si se interrumpió a la mitad.
          const borrador = leerBorrador(claveRef.current);
          if (
            borrador && Array.isArray(borrador.respuestas) && borrador.respuestas.length === 24 &&
            borrador.respuestas.every((r) => r === null || [1, 2, 3, 4, 5].includes(r)) &&
            borrador.respuestas.some((r) => r !== null)
          ) {
            setRespuestas(borrador.respuestas);
            if (!d.generoGuardado && typeof borrador.genero === 'string') setGenero(borrador.genero);
            if (Number.isInteger(borrador.pagina) && borrador.pagina >= 0 && Array.isArray(preguntas) && borrador.pagina < Math.ceil(preguntas.length / POR_PAGINA)) setPagina(borrador.pagina);
          }
          setCargando(false);
        });
      })
      .catch(() => router.push('/login'));
  }, []);

  // Guarda el borrador cada vez que el alumno responde algo.
  useEffect(() => {
    if (cargando || finalizado || !claveRef.current) return;
    if (respuestas.some((r) => r != null)) guardarBorrador(claveRef.current, { respuestas, genero, pagina });
  }, [respuestas, genero, pagina, cargando, finalizado]);

  async function enviar() {
    setError('');
    if (!genero) {
      setError('Falta indicar el género.');
      return;
    }
    if (respuestas.some((r) => r == null)) {
      setError('Debes responder las 24 afirmaciones antes de continuar.');
      return;
    }
    setEnviando(true);
    const res = await fetch('/api/bienestar/guardar', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ genero, respuestas }),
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
    setFinalizado(true);
  }

  async function cerrarSesion() {
    borrarBorrador(claveRef.current);
    await fetch('/api/auth/logout', { method: 'POST' });
    router.push('/login');
  }

  const contenedor = { maxWidth: 820, margin: '0 auto', padding: '32px 20px' };

  if (cargando || !afirmaciones) {
    return <div style={{ padding: 40, textAlign: 'center', color: '#888' }}>Cargando…</div>;
  }

  if (finalizado) {
    return (
      <div style={contenedor}>
        <div style={{ background: '#eafaf1', border: '1px solid #cfe8d8', borderRadius: 12, padding: 32, textAlign: 'center' }}>
          <div style={{ fontSize: 28, marginBottom: 8 }}>✅</div>
          <p style={{ margin: '0 0 20px 0', color: '#2e7d32', fontSize: 15 }}>
            Gracias por completar esta actividad.
          </p>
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
  const porcentaje = Math.round((totalRespondidas / 24) * 100);
  const totalPaginas = Math.ceil(afirmaciones.length / POR_PAGINA);
  const inicio = pagina * POR_PAGINA;
  const esUltimaPagina = pagina === totalPaginas - 1;

  function responder(indiceGlobal, valor) {
    const copia = [...respuestas];
    copia[indiceGlobal] = valor;
    setRespuestas(copia);
  }

  return (
    <div style={contenedor}>
      <h2 style={{ fontSize: 18, marginBottom: 4 }}>¿Qué es lo que siento?</h2>
      <p style={{ fontSize: 13, color: '#888', marginBottom: 20 }}>
        Lee cada frase y elige qué tan de acuerdo estás. No hay respuestas correctas ni incorrectas — responde con lo primero que sientas, sin pensarlo demasiado.
      </p>

      <div style={{ background: '#fafbfc', border: '1px solid #eee', borderRadius: 10, padding: 16, marginBottom: 24 }}>
        <p style={{ margin: '0 0 10px 0', fontSize: 14, fontWeight: 600 }}>Género</p>
        <div style={{ display: 'flex', gap: 10 }}>
          {[{ v: 'M', l: 'Hombre' }, { v: 'F', l: 'Mujer' }].map((g) => (
            <button
              key={g.v}
              onClick={() => setGenero(g.v)}
              style={{
                flex: 1, padding: '10px 0', borderRadius: 8, cursor: 'pointer', fontSize: 14,
                border: genero === g.v ? '2px solid #4a90d9' : '1px solid #ddd',
                background: genero === g.v ? '#eaf2fb' : '#fff',
                color: genero === g.v ? '#3a5b7a' : '#555', fontWeight: genero === g.v ? 600 : 400,
              }}
            >
              {g.l}
            </button>
          ))}
        </div>
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
        <p style={{ margin: 0, fontSize: 16, fontWeight: 700, color: '#222' }}>
          Pregunta {inicio + 1} a {Math.min(inicio + POR_PAGINA, afirmaciones.length)} de {afirmaciones.length}
        </p>
        <CirculoProgreso porcentaje={porcentaje} />
      </div>

      {/* Una sola cuadrícula (CSS Grid) compartida entre el stepper y las
          preguntas: cada número y su pregunta ocupan LA MISMA fila de la
          grid, así que sin importar cuánto mida cada pregunta (el texto
          puede envolver 1 o 2 líneas, los botones también), el número
          siempre queda exactamente a su altura — nunca se desfasan. */}
      <div
        className="bienestar-grid"
        style={{ display: 'grid', gridTemplateColumns: '40px 1fr', columnGap: 20, position: 'relative' }}
      >
        {/* Línea vertical continua detrás de todos los números, de la
            primera a la última fila. */}
        <div
          className="bienestar-linea"
          style={{
            gridColumn: 1, gridRow: `1 / ${afirmaciones.length + 1}`,
            justifySelf: 'center', width: 2, background: '#e5e7eb', zIndex: 0,
          }}
        />

        {afirmaciones.map((texto, i) => {
          const respondida = respuestas[i] != null;
          return (
            <div
              key={`paso-${i}`}
              className="bienestar-paso"
              style={{ gridColumn: 1, gridRow: i + 1, display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1 }}
            >
              <span
                title={`Pregunta ${i + 1}${respondida ? ' — respondida' : ''}`}
                style={{
                  width: 30, height: 30, borderRadius: '50%', fontSize: 12, fontWeight: 700,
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

        {afirmaciones.map((texto, i) => (
          <div
            key={`pregunta-${i}`}
            style={{ gridColumn: 2, gridRow: i + 1, paddingBottom: 20, marginBottom: 20, borderBottom: i < afirmaciones.length - 1 ? '1px solid #f0f0f0' : 'none' }}
          >
            <p style={{ margin: '0 0 12px 0', fontSize: 15, fontWeight: 500 }}>{texto}</p>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              {ESCALA.map((op) => (
                <button
                  key={op.valor}
                  onClick={() => responder(i, op.valor)}
                  title={op.texto}
                  style={{
                    flex: '1 0 90px', padding: '10px 6px', borderRadius: 8, cursor: 'pointer', fontSize: 12, textAlign: 'center',
                    border: respuestas[i] === op.valor ? '2px solid #4a90d9' : '1px solid #ddd',
                    background: respuestas[i] === op.valor ? '#eaf2fb' : '#fff',
                    color: respuestas[i] === op.valor ? '#3a5b7a' : '#555',
                    fontWeight: respuestas[i] === op.valor ? 600 : 400,
                  }}
                >
                  {op.texto}
                </button>
              ))}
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
          .bienestar-grid { grid-template-columns: 1fr !important; }
          .bienestar-paso, .bienestar-linea { display: none !important; }
        }
      `}</style>
    </div>
  );
}
