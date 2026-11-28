import { useState } from 'react';
import Link from 'next/link';

export default function Recuperar() {
  const [email, setEmail] = useState('');
  const [mensaje, setMensaje] = useState('');
  const [error, setError] = useState('');
  const [enviado, setEnviado] = useState(false);
  const [cargando, setCargando] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setCargando(true);
    try {
      const res = await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        // Error real (por ejemplo el correo no pudo enviarse): se muestra tal
        // cual y el alumno puede reintentar o pedir ayuda al instituto.
        setError(data.error || 'No se pudo procesar la solicitud. Intenta de nuevo.');
      } else {
        setMensaje(data.mensaje);
        setEnviado(true);
      }
    } catch (err) {
      setError('No se pudo conectar con el servidor. Revisa tu conexión a internet e intenta de nuevo.');
    }
    setCargando(false);
  }

  return (
    <div style={{ maxWidth: 380, margin: '60px auto', fontFamily: 'sans-serif', padding: 24 }}>
      <h1 style={{ fontSize: 22, textAlign: 'center' }}>Recuperar contraseña</h1>

      {!enviado ? (
        <form onSubmit={handleSubmit}>
          <p style={{ color: '#666', fontSize: 14 }}>
            Escribe tu correo y te enviaremos un enlace para crear una nueva contraseña.
          </p>
          <input
            type="email"
            placeholder="Correo electrónico"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            autoComplete="email"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            style={{ display: 'block', width: '100%', padding: 10, marginBottom: 10, boxSizing: 'border-box' }}
          />
          <button
            type="submit"
            disabled={cargando}
            style={{ width: '100%', padding: 10, background: '#4a90d9', color: '#fff', border: 'none', borderRadius: 6, cursor: 'pointer' }}
          >
            {cargando ? 'Enviando...' : 'Enviar enlace'}
          </button>
        </form>
      ) : (
        <div>
          <p style={{ color: '#2e7d32' }}>{mensaje}</p>
          <p style={{ color: '#666', fontSize: 13 }}>
            El correo puede tardar unos minutos. Si en 10 minutos no llega, revisa que el correo esté bien escrito o comunícate con el instituto para que te ayuden.
          </p>
        </div>
      )}
      {error && <p style={{ color: '#c0392b', marginTop: 10, fontSize: 14 }}>{error}</p>}

      <div style={{ marginTop: 16, textAlign: 'center', fontSize: 14 }}>
        <Link href="/login">Volver a iniciar sesión</Link>
      </div>
    </div>
  );
}
