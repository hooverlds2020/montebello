import { useState, useEffect } from 'react';

// Panel de Administradores: usuarios del panel de administracion y usuarios
// del modulo de Psicologia (dos sistemas de acceso independientes).
// Carga sus propios datos al montarse; solo recibe del padre lo que de
// verdad comparte con el resto del panel.
export default function PanelUsuarios({ mostrarToast, pedirConfirmacion, subVistaUsuarios, setSubVistaUsuarios }) {
  // Usuarios administradores del panel
  const [usuariosAdmin, setUsuariosAdmin] = useState(null);
  const [nuevoAdminNombre, setNuevoAdminNombre] = useState('');
  const [nuevoAdminEmail, setNuevoAdminEmail] = useState('');
  const [nuevoAdminPassword, setNuevoAdminPassword] = useState('');
  const [mensajeUsuarios, setMensajeUsuarios] = useState('');

  // Usuarios del módulo de Psicología (login separado, para capturar Hamilton)
  const [usuariosPsicologia, setUsuariosPsicologia] = useState(null);
  const [nuevoPsicNombre, setNuevoPsicNombre] = useState('');
  const [nuevoPsicEmail, setNuevoPsicEmail] = useState('');
  const [nuevoPsicPassword, setNuevoPsicPassword] = useState('');
  const [mensajePsicologia, setMensajePsicologia] = useState('');

  async function cargarUsuariosPsicologia() {
    const res = await fetch('/api/admin/usuarios-psicologia');
    setUsuariosPsicologia(await res.json());
  }

  async function crearUsuarioPsicologia(e) {
    e.preventDefault();
    setMensajePsicologia('');
    const res = await fetch('/api/admin/usuarios-psicologia', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ nombre: nuevoPsicNombre, email: nuevoPsicEmail, password: nuevoPsicPassword }),
    });
    const data = await res.json();
    if (!res.ok) {
      setMensajePsicologia(data.error);
      return;
    }
    setNuevoPsicNombre('');
    setNuevoPsicEmail('');
    setNuevoPsicPassword('');
    cargarUsuariosPsicologia();
    mostrarToast('Usuario de psicología agregado', 'exito');
  }

  function borrarUsuarioPsicologia(u) {
    pedirConfirmacion(`¿Quitar el acceso de "${u.nombre}" al módulo de psicología?`, async () => {
      await fetch(`/api/admin/usuarios-psicologia/${u.id}`, { method: 'DELETE' });
      cargarUsuariosPsicologia();
      mostrarToast('Acceso eliminado', 'exito');
    });
  }


  async function cargarUsuariosAdmin() {
    const res = await fetch('/api/admin/usuarios');
    setUsuariosAdmin(await res.json());
  }

  async function crearUsuarioAdmin(e) {
    e.preventDefault();
    setMensajeUsuarios('');
    const res = await fetch('/api/admin/usuarios', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ nombre: nuevoAdminNombre, email: nuevoAdminEmail, password: nuevoAdminPassword }),
    });
    const data = await res.json();
    if (!res.ok) {
      setMensajeUsuarios(data.error);
      return;
    }
    setNuevoAdminNombre('');
    setNuevoAdminEmail('');
    setNuevoAdminPassword('');
    cargarUsuariosAdmin();
    mostrarToast('Administrador agregado', 'exito');
  }

  function borrarUsuarioAdmin(u) {
    pedirConfirmacion(`¿Eliminar el acceso de "${u.nombre}"?`, async () => {
      const res = await fetch(`/api/admin/usuarios/${u.id}`, { method: 'DELETE' });
      const data = await res.json();
      if (!res.ok) {
        mostrarToast(data.error, 'error');
        return;
      }
      cargarUsuariosAdmin();
      mostrarToast('Administrador eliminado', 'exito');
    });
  }

  useEffect(() => {
    cargarUsuariosAdmin();
    cargarUsuariosPsicologia();
  }, []);

  return (
        <div style={{ background: '#f8fafc', minHeight: '100%' }}>
        <div style={{ maxWidth: 680, margin: '0 auto', padding: '32px 24px' }}>

          {/* Sub-pestañas: "Panel de administración" y "Psicología" son dos
              sistemas de acceso totalmente independientes (logins, tablas y
              sesiones distintos) — separados visualmente para no confundirlos. */}
          <div style={{ display: 'flex', gap: 16, borderBottom: '1px solid #eee', marginBottom: 24 }}>
            <button
              onClick={() => setSubVistaUsuarios('admin')}
              style={{
                padding: '10px 4px', marginBottom: -1, border: 'none', background: 'none', cursor: 'pointer', fontSize: 14,
                borderBottom: subVistaUsuarios === 'admin' ? '2px solid #4a90d9' : '2px solid transparent',
                color: subVistaUsuarios === 'admin' ? '#4a90d9' : '#888',
                fontWeight: subVistaUsuarios === 'admin' ? 600 : 400,
              }}
            >
              👤 Panel de administración
            </button>
            <button
              onClick={() => setSubVistaUsuarios('psicologia')}
              style={{
                padding: '10px 4px', marginBottom: -1, border: 'none', background: 'none', cursor: 'pointer', fontSize: 14,
                borderBottom: subVistaUsuarios === 'psicologia' ? '2px solid #4a90d9' : '2px solid transparent',
                color: subVistaUsuarios === 'psicologia' ? '#4a90d9' : '#888',
                fontWeight: subVistaUsuarios === 'psicologia' ? 600 : 400,
              }}
            >
              🧠 Psicología
            </button>
          </div>

          {subVistaUsuarios === 'admin' && (
          <>
          <h1 style={{ margin: 0, fontSize: 22, fontWeight: 'bold', color: '#0f2a44' }}>Usuarios del panel de administración</h1>
          <p style={{ color: '#888', fontSize: 13, margin: '4px 0 24px 0' }}>
            Controla quién puede entrar al panel de administración con su propio correo y contraseña.
          </p>

          <div style={{ background: '#fff', border: '1px solid #e5e7eb', borderRadius: 16, padding: 24, boxShadow: '0 1px 3px rgba(0,0,0,0.04)', marginBottom: 32 }}>
            <h3 style={{ fontSize: 14, fontWeight: 600, margin: '0 0 16px 0', display: 'flex', alignItems: 'center', gap: 8 }}>
              👤 Agregar administrador
            </h3>
            <form onSubmit={crearUsuarioAdmin}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginBottom: 20 }}>
                <input
                  placeholder="Nombre completo"
                  value={nuevoAdminNombre}
                  onChange={(e) => setNuevoAdminNombre(e.target.value)}
                  required
                  className="input-admin-premium"
                  style={{ height: 44, padding: '0 16px', borderRadius: 12, border: '1px solid #e5e7eb', background: '#fafbfc', fontSize: 14, boxSizing: 'border-box' }}
                />
                <input
                  type="email"
                  placeholder="Correo electrónico"
                  value={nuevoAdminEmail}
                  onChange={(e) => setNuevoAdminEmail(e.target.value)}
                  required
                  className="input-admin-premium"
                  style={{ height: 44, padding: '0 16px', borderRadius: 12, border: '1px solid #e5e7eb', background: '#fafbfc', fontSize: 14, boxSizing: 'border-box' }}
                />
                <input
                  type="password"
                  placeholder="Contraseña (mínimo 6 caracteres)"
                  value={nuevoAdminPassword}
                  onChange={(e) => setNuevoAdminPassword(e.target.value)}
                  required
                  minLength={6}
                  className="input-admin-premium"
                  style={{ height: 44, padding: '0 16px', borderRadius: 12, border: '1px solid #e5e7eb', background: '#fafbfc', fontSize: 14, boxSizing: 'border-box' }}
                />
              </div>
              <button
                type="submit"
                style={{
                  height: 44, padding: '0 24px', background: '#0f2a44', color: '#fff', border: 'none',
                  borderRadius: 12, fontSize: 14, fontWeight: 600, cursor: 'pointer',
                  display: 'inline-flex', alignItems: 'center', gap: 8,
                }}
                className="boton-agregar-admin"
              >
                <span>+</span> Agregar administrador
              </button>
            </form>
            {mensajeUsuarios && <p style={{ color: '#c0392b', fontSize: 13, marginTop: 12, marginBottom: 0 }}>{mensajeUsuarios}</p>}
          </div>

          <h3 style={{ fontSize: 14, fontWeight: 600, margin: '0 0 12px 0' }}>Administradores registrados</h3>
          {!usuariosAdmin && <p style={{ color: '#888', fontSize: 13 }}>Cargando...</p>}
          {usuariosAdmin && usuariosAdmin.length === 0 && (
            <p style={{ color: '#888', fontSize: 13 }}>
              Aún no hay administradores individuales — el acceso funciona con la clave maestra
              (variable <code>ADMIN_PASSWORD</code>). Agrega el primero arriba.
            </p>
          )}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {usuariosAdmin && usuariosAdmin.map((u) => (
              <div
                key={u.id}
                className="fila-admin-registrado"
                style={{
                  display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10,
                  background: '#fff', border: '1px solid #e5e7eb', borderRadius: 14, padding: '14px 16px',
                  boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0 }}>
                  <span
                    style={{
                      width: 36, height: 36, borderRadius: '50%', background: '#0f2a44', color: '#fff',
                      display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 13, fontWeight: 'bold', flexShrink: 0,
                    }}
                  >
                    {u.nombre?.[0]?.toUpperCase() || '?'}
                  </span>
                  <div style={{ minWidth: 0 }}>
                    <p style={{ margin: 0, fontSize: 13, fontWeight: 600 }}>{u.nombre}</p>
                    <p style={{ margin: '2px 0 0 0', fontSize: 12, color: '#888' }}>{u.email}</p>
                  </div>
                </div>
                <button
                  onClick={() => borrarUsuarioAdmin(u)}
                  style={{
                    fontSize: 12, color: '#c0392b', background: '#fdeceb', border: 'none', borderRadius: 999,
                    padding: '7px 14px', cursor: 'pointer', flexShrink: 0, display: 'flex', alignItems: 'center', gap: 5,
                  }}
                >
                  🗑️ Quitar acceso
                </button>
              </div>
            ))}
          </div>
          </>
          )}

          {subVistaUsuarios === 'psicologia' && (
          <>
          <h1 style={{ margin: 0, fontSize: 20, fontWeight: 'bold', color: '#0f2a44' }}>🧠 Usuarios de Psicología</h1>
          <p style={{ color: '#888', fontSize: 13, margin: '4px 0 24px 0' }}>
            Acceso separado, solo para el módulo de captura de la Escala de Hamilton
            (<code>/psicologia</code>). No sirve para entrar a este panel de administración.
          </p>

          <div style={{ background: '#fff', border: '1px solid #e5e7eb', borderRadius: 16, padding: 24, boxShadow: '0 1px 3px rgba(0,0,0,0.04)', marginBottom: 32 }}>
            <h3 style={{ fontSize: 14, fontWeight: 600, margin: '0 0 16px 0' }}>+ Agregar usuario de psicología</h3>
            <form onSubmit={crearUsuarioPsicologia}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginBottom: 20 }}>
                <input
                  placeholder="Nombre completo"
                  value={nuevoPsicNombre}
                  onChange={(e) => setNuevoPsicNombre(e.target.value)}
                  required
                  style={{ height: 44, padding: '0 16px', borderRadius: 12, border: '1px solid #e5e7eb', background: '#fafbfc', fontSize: 14, boxSizing: 'border-box' }}
                />
                <input
                  type="email"
                  placeholder="Correo electrónico"
                  value={nuevoPsicEmail}
                  onChange={(e) => setNuevoPsicEmail(e.target.value)}
                  required
                  style={{ height: 44, padding: '0 16px', borderRadius: 12, border: '1px solid #e5e7eb', background: '#fafbfc', fontSize: 14, boxSizing: 'border-box' }}
                />
                <input
                  type="password"
                  placeholder="Contraseña (mínimo 6 caracteres)"
                  value={nuevoPsicPassword}
                  onChange={(e) => setNuevoPsicPassword(e.target.value)}
                  required
                  minLength={6}
                  style={{ height: 44, padding: '0 16px', borderRadius: 12, border: '1px solid #e5e7eb', background: '#fafbfc', fontSize: 14, boxSizing: 'border-box' }}
                />
              </div>
              <button
                type="submit"
                style={{ height: 44, padding: '0 24px', background: '#0f2a44', color: '#fff', border: 'none', borderRadius: 12, fontSize: 14, fontWeight: 600, cursor: 'pointer' }}
              >
                + Agregar usuario
              </button>
            </form>
            {mensajePsicologia && <p style={{ color: '#c0392b', fontSize: 13, marginTop: 12, marginBottom: 0 }}>{mensajePsicologia}</p>}
          </div>

          <h3 style={{ fontSize: 14, fontWeight: 600, margin: '0 0 12px 0' }}>Usuarios registrados</h3>
          {!usuariosPsicologia && <p style={{ color: '#888', fontSize: 13 }}>Cargando…</p>}
          {usuariosPsicologia && usuariosPsicologia.length === 0 && (
            <p style={{ color: '#888', fontSize: 13 }}>Aún no hay nadie con acceso al módulo de psicología.</p>
          )}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {usuariosPsicologia && usuariosPsicologia.map((u) => (
              <div key={u.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, background: '#fff', border: '1px solid #e5e7eb', borderRadius: 14, padding: '14px 16px' }}>
                <div style={{ minWidth: 0 }}>
                  <p style={{ margin: 0, fontSize: 13, fontWeight: 600 }}>{u.nombre}</p>
                  <p style={{ margin: '2px 0 0 0', fontSize: 12, color: '#888' }}>{u.email}</p>
                </div>
                <button
                  onClick={() => borrarUsuarioPsicologia(u)}
                  style={{ fontSize: 12, color: '#c0392b', background: '#fdeceb', border: 'none', borderRadius: 999, padding: '7px 14px', cursor: 'pointer', flexShrink: 0 }}
                >
                  🗑️ Quitar acceso
                </button>
              </div>
            ))}
          </div>
          </>
          )}
        </div>
        </div>
  );
}
