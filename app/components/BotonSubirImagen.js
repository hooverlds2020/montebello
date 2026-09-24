import { useRef } from 'react';

  // onSubida recibe la URL final para meterla en el campo correspondiente.
export default function BotonSubirImagen({ onSubida, subiendoImagen, subirImagen }) {
    const inputRef = useRef(null);
    return (
      <>
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          style={{ display: 'none' }}
          onChange={(e) => {
            const archivo = e.target.files?.[0];
            if (archivo) subirImagen(archivo, onSubida);
            e.target.value = ''; // permite volver a elegir el mismo archivo después
          }}
        />
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={subiendoImagen}
          title="Subir imagen desde tu computadora"
          style={{ border: '1px solid #ddd', background: '#f7f8fa', cursor: subiendoImagen ? 'wait' : 'pointer', borderRadius: 6, padding: '0 10px', fontSize: 13, flexShrink: 0 }}
        >
          {subiendoImagen ? '⏳' : '📷'}
        </button>
      </>
    );
  }
