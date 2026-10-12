// Paleta consistente de botones, para no depender del estilo por defecto del navegador
export function btnStyle(variant = 'secundario', extra = {}) {
  const base = {
    border: 'none',
    borderRadius: 6,
    padding: '8px 14px',
    fontSize: 14,
    fontWeight: 500,
    cursor: 'pointer',
    transition: 'background 0.15s ease',
  };
  const variantes = {
    primario: { background: '#4a90d9', color: '#fff' },
    secundario: { background: '#eef1f5', color: '#333' },
    peligro: { background: '#fdeceb', color: '#c0392b' },
    exito: { background: '#e8f5e9', color: '#2e7d32' },
    activo: { background: '#4a90d9', color: '#fff' },
  };
  return { ...base, ...variantes[variant], ...extra };
}
