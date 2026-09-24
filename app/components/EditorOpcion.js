import dynamic from 'next/dynamic';
import BotonSubirImagen from './BotonSubirImagen';
import 'react-quill/dist/quill.snow.css';

const ReactQuill = dynamic(() => import('react-quill'), { ssr: false });

// Debe coincidir con la toolbar usada en admin/index.js para el enunciado
// de las preguntas (negritas, cursiva, subrayado, resaltado, exponentes,
// formula matematica via KaTeX).
const quillPreguntaModules = {
  toolbar: [
    ['bold', 'italic', 'underline'],
    [{ background: ['#fff2a8', false] }],
    [{ script: 'super' }, { script: 'sub' }],
    ['formula'],
    ['clean'],
  ],
};
const quillPreguntaFormats = ['bold', 'italic', 'underline', 'background', 'script', 'formula'];

  // Card de una opción de respuesta, con dos estados: colapsada (fila
  // compacta con el texto truncado a 1 línea) y expandida (toolbar +
  // textarea completo + imagen). Reemplaza el layout viejo donde el editor
  // de texto enriquecido y el campo de URL de imagen iban lado a lado —
  // eso generaba scroll horizontal en pantallas angostas y hacía cada
  // opción altísima (varias filas de toolbar repetidas).
export default function EditorOpcion({ clave, indice, opcion, esCorrecta, nombreGrupoRadio, onSeleccionar, onCambiarTexto, onCambiarImagen, onQuitar, opcionExpandidaClave, setOpcionExpandidaClave, subiendoImagen, subirImagen }) {
    const expandido = opcionExpandidaClave === clave;
    const alternarExpandido = () => setOpcionExpandidaClave(expandido ? null : clave);
    const textoPlano = (opcion.texto || '').replace(/<[^>]*>/g, '').replace(/&nbsp;/g, ' ').trim();
    const tieneImagen = !!(opcion.imagen_url && opcion.imagen_url.trim());

    if (!expandido) {
      return (
        <div
          onClick={alternarExpandido}
          style={{
            display: 'flex', alignItems: 'center', gap: 8, minHeight: 52, padding: '6px 8px',
            border: '1px solid #e0e0e0', borderRadius: 8, cursor: 'pointer', marginBottom: 6, background: '#fff',
          }}
        >
          <input
            type="radio"
            name={nombreGrupoRadio}
            checked={esCorrecta}
            onClick={(e) => e.stopPropagation()}
            onChange={onSeleccionar}
            style={{ width: 22, height: 22, flexShrink: 0, accentColor: '#4a90d9' }}
          />
          <span
            style={{
              flex: 1, minWidth: 0, fontSize: 14, color: textoPlano ? '#333' : '#aaa',
              overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
            }}
          >
            {textoPlano || `Opción ${indice + 1} (vacía — puede ser solo imagen)`}
          </span>
          <span
            title={tieneImagen ? 'Esta opción tiene imagen' : 'Sin imagen'}
            style={{
              width: 40, height: 40, flexShrink: 0, borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: 16, background: tieneImagen ? '#eaf3ff' : '#f5f5f5', color: tieneImagen ? '#4a90d9' : '#bbb',
            }}
          >
            📷
          </span>
          <button
            type="button"
            onClick={(e) => { e.stopPropagation(); onQuitar(); }}
            title="Quitar esta opción"
            style={{
              width: 40, height: 40, flexShrink: 0, border: 'none', borderRadius: 8, cursor: 'pointer',
              background: '#fdeceb', color: '#c0392b', fontSize: 16,
            }}
          >
            ✕
          </button>
        </div>
      );
    }

    return (
      <div
        style={{
          border: '1px solid #90c0ee', borderRadius: 8, padding: 10, marginBottom: 6,
          background: 'rgba(74,144,217,0.05)', boxShadow: '0 2px 8px rgba(74,144,217,0.12)',
        }}
      >
        <div onClick={alternarExpandido} style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', marginBottom: 8 }}>
          <input
            type="radio"
            name={nombreGrupoRadio}
            checked={esCorrecta}
            onClick={(e) => e.stopPropagation()}
            onChange={onSeleccionar}
            style={{ width: 22, height: 22, flexShrink: 0, accentColor: '#4a90d9' }}
          />
          <span style={{ flex: 1, fontSize: 13, fontWeight: 'bold', color: '#4a90d9' }}>
            Opción {indice + 1} {esCorrecta && '· correcta'}
          </span>
          <button
            type="button"
            onClick={(e) => { e.stopPropagation(); onQuitar(); }}
            title="Quitar esta opción"
            style={{ width: 32, height: 32, flexShrink: 0, border: 'none', borderRadius: 8, cursor: 'pointer', background: '#fdeceb', color: '#c0392b', fontSize: 14 }}
          >
            ✕
          </button>
        </div>

        <div style={{ background: '#fff', borderRadius: 6, marginBottom: 8 }}>
          <ReactQuill
            theme="snow"
            value={opcion.texto}
            onChange={onCambiarTexto}
            modules={quillPreguntaModules}
            formats={quillPreguntaFormats}
            placeholder={`Opción ${indice + 1} — puede quedar vacía si la opción es solo imagen`}
          />
        </div>

        <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
          <input
            value={opcion.imagen_url || ''}
            onChange={(e) => onCambiarImagen(e.target.value)}
            placeholder="URL de imagen para esta opción (opcional)"
            style={{ flex: 1, padding: 8, fontSize: 13, boxSizing: 'border-box' }}
          />
          <BotonSubirImagen onSubida={onCambiarImagen} subiendoImagen={subiendoImagen} subirImagen={subirImagen} />
          {tieneImagen && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={opcion.imagen_url} alt="" style={{ width: 60, height: 60, objectFit: 'cover', borderRadius: 6, border: '1px solid #eee', flexShrink: 0 }} />
          )}
        </div>
      </div>
    );
  }
