import { useEffect, useState } from 'react';
import { btnStyle } from './estilos';

// requerido: false = puede quedar vacio (ej. segundo telefono)
const GRUPOS = [
  {
    titulo: 'Institución',
    campos: [
      { clave: 'nombreInstitucion', etiqueta: 'Nombre de la institución', ayuda: 'Encabezado de la Ficha de Registro', requerido: true },
      { clave: 'razonSocial', etiqueta: 'Razón social', ayuda: 'Pie de la Ficha y de la boleta', requerido: true },
    ],
  },
  {
    titulo: 'Dirección y contacto',
    campos: [
      { clave: 'direccion', etiqueta: 'Dirección', ayuda: 'Pie de la Ficha y de la boleta', requerido: true, completa: true },
      { clave: 'telefono1', etiqueta: 'Teléfono 1', ayuda: 'Pie de la Ficha y de la boleta', requerido: true },
      { clave: 'telefono2', etiqueta: 'Teléfono 2 (opcional)', ayuda: 'Déjalo vacío si no aplica', requerido: false },
      { clave: 'sitioWeb', etiqueta: 'Sitio web (opcional)', ayuda: 'Ej. www.tuescuela.com', requerido: false },
    ],
  },
  {
    titulo: 'Dirección escolar',
    campos: [
      { clave: 'directoraNombre', etiqueta: 'Nombre de la directora', ayuda: 'Firma al final de la Ficha', requerido: true },
      { clave: 'directoraCargo', etiqueta: 'Cargo', ayuda: 'Se muestra junto al nombre', requerido: true },
    ],
  },
];
const CAMPOS = GRUPOS.flatMap((g) => g.campos);

// Datos de la institucion (nombre, razon social, contacto, directora). El
// estado vive en useConfigExamen; aqui solo hay un borrador local que se guarda con el boton.
export default function PanelDatosInstitucion({ config }) {
  const { datosInstitucion, guardarDatosInstitucion } = config;
  const [borrador, setBorrador] = useState(datosInstitucion);
  const [guardando, setGuardando] = useState(false);

  useEffect(() => {
    setBorrador(datosInstitucion);
  }, [datosInstitucion]);

  const sinCambios = CAMPOS.every((c) => (borrador[c.clave] || '') === (datosInstitucion[c.clave] || ''));
  const incompleto = CAMPOS.some((c) => c.requerido && !(borrador[c.clave] || '').trim());

  async function guardar() {
    setGuardando(true);
    await guardarDatosInstitucion(borrador);
    setGuardando(false);
  }

  return (
    <div style={{ background: '#fff', border: '1px solid #e5e7eb', borderRadius: 16, padding: 20, marginBottom: 28 }}>
      <h3 style={{ margin: 0, fontSize: 18 }}>🏫 Datos de la institución</h3>
      <p style={{ margin: '4px 0 18px 0', fontSize: 13, color: '#888' }}>
        Se usan en la Ficha de Registro y en el pie de la boleta. Los cambios aplican de inmediato.
      </p>
      {GRUPOS.map((g) => (
        <div key={g.titulo} style={{ marginBottom: 18 }}>
          <p style={{ margin: '0 0 8px 0', fontSize: 12, fontWeight: 'bold', color: '#555' }}>{g.titulo}</p>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 14 }}>
            {g.campos.map((c) => (
              <label key={c.clave} style={{ display: 'block', minWidth: 0, gridColumn: c.completa ? '1 / -1' : 'auto' }}>
                <span style={{ display: 'block', fontSize: 11, fontWeight: 'bold', color: '#9aa1ac', textTransform: 'uppercase', letterSpacing: 0.4 }}>{c.etiqueta}</span>
                <input
                  type="text" maxLength={c.clave === 'direccion' ? 200 : 120} value={borrador[c.clave] || ''}
                  onChange={(e) => setBorrador({ ...borrador, [c.clave]: e.target.value })}
                  style={{ width: '100%', boxSizing: 'border-box', padding: '10px 10px', marginTop: 4, border: '1px solid #d9dde3', borderRadius: 8, fontSize: 15 }}
                />
                <span style={{ display: 'block', fontSize: 11, color: '#999', marginTop: 3 }}>{c.ayuda}</span>
              </label>
            ))}
          </div>
        </div>
      ))}
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        <button
          onClick={guardar}
          disabled={sinCambios || incompleto || guardando}
          style={btnStyle('primario', { padding: '8px 16px', fontSize: 14, opacity: sinCambios || incompleto || guardando ? 0.5 : 1 })}
        >
          {guardando ? 'Guardando…' : 'Guardar'}
        </button>
        <button
          onClick={() => setBorrador(datosInstitucion)}
          disabled={sinCambios}
          style={btnStyle('secundario', { padding: '8px 16px', fontSize: 14 })}
        >
          Deshacer
        </button>
      </div>
    </div>
  );
}
