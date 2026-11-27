import BoletaOficial from './BoletaOficial';
import Link from 'next/link';
import { btnStyle } from './estilos';
import { useEffect, useState } from 'react';
import ResultadosExtraAlumno, { AREAS_VOCACIONAL, PROFESIONES_VOCACIONAL } from './ResultadosExtraAlumno';
import { INSTITUCION_POR_DEFECTO } from '../lib/useInstitucion';

// Pestanas Lectura/Vocacional: este componente guarda su propia pestana en localStorage
// (llave aparte) para que F5 la recuerde, sin tocar la logica de posicion del padre.
const LS_KEY_PESTANA_EXTRA = 'montebello_pestana_extra';
function leerPestanaExtraGuardada() {
  try {
    const g = JSON.parse(window.localStorage.getItem(LS_KEY_PESTANA_EXTRA) || 'null');
    if (g && g.id != null && (g.tab === 'lectura' || g.tab === 'vocacional')) return { id: g.id, tab: g.tab };
  } catch (e) {
    // localStorage inaccesible o dañado: empezamos en Desempeno, sin problema
  }
  return { id: null, tab: null };
}

// Seccion Alumnos del panel de administracion. El estado vive en useAlumnos
// (recibido en `alumnos`) y la configuracion del examen en `config`.
export default function PanelAlumnos({ alumnos, config, categorias }) {
  const {
    ALUMNOS_POR_PAGINA,
    actualizarCampoFicha,
    actualizarPuntajeArea,
    borrarAlumnoCompleto,
    borrarHistorialAlumno,
    busquedaAlumno,
    cargandoAlumnos,
    detalleAlumno,
    editandoPerfilAlumno,
    exportarCSV,
    fichaInput,
    filtroFechaAlumno,
    guardarFicha,
    guardarPerfilAlumno,
    liberarSesionAlumno,
    menuOpcionesAbierto,
    mostrandoFicha,
    paginaAlumnos,
    perfilInput,
    resultadosResumen,
    setAlumnoSeleccionadoId,
    setBusquedaAlumno,
    setDetalleAlumno,
    setEditandoPerfilAlumno,
    setFiltroFechaAlumno,
    setMenuOpcionesAbierto,
    setMostrandoFicha,
    setPaginaAlumnos,
    setPerfilInput,
    verDetalleAlumno,
  } = alumnos;
  const { umbralAprobacion } = config;
  const inst = config.datosInstitucion || INSTITUCION_POR_DEFECTO;
  // Pestanas extra (Lectura de velocidad / Vocacional): estado propio de este componente,
  // para no tocar mostrandoFicha, que el padre guarda y restaura al recargar.
  const [extra, setExtra] = useState(leerPestanaExtraGuardada);
  useEffect(() => {
    try {
      if (extra.tab) window.localStorage.setItem(LS_KEY_PESTANA_EXTRA, JSON.stringify(extra));
      else window.localStorage.removeItem(LS_KEY_PESTANA_EXTRA);
    } catch (e) {
      // si el navegador bloquea localStorage, simplemente no se recuerda la pestana
    }
  }, [extra]);
  const pestanaExtra = detalleAlumno && extra.id === detalleAlumno.alumno.id ? extra.tab : null;
  return (
    <div style={{ background: '#f8fafc', minHeight: '100%' }}>
    <div style={{ maxWidth: 1150, margin: '0 auto', padding: 24 }}>
      {!detalleAlumno ? (
        <div className="alumnos-header-premium" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 16, marginBottom: 28, flexWrap: 'wrap' }}>
          <div>
            <h1 style={{ margin: 0, fontSize: 28, fontWeight: 900, letterSpacing: '-0.5px' }}>Resultados del diagnóstico</h1>
            <p style={{ margin: '4px 0 0 0', fontSize: 14, color: '#888' }}>Vista general del desempeño de tus alumnos</p>
          </div>
          <button
            onClick={exportarCSV}
            disabled={!resultadosResumen || resultadosResumen.alumnos.length === 0}
            style={{
              height: 44, padding: '0 20px', background: '#4a90d9', color: '#fff', border: 'none', borderRadius: 12,
              fontSize: 14, fontWeight: 'bold', cursor: 'pointer', boxShadow: '0 1px 3px rgba(74,144,217,0.3)',
              display: 'flex', alignItems: 'center', gap: 8, opacity: (!resultadosResumen || resultadosResumen.alumnos.length === 0) ? 0.5 : 1,
            }}
          >
            ⬇️ Exportar a Excel (CSV)
          </button>
        </div>
      ) : (
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12, marginBottom: 24, flexWrap: 'wrap' }}>
          <h1 className={mostrandoFicha ? 'ocultar-al-imprimir' : ''} style={{ margin: 0, fontSize: 28, fontWeight: 900, letterSpacing: '-0.5px' }}>
            {detalleAlumno.alumno.nombre}
          </h1>
          <div className="ocultar-al-imprimir" style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
            <button onClick={() => { setAlumnoSeleccionadoId(null); setDetalleAlumno(null); setExtra({ id: null, tab: null }); }} style={btnStyle('secundario', { borderRadius: 12 })}>
              ← Volver a la lista
            </button>
            <button onClick={() => window.print()} style={btnStyle('primario', { borderRadius: 12, boxShadow: '0 1px 3px rgba(74,144,217,0.3)' })}>
              {mostrandoFicha
                ? '🖨️ Imprimir / Guardar PDF'
                : `🖨️ Imprimir historial completo (${detalleAlumno.historial.length} ${detalleAlumno.historial.length === 1 ? 'intento' : 'intentos'})`}
            </button>
            <div style={{ position: 'relative' }}>
              <button
                onClick={() => setMenuOpcionesAbierto((v) => !v)}
                title="Más opciones"
                style={btnStyle('secundario', { padding: '10px 12px', borderRadius: 12 })}
              >
                ⋯
              </button>
              {menuOpcionesAbierto && (
                <div style={{ position: 'absolute', right: 0, top: '110%', background: '#fff', border: '1px solid #e0e6ec', borderRadius: 8, boxShadow: '0 6px 20px rgba(0,0,0,0.12)', minWidth: 220, zIndex: 20, overflow: 'hidden' }}>
                  <button
                    onClick={() => { setMenuOpcionesAbierto(false); liberarSesionAlumno(detalleAlumno.alumno.id, detalleAlumno.alumno.nombre); }}
                    style={{ display: 'block', width: '100%', textAlign: 'left', padding: '10px 14px', border: 'none', background: 'none', cursor: 'pointer', color: '#333', fontSize: 13 }}
                  >
                    🔓 Liberar sesión atorada
                  </button>
                  <button
                    onClick={() => { setMenuOpcionesAbierto(false); borrarHistorialAlumno(detalleAlumno.alumno.id, detalleAlumno.alumno.nombre); }}
                    style={{ display: 'block', width: '100%', textAlign: 'left', padding: '10px 14px', border: 'none', borderTop: '1px solid #f0f0f0', background: 'none', cursor: 'pointer', color: '#c0392b', fontSize: 13 }}
                  >
                    🧹 Borrar historial
                  </button>
                  <button
                    onClick={() => { setMenuOpcionesAbierto(false); borrarAlumnoCompleto(detalleAlumno.alumno.id, detalleAlumno.alumno.nombre); }}
                    style={{ display: 'block', width: '100%', textAlign: 'left', padding: '10px 14px', border: 'none', borderTop: '1px solid #f0f0f0', background: 'none', cursor: 'pointer', color: '#c0392b', fontSize: 13 }}
                  >
                    🗑️ Borrar alumno
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}



      {cargandoAlumnos && <p style={{ color: '#888' }}>Cargando...</p>}

      {/* Vista de detalle de un alumno específico */}
      {detalleAlumno && (
        <div>
          {/* Membrete de impresión: solo visible al imprimir, y solo en
              la pestaña Desempeño (la Ficha ya trae su propio encabezado
              con logo, así que aquí sería repetido). */}
          {!mostrandoFicha && (
            <div className="solo-impresion" style={{ display: 'none', marginBottom: 20 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '2px solid #0d3b66', paddingBottom: 10 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src="/img/logo-montebello-icono.webp" alt="" style={{ width: 42, height: 'auto' }} />
                  <div>
                    <div style={{ fontWeight: 700, fontSize: 14, color: '#0d3b66' }}>{inst.nombreInstitucion}</div>
                    <div style={{ fontSize: 10, color: '#888', fontStyle: 'italic' }}>Transformando la educación hacia la sociedad del conocimiento</div>
                  </div>
                </div>
                <div style={{ textAlign: 'right', fontSize: 11, color: '#555' }}>
                  <div>{detalleAlumno.alumno.nombre}</div>
                  <div>{new Date().toLocaleDateString('es-MX', { day: '2-digit', month: 'long', year: 'numeric' })}</div>
                </div>
              </div>
            </div>
          )}

          {/* Tarjeta de contacto: en pantalla siempre visible (útil
              como referencia en ambas pestañas), pero al imprimir la
              Ficha se oculta porque los mismos datos (o su equivalente)
              ya están dentro de la ficha. */}
          <div
            className={mostrandoFicha ? 'ocultar-al-imprimir' : ''}
            style={{ background: '#fff', border: '1px solid #e5e7eb', borderRadius: 16, padding: 20, marginBottom: 20, boxShadow: '0 1px 3px rgba(0,0,0,0.04)' }}
          >
            {editandoPerfilAlumno ? (
              <div>
                <label style={{ fontSize: 12, color: '#666', display: 'block', marginBottom: 3 }}>Nombre</label>
                <input value={perfilInput.nombre} onChange={(e) => setPerfilInput({ ...perfilInput, nombre: e.target.value })} style={{ display: 'block', width: '100%', padding: 8, marginBottom: 8, border: '1px solid #ddd', borderRadius: 6, boxSizing: 'border-box' }} />
                <label style={{ fontSize: 12, color: '#666', display: 'block', marginBottom: 3 }}>Correo</label>
                <input value={perfilInput.email} onChange={(e) => setPerfilInput({ ...perfilInput, email: e.target.value })} style={{ display: 'block', width: '100%', padding: 8, marginBottom: 8, border: '1px solid #ddd', borderRadius: 6, boxSizing: 'border-box' }} />
                <label style={{ fontSize: 12, color: '#666', display: 'block', marginBottom: 3 }}>Teléfono</label>
                <input value={perfilInput.telefono} onChange={(e) => setPerfilInput({ ...perfilInput, telefono: e.target.value })} style={{ display: 'block', width: '100%', padding: 8, marginBottom: 8, border: '1px solid #ddd', borderRadius: 6, boxSizing: 'border-box' }} />
                <label style={{ fontSize: 12, color: '#666', display: 'block', marginBottom: 3 }}>Escuela de procedencia</label>
                <input value={perfilInput.preparatoria_procedencia} onChange={(e) => setPerfilInput({ ...perfilInput, preparatoria_procedencia: e.target.value })} style={{ display: 'block', width: '100%', padding: 8, marginBottom: 10, border: '1px solid #ddd', borderRadius: 6, boxSizing: 'border-box' }} />
                <button onClick={guardarPerfilAlumno} style={btnStyle('primario', { marginRight: 8 })}>Guardar</button>
                <button onClick={() => setEditandoPerfilAlumno(false)} style={btnStyle('secundario')}>Cancelar</button>
              </div>
            ) : (
              <div className="ficha-contacto-fila" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 }}>
                <div style={{ display: 'flex', gap: 14, minWidth: 0 }}>
                  <div style={{
                    width: 48, height: 48, borderRadius: '50%', background: '#4a90d9', color: '#fff',
                    display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 'bold', fontSize: 15, flexShrink: 0,
                  }}>
                    {detalleAlumno.alumno.nombre.trim().split(/\s+/).slice(0, 2).map((p) => p[0]).join('').toUpperCase()}
                  </div>
                  <div style={{ minWidth: 0 }}>
                    <p style={{ margin: 0, fontSize: 11, fontWeight: 'bold', color: '#9aa1ac', textTransform: 'uppercase', letterSpacing: 0.4 }}>Contacto</p>
                    <p style={{ margin: '4px 0 0 0', fontSize: 13, lineHeight: 1.6 }}>
                      <strong>Correo:</strong> {detalleAlumno.alumno.email}
                      {detalleAlumno.alumno.telefono && <> • <strong>Tel:</strong> {detalleAlumno.alumno.telefono}</>}
                      {detalleAlumno.alumno.preparatoria_procedencia && <> • <strong>Prep:</strong> {detalleAlumno.alumno.preparatoria_procedencia}</>}
                    </p>
                    <p style={{ margin: '4px 0 0 0', fontSize: 12, color: '#aaa' }}>
                      Registrado el {new Date(detalleAlumno.alumno.creado_en).toLocaleDateString('es-MX', { day: '2-digit', month: 'long', year: 'numeric' })}
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setEditandoPerfilAlumno(true)}
                  title="Editar perfil"
                  className="ocultar-al-imprimir"
                  style={{ border: '1px solid #e5e7eb', background: '#fafbfc', cursor: 'pointer', fontSize: 14, borderRadius: '50%', width: 36, height: 36, flexShrink: 0 }}
                >
                  ✏️
                </button>
              </div>
            )}
          </div>

          {/* Pestañas: Desempeño (resultados de examen) vs Ficha de Ingreso (entrevista) */}
          <div className="ocultar-al-imprimir" style={{ display: 'inline-flex', gap: 2, background: '#f0f2f5', padding: 4, borderRadius: 12, marginBottom: 24 }}>
            <button
              onClick={() => { setMostrandoFicha(false); setExtra({ id: null, tab: null }); }}
              style={{
                height: 36, padding: '0 20px', border: 'none', cursor: 'pointer', borderRadius: 9,
                fontSize: 14, fontWeight: !mostrandoFicha && !pestanaExtra ? 'bold' : 500,
                color: !mostrandoFicha && !pestanaExtra ? '#111' : '#666',
                background: !mostrandoFicha && !pestanaExtra ? '#fff' : 'transparent',
                boxShadow: !mostrandoFicha && !pestanaExtra ? '0 1px 3px rgba(0,0,0,0.15)' : 'none',
              }}
            >
              📊 Desempeño
            </button>
            <button
              onClick={() => { setMostrandoFicha(true); setExtra({ id: null, tab: null }); }}
              style={{
                height: 36, padding: '0 20px', border: 'none', cursor: 'pointer', borderRadius: 9,
                fontSize: 14, fontWeight: mostrandoFicha && !pestanaExtra ? 'bold' : 500,
                color: mostrandoFicha && !pestanaExtra ? '#111' : '#666',
                background: mostrandoFicha && !pestanaExtra ? '#fff' : 'transparent',
                boxShadow: mostrandoFicha && !pestanaExtra ? '0 1px 3px rgba(0,0,0,0.15)' : 'none',
              }}
            >
              📋 Ficha de Ingreso
            </button>
            {[['lectura', '⏱️ Lectura de velocidad'], ['vocacional', '🧭 Vocacional']].map(([clave, rotulo]) => (
              <button
                key={clave}
                onClick={() => { setMostrandoFicha(false); setExtra({ id: detalleAlumno.alumno.id, tab: clave }); }}
                style={{
                  height: 36, padding: '0 20px', border: 'none', cursor: 'pointer', borderRadius: 9,
                  fontSize: 14, fontWeight: pestanaExtra === clave ? 'bold' : 500,
                  color: pestanaExtra === clave ? '#111' : '#666',
                  background: pestanaExtra === clave ? '#fff' : 'transparent',
                  boxShadow: pestanaExtra === clave ? '0 1px 3px rgba(0,0,0,0.15)' : 'none',
                }}
              >
                {rotulo}
              </button>
            ))}
          </div>

          {pestanaExtra && (
            <ResultadosExtraAlumno tab={pestanaExtra} lectura={detalleAlumno.lectura} vocacional={detalleAlumno.vocacional} />
          )}

          {!mostrandoFicha && !pestanaExtra && (
            <>
              {detalleAlumno.historial.length === 0 && (
                <p style={{ color: '#888' }}>Este alumno aún no ha finalizado ningún examen.</p>
              )}
              {detalleAlumno.historial.map((h, idx) => {
                const urlVerifAdmin = typeof window !== 'undefined'
                  ? `${window.location.origin}/verificar?folio=${h.examenId}`
                  : '';
                const urlQrAdmin = urlVerifAdmin
                  ? `https://api.qrserver.com/v1/create-qr-code/?size=70x70&data=${encodeURIComponent(urlVerifAdmin)}`
                  : '';
                const aprobado = h.porcentaje >= umbralAprobacion;
                const colorPrincipal = aprobado ? '#22c55e' : '#ef4444';
                return (
                  <div
                    key={h.examenId}
                    className="tarjeta-intento-alumno"
                    style={{
                      border: '1px solid #e5e7eb', borderRadius: 16, padding: 24, marginBottom: 16,
                      background: idx === 0 ? '#fff' : 'rgba(255,255,255,0.7)', boxShadow: idx === 0 ? '0 1px 3px rgba(0,0,0,0.04)' : 'none',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10, marginBottom: 20, flexWrap: 'wrap' }}>
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                          <span style={{ fontWeight: 'bold', fontSize: 16 }}>
                            {new Date(h.finalizadoEn).toLocaleDateString('es-MX', { day: '2-digit', month: 'short', year: 'numeric' })}
                          </span>
                          {h.salidasPantalla > 0 && (
                            <span
                              title="Veces que el alumno cambió de pestaña, minimizó o cambió de app mientras el examen estaba en progreso"
                              style={{
                                fontSize: 11, fontWeight: 'bold', padding: '4px 10px', borderRadius: 999,
                                background: '#fffbeb', color: '#b45309', border: '1px solid #fde68a',
                              }}
                            >
                              ⚠️ Salió de pantalla {h.salidasPantalla} {h.salidasPantalla === 1 ? 'vez' : 'veces'}
                            </span>
                          )}
                        </div>
                        <p style={{ margin: '6px 0 0 0', fontSize: 12, color: '#999' }}>
                          {idx === 0 ? 'Intento más reciente' : `Intento anterior`} • Folio #{h.examenId} • {h.correctas} de {h.total} reactivos correctos
                        </p>
                      </div>
                      <span
                        style={{
                          fontSize: 12, fontWeight: 'bold', padding: '5px 12px', borderRadius: 999, flexShrink: 0,
                          background: aprobado ? '#f0faf3' : '#fef2f2', color: colorPrincipal,
                          border: `1px solid ${aprobado ? '#c8ecd3' : '#fecaca'}`,
                        }}
                      >
                        {h.porcentaje}% {aprobado ? '- Aprobado' : '- No aprobado'}
                      </span>
                    </div>

                    <BoletaOficial
                      compacto
                      alumno={detalleAlumno.alumno}
                      folio={h.examenId}
                      fecha={h.finalizadoEn}
                      porCategoria={h.porCategoria}
                      total={h.total}
                      correctas={h.correctas}
                      porcentaje={h.porcentaje}
                      umbral={umbralAprobacion}
                    />

                    <div className="solo-impresion" style={{ display: 'none', marginTop: 20 }}>
                      <div style={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'center', gap: 10 }}>
                        <div style={{ textAlign: 'right', fontSize: 10, color: '#888', maxWidth: 160 }}>
                          Folio #{h.examenId}<br />Escanea para verificar la autenticidad
                        </div>
                        {urlQrAdmin && (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={urlQrAdmin} alt="Código QR de verificación" style={{ width: 60, height: 60 }} />
                        )}
                      </div>
                    </div>

                    <div className="ocultar-al-imprimir" style={{ display: 'flex', gap: 8, marginTop: 20, paddingTop: 16, borderTop: '1px solid #eee' }}>
                      <Link
                        href={`/admin/alumno/${detalleAlumno.alumno.id}/intento/${h.examenId}`}
                        style={{
                          flex: 1, height: 40, background: '#1f2937', color: '#fff', borderRadius: 12,
                          fontSize: 13, fontWeight: 'bold', textDecoration: 'none',
                          display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
                        }}
                      >
                        👁️ Ver detalle de este intento
                      </Link>
                      <Link
                        href={`/admin/alumno/${detalleAlumno.alumno.id}/intento/${h.examenId}?imprimir=1`}
                        style={{
                          height: 40, padding: '0 16px', background: '#fff', border: '1px solid #ddd', borderRadius: 12,
                          fontSize: 13, color: '#333', textDecoration: 'none', whiteSpace: 'nowrap',
                          display: 'flex', alignItems: 'center', justifyContent: 'center',
                        }}
                      >
                        🖨️ PDF solo este
                      </Link>
                    </div>
                  </div>
                );
              })}
            </>
          )}

          {mostrandoFicha && !pestanaExtra && (
            <>
            <div className="ficha-registro" style={{ background: '#fff', border: '1px solid #dde3ea', borderRadius: 10, padding: 28, maxWidth: 820 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', borderBottom: '3px solid #0d3b66', paddingBottom: 14, marginBottom: 20 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src="/img/logo-montebello-icono.webp" alt="" style={{ width: 54, height: 'auto' }} />
                  <div>
                    <div style={{ fontWeight: 700, fontSize: 15, color: '#0d3b66' }}>INSTITUTO EDUCATIVO MONTEBELLO</div>
                    <div style={{ fontSize: 11, color: '#888', fontStyle: 'italic' }}>"Transformando la educación hacia la sociedad del conocimiento"</div>
                    <div style={{ fontSize: 13, fontWeight: 600, marginTop: 4 }}>FICHA DE REGISTRO</div>
                  </div>
                </div>
                <div style={{ textAlign: 'right', fontSize: 11, color: '#a8791b', fontWeight: 700, border: '1px solid #e8d9b0', borderRadius: 6, padding: '4px 10px' }}>
                  Modelo<br />CENEVAL
                </div>
              </div>

              {/* --- Datos que ya calcula el sistema (solo lectura) --- */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px 24px', marginBottom: 18, fontSize: 13 }}>
                <div><strong>Fecha de diagnóstico:</strong> {detalleAlumno.historial[0] ? new Date(detalleAlumno.historial[0].finalizadoEn).toLocaleDateString('es-MX', { day: '2-digit', month: 'long', year: 'numeric' }) : '—'}</div>
                <div><strong>Promedio general de examen:</strong> {detalleAlumno.historial[0] ? `${detalleAlumno.historial[0].porcentaje}%` : '—'}</div>
                <div style={{ gridColumn: '1 / -1' }}><strong>Nombre del alumno:</strong> {detalleAlumno.alumno.nombre}</div>
                <div><strong>Teléfono del alumno:</strong> {detalleAlumno.alumno.telefono || '—'}</div>
              </div>

              {/* --- Campos que se llenan en la entrevista --- */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12, marginBottom: 20 }}>
                <label style={{ fontSize: 12, color: '#555' }}>
                  Fecha de nacimiento
                  <input type="date" value={fichaInput.fechaNacimiento || ''} onChange={(e) => actualizarCampoFicha('fechaNacimiento', e.target.value)} style={{ display: 'block', width: '100%', padding: 7, marginTop: 3, border: '1px solid #ddd', borderRadius: 5 }} />
                </label>
                <label style={{ fontSize: 12, color: '#555', gridColumn: 'span 2' }}>
                  Secundaria/Bachillerato de procedencia
                  <input value={fichaInput.escuelaProcedencia ?? detalleAlumno.alumno.preparatoria_procedencia ?? ''} onChange={(e) => actualizarCampoFicha('escuelaProcedencia', e.target.value)} style={{ display: 'block', width: '100%', padding: 7, marginTop: 3, border: '1px solid #ddd', borderRadius: 5, boxSizing: 'border-box' }} />
                </label>
                <label style={{ fontSize: 12, color: '#555', gridColumn: 'span 3' }}>
                  Área o carrera que desea estudiar
                  <input value={fichaInput.areaCarrera || ''} onChange={(e) => actualizarCampoFicha('areaCarrera', e.target.value)} style={{ display: 'block', width: '100%', padding: 7, marginTop: 3, border: '1px solid #ddd', borderRadius: 5, boxSizing: 'border-box' }} />
                </label>
                <label style={{ fontSize: 12, color: '#555', gridColumn: 'span 3' }}>
                  Preparatoria(s)/universidad(es) a la(s) que aplica
                  <input value={fichaInput.preparatoriasAplica || ''} onChange={(e) => actualizarCampoFicha('preparatoriasAplica', e.target.value)} style={{ display: 'block', width: '100%', padding: 7, marginTop: 3, border: '1px solid #ddd', borderRadius: 5, boxSizing: 'border-box' }} />
                </label>
                <label style={{ fontSize: 12, color: '#555', gridColumn: 'span 2' }}>
                  Nombre del padre/tutor
                  <input value={fichaInput.nombrePadreTutor || ''} onChange={(e) => actualizarCampoFicha('nombrePadreTutor', e.target.value)} style={{ display: 'block', width: '100%', padding: 7, marginTop: 3, border: '1px solid #ddd', borderRadius: 5, boxSizing: 'border-box' }} />
                </label>
                <label style={{ fontSize: 12, color: '#555' }}>
                  Teléfono del padre/tutor
                  <input value={fichaInput.telefonoPadreTutor || ''} onChange={(e) => actualizarCampoFicha('telefonoPadreTutor', e.target.value)} style={{ display: 'block', width: '100%', padding: 7, marginTop: 3, border: '1px solid #ddd', borderRadius: 5, boxSizing: 'border-box' }} />
                </label>
              </div>

              {/* --- Tabla de resultados CENEVAL --- */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 10, flexWrap: 'wrap' }}>
                <p style={{ fontWeight: 700, fontSize: 13, margin: 0 }}>
                  Resultados de examen diagnóstico CENEVAL
                  <span style={{ fontWeight: 400, color: '#888', marginLeft: 8 }}>(el % lo calcula el sistema; "puntaje" es el que asigne la institución según su escala)</span>
                </p>
                <div style={{ display: 'flex', gap: 12, marginLeft: 'auto' }}>
                  {['EXANI I', 'EXANI II'].map((modelo) => (
                    <label key={modelo} style={{ fontSize: 12, display: 'flex', alignItems: 'center', gap: 4 }}>
                      <input type="radio" name="modeloExani" checked={fichaInput.modeloExani === modelo} onChange={() => actualizarCampoFicha('modeloExani', modelo)} /> {modelo}
                    </label>
                  ))}
                </div>
              </div>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13, marginBottom: 20 }}>
                <thead>
                  <tr style={{ background: '#f0f3f7' }}>
                    <th style={{ textAlign: 'left', padding: 8, border: '1px solid #e0e6ec' }}>Área</th>
                    <th style={{ padding: 8, border: '1px solid #e0e6ec' }}>Resultado en %</th>
                    <th style={{ padding: 8, border: '1px solid #e0e6ec' }}>Resultado en puntaje</th>
                  </tr>
                </thead>
                <tbody>
                  {/* --- Áreas mostradas en la boleta: se definen desde el panel
                      (categorías > "Mostrar en boleta"), no hardcodeadas aquí.
                      El admin decide cuáles aparecen y con qué etiqueta. */}
                  {categorias
                    .filter((c) => c.mostrar_en_boleta)
                    .sort((a, b) => (a.orden ?? a.id) - (b.orden ?? b.id))
                    .map((c) => {
                      const porCategoria = detalleAlumno.historial[0]?.porCategoria || [];
                      const match = porCategoria.find((pc) => {
                        const nombreReal = pc.categoria.includes(' › ')
                          ? pc.categoria.split(' › ').pop()
                          : pc.categoria;
                        return nombreReal === c.nombre;
                      });
                      const etiqueta = c.etiqueta_boleta || c.nombre;
                      // El puntaje default es el dato real (aciertos de total, ej.
                      // "13 de 30", como en el formato físico). Sigue siendo editable
                      // por si la institución quiere convertirlo a otra escala.
                      const guardado = fichaInput.puntajesPorArea?.[etiqueta];
                      const valorPuntaje = guardado !== undefined && guardado !== ''
                        ? guardado
                        : (match ? `${match.correctas} de ${match.total}` : '');
                      return (
                        <tr key={c.id}>
                          <td style={{ padding: 8, border: '1px solid #e0e6ec' }}>{etiqueta}</td>
                          <td style={{ padding: 8, border: '1px solid #e0e6ec', textAlign: 'center' }}>
                            {match ? `${match.porcentaje}%` : <span style={{ color: '#bbb' }}>—</span>}
                          </td>
                          <td style={{ padding: 4, border: '1px solid #e0e6ec', textAlign: 'center' }}>
                            <input
                              value={valorPuntaje}
                              onChange={(e) => actualizarPuntajeArea(etiqueta, e.target.value)}
                              style={{ width: '100%', padding: 5, border: '1px solid #ddd', borderRadius: 4, textAlign: 'center', boxSizing: 'border-box' }}
                            />
                          </td>
                        </tr>
                      );
                    })}
                  {categorias.filter((c) => c.mostrar_en_boleta).length === 0 && (
                    <tr><td colSpan={3} style={{ padding: 10, textAlign: 'center', color: '#aaa', border: '1px solid #e0e6ec' }}>
                      No hay materias marcadas para mostrarse en la boleta. Configúralo en la pestaña de Materias.
                    </td></tr>
                  )}
                  {!detalleAlumno.historial[0] && categorias.filter((c) => c.mostrar_en_boleta).length > 0 && (
                    <tr><td colSpan={3} style={{ padding: 10, textAlign: 'center', color: '#aaa', border: '1px solid #e0e6ec' }}>Sin examen finalizado aún</td></tr>
                  )}
                  <tr>
                    <td style={{ padding: 8, border: '1px solid #e0e6ec' }}>Total de Aciertos</td>
                    <td colSpan={2} style={{ padding: 8, border: '1px solid #e0e6ec', textAlign: 'center' }}>{detalleAlumno.historial[0]?.correctas ?? '—'} de {detalleAlumno.historial[0]?.total ?? '—'}</td>
                  </tr>
                  <tr>
                    <td style={{ padding: 8, border: '1px solid #e0e6ec' }}>Total de Errores</td>
                    <td colSpan={2} style={{ padding: 8, border: '1px solid #e0e6ec', textAlign: 'center' }}>
                      {detalleAlumno.historial[0] ? detalleAlumno.historial[0].total - detalleAlumno.historial[0].correctas : '—'}
                    </td>
                  </tr>
                  <tr style={{ background: '#fdf3e3' }}>
                    <td style={{ padding: 8, border: '1px solid #e0e6ec', fontWeight: 700, color: '#a8791b' }}>Puntaje total de examen completo</td>
                    <td colSpan={2} style={{ padding: 4, border: '1px solid #e0e6ec', textAlign: 'center' }}>
                      <input value={fichaInput.puntajeTotal || ''} onChange={(e) => actualizarCampoFicha('puntajeTotal', e.target.value)} style={{ width: '100%', padding: 5, border: '1px solid #ddd', borderRadius: 4, textAlign: 'center', boxSizing: 'border-box' }} />
                    </td>
                  </tr>
                </tbody>
              </table>

              {/* --- Comprensión lectora extra (cronometraje manual) --- */}
              <p style={{ fontWeight: 700, fontSize: 13, marginBottom: 6 }}>Resultados de examen de comprensión lectora</p>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13, marginBottom: 20 }}>
                <tbody>
                  <tr>
                    <td style={{ padding: 8, border: '1px solid #e0e6ec' }}>Total de palabras en el texto</td>
                    <td style={{ padding: 4, border: '1px solid #e0e6ec', width: 140 }}>
                      <input type="number" value={fichaInput.palabrasTexto || ''} onChange={(e) => actualizarCampoFicha('palabrasTexto', e.target.value)} style={{ width: '100%', padding: 5, border: '1px solid #ddd', borderRadius: 4, boxSizing: 'border-box' }} />
                    </td>
                  </tr>
                  <tr>
                    <td style={{ padding: 8, border: '1px solid #e0e6ec' }}>Tiempo de lectura (minutos)</td>
                    <td style={{ padding: 4, border: '1px solid #e0e6ec' }}>
                      <input type="number" value={fichaInput.tiempoLecturaMin || ''} onChange={(e) => actualizarCampoFicha('tiempoLecturaMin', e.target.value)} style={{ width: '100%', padding: 5, border: '1px solid #ddd', borderRadius: 4, boxSizing: 'border-box' }} />
                    </td>
                  </tr>
                  <tr>
                    <td style={{ padding: 8, border: '1px solid #e0e6ec' }}>Número de palabras por minuto (ppm)</td>
                    <td style={{ padding: 8, border: '1px solid #e0e6ec', textAlign: 'center' }}>
                      {fichaInput.palabrasTexto && fichaInput.tiempoLecturaMin
                        ? Math.round(fichaInput.palabrasTexto / fichaInput.tiempoLecturaMin)
                        : '—'}
                    </td>
                  </tr>
                  <tr>
                    <td style={{ padding: 8, border: '1px solid #e0e6ec' }}>Total de aciertos en examen de comprensión lectora</td>
                    <td style={{ padding: 4, border: '1px solid #e0e6ec', textAlign: 'center' }}>
                      {/* OJO: esto es la lectura de VELOCIDAD (módulo aparte, pendiente
                          de construir), NO la categoría "Comprensión lectora" del examen
                          CENEVAL — son dos evaluaciones distintas. Manual por ahora. */}
                      <input
                        value={fichaInput.aciertosLectura || ''}
                        onChange={(e) => actualizarCampoFicha('aciertosLectura', e.target.value)}
                        placeholder="ej. 7/10 · 70%"
                        style={{ width: '100%', padding: 5, border: '1px solid #ddd', borderRadius: 4, textAlign: 'center', boxSizing: 'border-box' }}
                      />
                    </td>
                  </tr>
                </tbody>
              </table>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 24 }}>
                <label style={{ fontSize: 12, color: '#555' }}>
                  Fecha de ingreso al curso
                  <input type="date" value={fichaInput.fechaIngreso || ''} onChange={(e) => actualizarCampoFicha('fechaIngreso', e.target.value)} style={{ display: 'block', width: '100%', padding: 7, marginTop: 3, border: '1px solid #ddd', borderRadius: 5 }} />
                </label>
                <div>
                  <div style={{ fontSize: 12, color: '#555', marginBottom: 4 }}>Turno</div>
                  <div style={{ display: 'flex', gap: 14 }}>
                    {['Matutino', 'Vespertino', 'Sábado'].map((t) => (
                      <label key={t} style={{ fontSize: 13, display: 'flex', alignItems: 'center', gap: 4 }}>
                        <input type="radio" name="turno" checked={fichaInput.turno === t} onChange={() => actualizarCampoFicha('turno', t)} /> {t}
                      </label>
                    ))}
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', fontSize: 12, color: '#666', fontStyle: 'italic', marginBottom: 20 }}>
                {inst.directoraNombre} — {inst.directoraCargo}
              </div>

              {/* Pie de contacto del instituto: igual al de la ficha oficial en papel, solo visible al imprimir */}
              <div
                className="solo-impresion"
                style={{
                  display: 'none', marginTop: 10, marginLeft: -14, marginRight: -14, marginBottom: -14,
                  background: '#0d3b66', color: '#f0d99a', padding: '10px 14px', fontSize: 10,
                }}
              >
                <div className="ficha-footer-contacto" style={{ display: 'flex', flexWrap: 'wrap', gap: 16, justifyContent: 'center' }}>
                  <span>📱 {inst.telefono1}</span>
                  {inst.telefono2 && <span>📞 {inst.telefono2}</span>}
                  <span>📍 {inst.direccion}</span>
                  <span>👍 {inst.razonSocial}</span>
                  {inst.sitioWeb && <span>🌐 {inst.sitioWeb}</span>}
                </div>
              </div>

              <div className="ocultar-al-imprimir">
                <button onClick={guardarFicha} style={btnStyle('primario')}>💾 Guardar ficha</button>
              </div>
            </div>

              {/* --- Hoja 2 de la ficha: resultado del test vocacional (solo al imprimir) --- */}
              {detalleAlumno.vocacional && (() => {
                const NOTA_RECUERDA = 'Recuerda: no te preocupes si el resultado no coincide con la carrera que tenías en mente. Este resultado es una guía orientativa de tus intereses; no es un diagnóstico ni una calificación.';
                const areasVoc = Object.keys(AREAS_VOCACIONAL)
                  .map((clave) => ({ clave, nombre: AREAS_VOCACIONAL[clave], puntaje: Number(detalleAlumno.vocacional.puntajes?.[clave]) || 0 }))
                  .sort((a, b) => b.puntaje - a.puntaje)
                  .slice(0, 2);
                return (
                  <div className="ficha-hoja-2 solo-impresion" style={{ display: 'none' }}>
                  <div className="ficha-registro ficha-pagina-2 solo-impresion" style={{ display: 'none', background: '#fff', border: '1px solid #dde3ea', borderRadius: 10, padding: 28, maxWidth: 820 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', borderBottom: '3px solid #0d3b66', paddingBottom: 14, marginBottom: 20 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src="/img/logo-montebello-icono.webp" alt="" style={{ width: 54, height: 'auto' }} />
                        <div>
                          <div style={{ fontWeight: 700, fontSize: 15, color: '#0d3b66' }}>INSTITUTO EDUCATIVO MONTEBELLO</div>
                          <div style={{ fontSize: 11, color: '#888', fontStyle: 'italic' }}>"Transformando la educación hacia la sociedad del conocimiento"</div>
                          <div style={{ fontSize: 13, fontWeight: 600, marginTop: 4 }}>FICHA DE REGISTRO</div>
                        </div>
                      </div>
                      <div style={{ textAlign: 'right', fontSize: 11, color: '#a8791b', fontWeight: 700, border: '1px solid #e8d9b0', borderRadius: 6, padding: '4px 10px' }}>
                        Modelo<br />CENEVAL
                      </div>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px 24px', marginBottom: 18, fontSize: 13 }}>
                      <div><strong>Fecha de diagnóstico:</strong> {detalleAlumno.historial[0] ? new Date(detalleAlumno.historial[0].finalizadoEn).toLocaleDateString('es-MX', { day: '2-digit', month: 'long', year: 'numeric' }) : '—'}</div>
                      <div><strong>Promedio general de examen:</strong> {detalleAlumno.historial[0] ? `${detalleAlumno.historial[0].porcentaje}%` : '—'}</div>
                      <div style={{ gridColumn: '1 / -1' }}><strong>Nombre del alumno:</strong> {detalleAlumno.alumno.nombre}</div>
                      <div><strong>Teléfono del alumno:</strong> {detalleAlumno.alumno.telefono || '—'}</div>
                    </div>

                    <div>
                      <p style={{ fontWeight: 700, fontSize: 14, margin: '0 0 4px 0', color: '#0d3b66' }}>Resultados del test vocacional</p>
                      <p style={{ fontSize: 11, color: '#888', margin: '0 0 10px 0' }}>
                        {detalleAlumno.vocacional.fecha ? `Contestado el ${new Date(detalleAlumno.vocacional.fecha).toLocaleDateString('es-MX', { day: '2-digit', month: 'long', year: 'numeric' })} · ` : ''}
                        Las dos áreas de mayor interés
                      </p>
                      {areasVoc.map((a, i) => (
                        <div key={a.clave} style={{ marginBottom: 12, padding: '12px 14px', borderRadius: 8, border: '1px solid #c9d6e6', background: i === 0 ? '#e8f1fb' : '#f8fafc' }}>
                          <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: 0.6, color: '#0d3b66', textTransform: 'uppercase' }}>{i + 1}ª opción</div>
                          <div style={{ fontSize: 14, fontWeight: 700, margin: '2px 0 6px 0' }}>{a.nombre}</div>
                          <div style={{ fontSize: 11.5, color: '#444', lineHeight: 1.5 }}>{PROFESIONES_VOCACIONAL[a.clave]}</div>
                        </div>
                      ))}
                      <div style={{ fontSize: 11, color: '#666', fontStyle: 'italic', marginTop: 8 }}>{NOTA_RECUERDA}</div>
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'flex-end', fontSize: 12, color: '#666', fontStyle: 'italic', margin: '20px 0' }}>
                      {inst.directoraNombre} — {inst.directoraCargo}
                    </div>

                    <div className="solo-impresion" style={{ marginTop: 10, marginLeft: -14, marginRight: -14, marginBottom: -14, background: '#0d3b66', color: '#f0d99a', padding: '10px 14px', fontSize: 10 }}>
                      <div className="ficha-footer-contacto" style={{ display: 'flex', flexWrap: 'wrap', gap: 16, justifyContent: 'center' }}>
                        <span>📱 {inst.telefono1}</span>
                        {inst.telefono2 && <span>📞 {inst.telefono2}</span>}
                        <span>📍 {inst.direccion}</span>
                        <span>👍 {inst.razonSocial}</span>
                        {inst.sitioWeb && <span>🌐 {inst.sitioWeb}</span>}
                      </div>
                    </div>
                  </div>
                  </div>
                );
              })()}
            </>
          )}
        </div>
      )}

      {/* Vista general: resumen + lista de alumnos */}
      {!detalleAlumno && resultadosResumen && (
        <>
          {resultadosResumen.alumnos.length === 0 ? (
            <p style={{ color: '#888' }}>Todavía ningún alumno ha finalizado su examen de diagnóstico.</p>
          ) : (
            <>
              <div className="alumnos-stats-grid" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 28 }}>
                <div style={{ background: '#fff', border: '1px solid #e5e7eb', borderRadius: 16, padding: 20, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
                  <div style={{ minWidth: 0 }}>
                    <p style={{ margin: 0, fontSize: 11, fontWeight: 'bold', color: '#9aa1ac', textTransform: 'uppercase', letterSpacing: 0.4 }}>Alumnos evaluados</p>
                    <p style={{ margin: '6px 0 0 0', fontSize: 32, fontWeight: 900 }}>{resultadosResumen.totalAlumnosEvaluados}</p>
                  </div>
                  <div style={{ width: 48, height: 48, flexShrink: 0, borderRadius: '50%', background: '#f0f2f4', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 20 }}>
                    👥
                  </div>
                </div>
                <div
                  style={{
                    borderRadius: 16, padding: 20, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12,
                    background: resultadosResumen.promedioGeneral >= umbralAprobacion ? '#f0faf3' : '#fef2f2',
                    border: `1px solid ${resultadosResumen.promedioGeneral >= umbralAprobacion ? '#c8ecd3' : '#fecaca'}`,
                  }}
                >
                  <div style={{ minWidth: 0 }}>
                    <p style={{ margin: 0, fontSize: 11, fontWeight: 'bold', textTransform: 'uppercase', letterSpacing: 0.4, color: resultadosResumen.promedioGeneral >= umbralAprobacion ? '#4caf7d' : '#f28b8b' }}>
                      Promedio general
                    </p>
                    <p style={{ margin: '6px 0 0 0', fontSize: 32, fontWeight: 900, color: resultadosResumen.promedioGeneral >= umbralAprobacion ? '#2e7d32' : '#c0392b' }}>
                      {resultadosResumen.promedioGeneral}%
                    </p>
                  </div>
                  <div
                    style={{
                      width: 48, height: 48, flexShrink: 0, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 20,
                      background: resultadosResumen.promedioGeneral >= umbralAprobacion ? '#dcf5e3' : '#fde2e2',
                    }}
                  >
                    {resultadosResumen.promedioGeneral >= umbralAprobacion ? '📈' : '📉'}
                  </div>
                </div>
              </div>

              <div style={{ background: '#fff', border: '1px solid #e5e7eb', borderRadius: 16, padding: 24, marginBottom: 28 }}>
                <h2 style={{ fontSize: 15, fontWeight: 'bold', margin: '0 0 20px 0' }}>Promedio por materia</h2>
                {resultadosResumen.promedioPorMateria.map((m) => (
                  <div key={m.categoria} style={{ marginBottom: 16 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, marginBottom: 6 }}>
                      <span style={{ fontWeight: 500 }}>{m.categoria}</span>
                      <span style={{ fontWeight: 'bold', color: m.porcentaje >= umbralAprobacion ? '#22c55e' : '#ef4444' }}>{m.porcentaje}%</span>
                    </div>
                    <div style={{ background: '#f1f2f4', borderRadius: 999, height: 10, overflow: 'hidden' }}>
                      <div style={{ width: `${m.porcentaje}%`, height: '100%', borderRadius: 999, background: m.porcentaje >= umbralAprobacion ? '#22c55e' : '#ef4444' }} />
                    </div>
                  </div>
                ))}
              </div>

              <div style={{ background: '#fff', border: '1px solid #e5e7eb', borderRadius: 16, padding: 24 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
                  <h2 style={{ fontSize: 15, fontWeight: 'bold', margin: 0 }}>Lista de alumnos</h2>
                  <span style={{ fontSize: 12, background: '#f0f2f4', padding: '4px 10px', borderRadius: 999, color: '#666' }}>
                    {resultadosResumen.alumnos.length} en total
                  </span>
                </div>

                <div className="alumnos-filtros-fila" style={{ display: 'flex', gap: 10, marginBottom: 20, flexWrap: 'wrap' }}>
                  <div style={{ position: 'relative', flex: 1, minWidth: 220 }}>
                    <span style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', color: '#aaa', fontSize: 14 }}>🔍</span>
                    <input
                      placeholder="Buscar por nombre o correo..."
                      value={busquedaAlumno}
                      onChange={(e) => { setBusquedaAlumno(e.target.value); setPaginaAlumnos(1); }}
                      style={{ width: '100%', height: 46, padding: '0 14px 0 38px', border: '2px solid #eee', borderRadius: 12, fontSize: 14, background: '#fafbfc', boxSizing: 'border-box' }}
                    />
                  </div>
                  <input
                    type="date"
                    value={filtroFechaAlumno}
                    onChange={(e) => { setFiltroFechaAlumno(e.target.value); setPaginaAlumnos(1); }}
                    style={{ height: 46, padding: '0 14px', border: '2px solid #eee', borderRadius: 12, fontSize: 14, boxSizing: 'border-box' }}
                    title="Filtrar por fecha del último intento"
                  />
                  {(busquedaAlumno || filtroFechaAlumno) && (
                    <button
                      onClick={() => { setBusquedaAlumno(''); setFiltroFechaAlumno(''); setPaginaAlumnos(1); }}
                      style={btnStyle('secundario')}
                    >
                      Limpiar filtros
                    </button>
                  )}
                </div>

                {(() => {
                  const filtrados = resultadosResumen.alumnos.filter((a) => {
                    const coincideTexto =
                      !busquedaAlumno ||
                      a.nombre.toLowerCase().includes(busquedaAlumno.toLowerCase()) ||
                      a.email.toLowerCase().includes(busquedaAlumno.toLowerCase());
                    const coincideFecha =
                      !filtroFechaAlumno ||
                      (a.finalizadoEn && new Date(a.finalizadoEn).toLocaleDateString('en-CA') === filtroFechaAlumno);
                    return coincideTexto && coincideFecha;
                  });

                  const totalPaginas = Math.max(1, Math.ceil(filtrados.length / ALUMNOS_POR_PAGINA));
                  const paginaSegura = Math.min(paginaAlumnos, totalPaginas);
                  const inicio = (paginaSegura - 1) * ALUMNOS_POR_PAGINA;
                  const paginaActualAlumnos = filtrados.slice(inicio, inicio + ALUMNOS_POR_PAGINA);

                  if (filtrados.length === 0) {
                    return <p style={{ color: '#888' }}>Ningún alumno coincide con la búsqueda.</p>;
                  }

                  return (
                    <>
                      <p style={{ fontSize: 12, color: '#aaa', marginBottom: 12 }}>
                        {filtrados.length} alumno(s) encontrado(s)
                      </p>
                      {paginaActualAlumnos.map((a) => (
                        <div
                          key={a.alumnoId}
                          onClick={() => verDetalleAlumno(a.alumnoId)}
                          className="fila-alumno-card"
                          style={{
                            display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                            padding: 16, border: '1px solid #eee', borderRadius: 12, marginBottom: 10, cursor: 'pointer',
                            background: '#fff', transition: 'box-shadow 0.15s ease, border-color 0.15s ease',
                          }}
                        >
                          <div style={{ minWidth: 0 }}>
                            <div style={{ fontWeight: 'bold', fontSize: 14 }}>{a.nombre}</div>
                            <div style={{ fontSize: 12, color: '#999', marginTop: 2 }}>{a.email} · {a.intentos} intento(s){a.finalizadoEn ? ` · último: ${new Date(a.finalizadoEn).toLocaleDateString('es-MX', { day: '2-digit', month: 'short', year: 'numeric' })}` : ''}</div>
                          </div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexShrink: 0 }}>
                            <span
                              style={{
                                fontWeight: 'bold', fontSize: 14, padding: '4px 12px', borderRadius: 999,
                                background: a.porcentaje >= umbralAprobacion ? '#f0faf3' : '#fef2f2',
                                color: a.porcentaje >= umbralAprobacion ? '#22c55e' : '#ef4444',
                                border: `1px solid ${a.porcentaje >= umbralAprobacion ? '#c8ecd3' : '#fecaca'}`,
                              }}
                            >
                              {a.porcentaje}%
                            </span>
                            <span style={{ color: '#ccc', fontSize: 16 }}>›</span>
                          </div>
                        </div>
                      ))}

                      {totalPaginas > 1 && (
                        <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 12, marginTop: 16 }}>
                          <button
                            onClick={() => setPaginaAlumnos(paginaSegura - 1)}
                            disabled={paginaSegura === 1}
                            style={btnStyle('secundario', { opacity: paginaSegura === 1 ? 0.5 : 1 })}
                          >
                            ← Anterior
                          </button>
                          <span style={{ fontSize: 13, color: '#666' }}>
                            Página {paginaSegura} de {totalPaginas}
                          </span>
                          <button
                            onClick={() => setPaginaAlumnos(paginaSegura + 1)}
                            disabled={paginaSegura === totalPaginas}
                            style={btnStyle('secundario', { opacity: paginaSegura === totalPaginas ? 0.5 : 1 })}
                          >
                            Siguiente →
                          </button>
                        </div>
                      )}
                    </>
                  );
                })()}
              </div>
            </>
          )}
        </>
      )}
    </div>
    </div>
  );
}
