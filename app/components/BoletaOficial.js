// Boleta oficial de resultado — componente ÚNICO usado tanto en el panel
// admin (/admin/alumno/[id]/intento/[folioId]) como en la vista del alumno
// (/examen, resultado recién terminado e historial). Así es IMPOSIBLE que
// existan dos diseños de PDF distintos para el mismo examen: si se ajusta
// algo aquí, se ajusta en los dos lados a la vez.
//
// Props:
//   alumno: { nombre, email }
//   folio: number|string          (examenId)
//   fecha: string|Date            (finalizadoEn)
//   porCategoria: [{ categoria, correctas, incorrectas, sinContestar, porcentaje }]
//   total, correctas, porcentaje  (resultado general)
//   umbral: número de aprobación (default 60)
//   alerta: texto opcional, ej. "Salió de pantalla 2 veces"

import useInstitucion from '../lib/useInstitucion';

const PALETA_MATERIAS = ['#3b82f6', '#10b981', '#f59e0b', '#8b5cf6', '#ec4899', '#06b6d4'];
const PALETA_GRUPOS = ['#0f2a44', '#1976d2', '#0d9488', '#b45309', '#7c3aed', '#be185d'];

// Agrupa las subcategorías por su materia raíz (el texto antes del "›" que
// ya viene armado desde la BD, ej. "Español › Comprensión lectora"). Si una
// categoría no tiene padre, es su propio grupo. Todo proporcional: nunca se
// asume una cantidad fija de preguntas ni de materias — se suma lo que
// realmente venga en cada categoría.
function agruparPorMateriaRaiz(categorias) {
  const grupos = {};
  const orden = [];
  categorias.forEach((c) => {
    const partes = c.categoria.split('›').map((s) => s.trim());
    const nombreGrupo = partes.length > 1 ? partes[0] : partes[0];
    const detalle = partes.length > 1 ? partes[1] : partes[0];
    if (!grupos[nombreGrupo]) {
      grupos[nombreGrupo] = { grupo: nombreGrupo, total: 0, detalles: [] };
      orden.push(nombreGrupo);
    }
    const totalCategoria = (Number(c.correctas) || 0) + (Number(c.incorrectas) || 0) + (Number(c.sinContestar) || 0);
    grupos[nombreGrupo].total += totalCategoria;
    grupos[nombreGrupo].detalles.push(`${detalle} ${totalCategoria}`);
  });
  return orden.map((k) => grupos[k]);
}

function construirGradienteDona(porCategoria, total, paleta) {
  if (!total) return 'conic-gradient(#e5e7eb 0% 100%)';
  let acumulado = 0;
  const tramos = [];
  porCategoria.forEach((c, i) => {
    // Las materias en 0% no pintan segmento (se funden con el gris de
    // fondo) — pintar un segmento de ancho cero no cambia nada visualmente,
    // pero así queda explícito que solo lo que sí tiene aciertos colorea.
    const ancho = ((Number(c.correctas) || 0) / total) * 100;
    if (ancho > 0) {
      const desde = acumulado;
      acumulado += ancho;
      tramos.push(`${paleta[i % paleta.length]} ${desde}% ${acumulado}%`);
    }
  });
  tramos.push(`#e5e7eb ${acumulado}% 100%`);
  return `conic-gradient(${tramos.join(', ')})`;
}

