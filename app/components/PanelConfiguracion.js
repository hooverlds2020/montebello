import ContenedorVista from './ContenedorVista';
import PanelConfigExamen from './PanelConfigExamen';
import PanelDatosInstitucion from './PanelDatosInstitucion';

// Pestana "Configuracion": ajustes del examen y datos de la institucion.
// El estado vive en useConfigExamen (lo recibe en `config`).
export default function PanelConfiguracion({ config }) {
  return (
    <ContenedorVista>
      <div style={{ marginBottom: 28 }}>
        <h1 style={{ margin: 0, fontSize: 28, fontWeight: 900, letterSpacing: '-0.5px' }}>Configuración</h1>
        <p style={{ margin: '4px 0 0 0', fontSize: 14, color: '#888' }}>Ajustes del examen y datos de la institución</p>
      </div>
      <PanelConfigExamen config={config} />
      <PanelDatosInstitucion config={config} />
    </ContenedorVista>
  );
}
