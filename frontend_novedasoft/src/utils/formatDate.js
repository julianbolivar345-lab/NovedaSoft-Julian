export function formatearFecha(fecha, opciones = {}) {
  const defaultOpts = { day: '2-digit', month: '2-digit', year: 'numeric' };
  return new Date(fecha).toLocaleDateString('es-CO', { ...defaultOpts, ...opciones });
}

export function formatearFechaHora(fecha) {
  return new Date(fecha).toLocaleString('es-CO', {
    day: '2-digit', month: '2-digit', year: 'numeric',
    hour: '2-digit', minute: '2-digit',
  });
}
