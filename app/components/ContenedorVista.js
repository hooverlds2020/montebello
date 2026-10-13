// Contenedor de una vista del panel de administracion: fondo claro, contenido
// centrado con ancho maximo y margenes a los lados. Mismos valores que usa
// PanelAlumnos (1150 px, relleno de 24 px), para que las vistas queden iguales.
export default function ContenedorVista({ ancho = 1150, children }) {
  return (
    <div style={{ background: '#f8fafc', minHeight: '100%' }}>
      <div style={{ maxWidth: ancho, margin: '0 auto', padding: 24 }}>
        {children}
      </div>
    </div>
  );
}