export default function BoletaOficial({ alumno, folio, fecha, porCategoria, total, correctas, porcentaje, umbral = 60, alerta, compacto = false }) {
  const institucion = useInstitucion();
  // Cálculo a prueba de datos incompletos: si `total`/`correctas` llegan
  // undefined (ej. un examen con un registro raro o incompleto), en vez de
  // arrastrar el undefined hasta el JSX y terminar en "NaN" o casillas
  // vacías, se recalculan a partir del desglose por materia — que si tiene
  // datos reales, siempre suma correcto. Solo si TODO viene vacío se cae a 0.
  const categorias = Array.isArray(porCategoria) ? porCategoria : [];
  const totalCategorias = categorias.reduce(
    (acc, c) => acc + (Number(c.correctas) || 0) + (Number(c.incorrectas) || 0) + (Number(c.sinContestar) || 0),
    0
  );
  const correctasCategorias = categorias.reduce((acc, c) => acc + (Number(c.correctas) || 0), 0);

  const totalSeguro = Number.isFinite(Number(total)) && Number(total) > 0 ? Number(total) : totalCategorias;
  const correctasSeguras = Number.isFinite(Number(correctas)) ? Number(correctas) : correctasCategorias;
  const porcentajeSeguro = Number.isFinite(Number(porcentaje))
    ? Number(porcentaje)
    : (totalSeguro > 0 ? Math.round((correctasSeguras / totalSeguro) * 100) : 0);
  const porMejorar = Math.max(0, totalSeguro - correctasSeguras);

  const aprobado = porcentajeSeguro >= umbral;
  const colorPrincipal = aprobado ? '#22c55e' : '#ef4444';
  const urlVerificacion = typeof window !== 'undefined'
    ? `${window.location.origin}/verificar?folio=${folio}`
    : '';
  const urlQr = urlVerificacion
    ? `https://api.qrserver.com/v1/create-qr-code/?size=160x160&margin=0&data=${encodeURIComponent(urlVerificacion)}`
    : '';
  const fechaTexto = fecha
    ? new Date(fecha).toLocaleDateString('es-MX', { day: '2-digit', month: 'long', year: 'numeric' })
    : '';

  // Caso excepcional: un intento sin ninguna pregunta ligada (registro
  // dañado/incompleto, típicamente de antes de que el armado del examen se
  // volviera transaccional). En vez de mostrar "0%" — que se lee como
  // "reprobó" cuando en realidad no hay nada que calificar — se avisa
  // claramente que ese folio no tiene datos.
  const sinDatos = totalSeguro === 0;

  return (
    <div id={compacto ? undefined : 'boleta-print'} style={{ maxWidth: 780, margin: '0 auto', background: '#fff', padding: compacto ? 0 : 28 }}>
      {/* Encabezado: logo + instituto a la izquierda, alumno + folio a la derecha */}
      {!compacto && (
      <div className="boleta-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 16, borderBottom: '3px solid #0d3b66', paddingBottom: 16, marginBottom: 20 }}>
        <div className="boleta-header-izq" style={{ display: 'flex', alignItems: 'flex-start', gap: 12, flex: 1, minWidth: 0 }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/img/logo-montebello-icono.webp" alt="" className="boleta-logo" style={{ width: 48, height: 'auto', flexShrink: 0 }} />
          <div style={{ minWidth: 0 }}>
            <h1 className="boleta-titulo" style={{ margin: 0, fontSize: 16, fontWeight: 900, color: '#0d3b66', letterSpacing: 0.3 }}>INSTITUTO EDUCATIVO MONTEBELLO</h1>
            <p className="boleta-subtitulo" style={{ margin: '3px 0 0 0', fontSize: 10, fontWeight: 'bold', color: '#555', letterSpacing: 0.5 }}>DIAGNÓSTICO DE ADMISIÓN — RESULTADO OFICIAL</p>
          </div>
        </div>
        <div style={{ textAlign: 'right', flexShrink: 0 }}>
          <p className="boleta-alumno-linea" style={{ margin: 0, fontSize: 13, fontWeight: 'bold', color: '#222' }}>{alumno?.nombre}</p>
          {alumno?.email && <p style={{ margin: '2px 0 0 0', fontSize: 11, color: '#888' }}>{alumno.email}</p>}
          <p style={{ margin: '2px 0 0 0', fontSize: 11, color: '#888' }}>Folio #{folio} · {fechaTexto}</p>
        </div>
      </div>
      )}

      {alerta && (
        <div style={{ marginBottom: 16 }}>
          <span
            style={{
              fontSize: 11, fontWeight: 'bold', padding: '4px 10px', borderRadius: 999,
              background: '#fffbeb', color: '#b45309', border: '1px solid #fde68a',
            }}
          >
            ⚠️ {alerta}
          </span>
        </div>
      )}

      {sinDatos ? (
        <div style={{ textAlign: 'center', padding: '32px 16px', marginBottom: 8 }}>
          <div
            style={{
              width: 56, height: 56, borderRadius: '50%', background: '#fffbeb',
              display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 24,
              margin: '0 auto 14px',
            }}
          >
            ⚠️
          </div>
          <h2 style={{ margin: 0, fontSize: 16, fontWeight: 'bold', color: '#0d3b66' }}>Este folio no tiene datos para mostrar</h2>
          <p style={{ margin: '8px auto 0', fontSize: 12, color: '#888', maxWidth: 340, lineHeight: 1.5 }}>
            El folio #{folio} quedó registrado sin preguntas ligadas, así que no hay nada que calificar. No representa
            un resultado de 0% — simplemente no se guardó información para este intento. Contacta al instituto si
            necesitas revisar este caso.
          </p>
        </div>
      ) : (
      <>
      <h2 style={{ textAlign: 'center', fontSize: 15, fontWeight: 'bold', margin: '0 0 4px 0' }}>Resultado general</h2>
      <p style={{ textAlign: 'center', fontSize: 11, color: '#888', margin: '0 0 20px 0' }}>
        De <strong>{totalSeguro} preguntas</strong>, acertó <strong>{correctasSeguras}</strong> · Así se obtiene el {porcentajeSeguro}%
      </p>

      {/* Composición del examen: cuánto pesa cada materia dentro del total,
          calculado 100% en proporción a lo que traiga cada categoría — no
          hay ningún número fijo aquí, si mañana el examen tiene otra
          cantidad de preguntas u otra materia, esto se recalcula solo. */}
      {(() => {
        const grupos = agruparPorMateriaRaiz(categorias);
        return grupos.length > 0 && totalSeguro > 0 ? (
          <div style={{ maxWidth: 460, margin: '0 auto 24px' }}>
            <p style={{ fontSize: 11, fontWeight: 600, color: '#0f2a44', margin: '0 0 6px 0' }}>
              Composición de {totalSeguro} preguntas
            </p>
            <div style={{ display: 'flex', width: '100%', height: 10, borderRadius: 999, overflow: 'hidden', background: '#eee' }}>
              {grupos.map((g, i) => (
                <div
                  key={g.grupo}
                  title={`${g.grupo}: ${g.detalles.join(' / ')}`}
                  style={{ width: `${(g.total / totalSeguro) * 100}%`, background: PALETA_GRUPOS[i % PALETA_GRUPOS.length] }}
                />
              ))}
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px 14px', marginTop: 8 }}>
              {grupos.map((g, i) => (
                <span key={g.grupo} style={{ fontSize: 10, color: '#666', display: 'flex', alignItems: 'center', gap: 5 }}>
                  <span style={{ width: 8, height: 8, borderRadius: '50%', background: PALETA_GRUPOS[i % PALETA_GRUPOS.length], flexShrink: 0 }} />
                  {g.total} de {totalSeguro} · {g.grupo} {Math.round((g.total / totalSeguro) * 100)}%
                </span>
              ))}
            </div>
          </div>
        ) : null;
      })()}

      {/* Dona: solo pinta las materias con aciertos (>0%); el resto queda
          gris, sin segmento ni etiqueta, para no confundir con "algo que sí
          se contó" cuando en realidad fueron 0 aciertos. Junto a la dona va
          una leyenda en lenguaje llano (no técnico) para que un papá que
          nunca ha visto el sistema entienda la gráfica sin que nadie se la
          tenga que explicar por teléfono. */}
      <div className="boleta-dona-leyenda" style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 32, marginBottom: 24, flexWrap: 'wrap' }}>
        <div style={{ position: 'relative', width: 170, height: 170, flexShrink: 0 }}>
          <div
            style={{
              position: 'absolute', inset: 0, borderRadius: '50%',
              background: construirGradienteDona(categorias, totalSeguro, PALETA_MATERIAS),
            }}
          />
          <div
            style={{
              position: 'absolute', inset: 20, borderRadius: '50%', background: '#fff',
              display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
            }}
          >
            <span style={{ fontSize: 30, fontWeight: 900, lineHeight: 1 }}>{porcentajeSeguro}%</span>
            <span style={{ fontSize: 11, color: '#999', marginTop: 3 }}>{correctasSeguras} de {totalSeguro} aciertos</span>
            <span
              style={{
                marginTop: 5, fontSize: 9, fontWeight: 'bold', padding: '2px 6px', borderRadius: 999, whiteSpace: 'nowrap',
                background: aprobado ? '#f0faf3' : '#fef2f2', color: colorPrincipal,
                border: `1px solid ${aprobado ? '#c8ecd3' : '#fecaca'}`,
              }}
            >
              {aprobado ? 'Aprobado' : 'Requiere nivelación'}
            </span>
          </div>
        </div>

        <div style={{ fontSize: 11, maxWidth: 220 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
            <span style={{ width: 12, height: 12, borderRadius: '50%', background: (() => {
              // Mismos colores que los segmentos de la dona (paleta por posicion de la materia,
              // solo materias con aciertos), para que la leyenda corresponda con el anillo.
              const cs = categorias
                .map((c, i) => ((Number(c.correctas) || 0) > 0 ? PALETA_MATERIAS[i % PALETA_MATERIAS.length] : null))
                .filter(Boolean);
              const n = cs.length;
              return n > 1
                ? `conic-gradient(${cs.map((c, k) => `${c} ${(k * 100) / n}% ${((k + 1) * 100) / n}%`).join(', ')})`
                : (cs[0] || '#0d3b66');
            })(), flexShrink: 0 }} />
            Aciertos: {correctasSeguras}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={{ width: 12, height: 12, borderRadius: '50%', background: '#e5e7eb', border: '1px solid #ccc', flexShrink: 0 }} />
            Por mejorar: {porMejorar}
          </div>
          <div style={{ marginTop: 8, color: '#666' }}>
            Umbral para aprobar: {umbral}%
          </div>
        </div>
      </div>

      {/* Materias en lenguaje llano: sin símbolos ✓/✕/☐, solo "X de Y
          aciertos" y el % — así se entiende sin necesitar leyenda aparte. */}
      <div style={{ maxWidth: 460, margin: '0 auto 8px' }}>
        <p style={{ fontSize: 11, fontWeight: 'bold', color: '#555', textAlign: 'center', margin: '0 0 10px 0' }}>Desglose por materia</p>
        {categorias.map((c, i) => {
          const correctasM = Number(c.correctas) || 0;
          const incorrectasM = Number(c.incorrectas) || 0;
          const sinContestarM = Number(c.sinContestar) || 0;
          const totalMateria = correctasM + incorrectasM + sinContestarM;
          const porcentajeM = Number.isFinite(Number(c.porcentaje))
            ? Number(c.porcentaje)
            : (totalMateria > 0 ? Math.round((correctasM / totalMateria) * 100) : 0);
          const porMejorarM = Math.max(0, totalMateria - correctasM);
          return (
            <div
              key={c.categoria}
              style={{
                display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10,
                background: '#fafbfc', borderLeft: `4px solid ${porcentajeM > 0 ? PALETA_MATERIAS[i % PALETA_MATERIAS.length] : '#d1d5db'}`,
                borderRadius: 8, padding: '10px 12px', marginBottom: 8,
              }}
            >
              <div style={{ minWidth: 0, flex: 1 }}>
                <p style={{ margin: 0, fontSize: 12, fontWeight: 'bold' }}>{c.categoria.replace('›', '·')}</p>
                <p style={{ margin: '2px 0 0 0', fontSize: 11, color: '#777' }}>
                  {correctasM} de {totalMateria} aciertos · {porMejorarM} por mejorar · {porcentajeM}%
                </p>
                <div style={{ width: '100%', height: 6, background: '#eee', borderRadius: 999, marginTop: 6, overflow: 'hidden' }}>
                  <div style={{ width: `${porcentajeM}%`, height: '100%', background: '#0f2a44', borderRadius: 999 }} />
                </div>
              </div>
              <span style={{ fontSize: 15, fontWeight: 900, flexShrink: 0, minWidth: 34, textAlign: 'right' }}>{c.porcentaje}%</span>
            </div>
          );
        })}
      </div>

      <p style={{ textAlign: 'center', fontSize: 9, color: '#aaa', margin: '4px 0 24px 0' }}>
        El porcentaje total son los aciertos entre el total de preguntas. No cuenta salidas de pantalla.
      </p>
      </>
      )}

      {/* Pie: datos reales de contacto del instituto + QR de verificación */}
      {!compacto && (
      <div style={{ borderTop: '1px solid #ddd', paddingTop: 14, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', gap: 16 }}>
        <div style={{ fontSize: 9, lineHeight: 1.5, color: '#777', maxWidth: '62%' }}>
          <p style={{ margin: 0, fontWeight: 'bold', color: '#444' }}>{institucion.razonSocial}</p>
          <p style={{ margin: 0 }}>{institucion.direccion}</p>
          <p style={{ margin: 0 }}>{[institucion.telefono1, institucion.telefono2, institucion.sitioWeb].filter(Boolean).join(' · ')}</p>
          <p style={{ margin: '6px 0 0 0', fontSize: 8 }}>Folio #{folio} · Generado el {new Date().toLocaleString('es-MX')} · Documento verificable</p>
        </div>
        <div style={{ textAlign: 'center', flexShrink: 0 }}>
          <div className="boleta-qr-caja" style={{ width: 78, height: 78, border: '1px solid #ccc', padding: 4, background: '#fff' }}>
            {urlQr && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={urlQr} alt="Código QR de verificación" style={{ width: '100%', height: '100%' }} />
            )}
          </div>
          <p style={{ margin: '4px 0 0 0', fontSize: 8, color: '#999' }}>Folio #{folio}<br />Escanea para verificar</p>
        </div>
      </div>
      )}

      <style jsx global>{`
        @page { size: letter; margin: 12mm; }
        ${compacto ? '' : `
        @media print {
          /* Se oculta TODO el documento y solo se deja visible la boleta —
             sin importar qué otra cosa hubiera en la página (botones, nav,
             tarjetas de otros intentos), nunca se cuela contenido de más
             ni una segunda hoja en blanco. */
          body * { visibility: hidden !important; }
          #boleta-print, #boleta-print * { visibility: visible !important; }
          #boleta-print {
            position: absolute; left: 0; top: 0; width: 100%;
            margin: 0 !important; padding: 0 !important; box-shadow: none !important;
          }
        }
        `}
        @media print {
          * {
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
        }
        @media (max-width: 600px) {
          .boleta-header { gap: 10px !important; padding-bottom: 12px !important; flex-wrap: wrap; }
          .boleta-header-izq { gap: 8px !important; flex-basis: 100%; }
          .boleta-logo { width: 36px !important; }
          .boleta-titulo { font-size: 12px !important; }
          .boleta-subtitulo { font-size: 8px !important; }
          .boleta-qr-caja { width: 60px !important; height: 60px !important; }
          .boleta-dona-leyenda { gap: 16px !important; }
        }
      `}</style>
    </div>
  );
}
