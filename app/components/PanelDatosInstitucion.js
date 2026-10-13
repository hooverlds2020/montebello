import { useEffect, useState } from 'react';
import { btnStyle } from './estilos';

const CAMPOS = [
  { clave: 'nombreInstitucion', etiqueta: 'Nombre de la institución', ayuda: 'Encabezado de la Ficha de Registro' },
  { clave: 'razonSocial', etiqueta: 'Razón social', ayuda: 'Pie de la Ficha y de la boleta' },
  { clave: 'directoraNombre', etiqueta: 'Nombre de la directora', ayuda: 'Firma al final de la Ficha' },
  { clave: 'directoraCargo', etiqueta: 'Cargo', ayuda: 'Se muestra junto al nombre' },
];

// Datos de la institucion (nombre, razon social, directora). El estado vive en
// useConfigExamen; aqui solo hay un borrador local que se guarda con el boton.
export default function PanelDatosInstitucion({ config }) {
  const { datosInstitucion, guardarDatosInstitucion } = config;
  const [abierto, setAbierto] = useState(false);
  const [borrador, setBorrador] = useState(datosInstitucion);
  const [guardando, setGuardando] = useState(false);

  useEffect(() => {
    setBorrador(datosInstitucion);
  }, [datosInstitucion]);

  const sinCambios = CAMPOS.every((c) => (borrador[c.clave] || '') === (datosInstitucion[c.clave] || ''));
  const incompleto = CAMPOS.some((c) => !(borrador[c.clave] || '').trim());

  async function guardar() {
    setGuardando(true);
    await guardarDatosInstitucion(borrador);
    setGuardando(false);
  }

  return (
    <div style={{ marginBottom: 28 }}>
      <button
        onClick={() => setAbierto(!abierto)}
        style={btnStyle('secundario', { padding: '6px 12px', fontSize: 13 })}
      >
        🏫 Datos de la institución {abierto ? '▴' : '▾'}
      </button>
      {abierto && (
        <div style={{ background: '#fff', border: '1px solid #e5e7eb', borderRadius: 16, padding: 20, marginTop: 12 }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 14 }}>
            {CAMPOS.map((c) => (
              <label key={c.clave} style={{ display: 'block' }}>
                <span style={{ display: 'block', fontSize: 11, fontWeight: 'bold', color: '#9aa1ac', textTransform: 'uppercase', letterSpacing: 0.4 }}>{c.etiqueta}</span>
                <input
                  type="text" maxLength={120} value={borrador[c.clave] || ''}
                  onChange={(e) => setBorrador({ ...borrador, [c.clave]: e.target.value })}
                  style={{ width: '100%', boxSizing: 'border-box', padding: '8px 10px', marginTop: 4, border: '1px solid #d9dde3', borderRadius: 8, fontSize: 14 }}
                />
                <span style={{ display: 'block', fontSize: 11, color: '#999', marginTop: 3 }}>{c.ayuda}</span>
              </label>
            ))}
          </div>
          <div style={{ marginTop: 16, display: 'flex', gap: 8 }}>
            <button
              onClick={guardar}
              disabled={sinCambios || incompleto || guardando}
              style={btnStyle('primario', { padding: '6px 14px', fontSize: 13, opacity: sinCambios || incompleto || guardando ? 0.5 : 1 })}
            >
              {guardando ? 'Guardando…' : 'Guardar'}
            </button>
            <button
              onClick={() => setBorrador(datosInstitucion)}
              disabled={sinCambios}
              style={btnStyle('secundario', { padding: '6px 14px', fontSize: 13 })}
            >
              Deshacer
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
