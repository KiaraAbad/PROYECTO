import api from './api.js';

const base = '/valoraciones';

function conFiltros(ruta, filtros) {
  const query = new URLSearchParams();
  for (const [campo, valor] of Object.entries(filtros)) {
    if (valor) query.set(campo, valor);
  }
  return query.size ? `${ruta}?${query}` : ruta;
}

export const rutasValoraciones = {
  propias: `${base}/mis-calificaciones`,
  recibidas: `${base}/resenas-recibidas`,
  resenas: (tutorId, puntaje) => conFiltros(
    `${base}/tutores/${encodeURIComponent(tutorId)}/resenas`, { puntaje },
  ),
  ranking: (curso, carrera) => conFiltros(`${base}/ranking`, { curso, carrera }),
};

export function mensajeValoraciones(error) {
  if (error.status === 401) return 'Inicia sesión nuevamente para consultar tus valoraciones.';
  return error instanceof TypeError ? 'No se pudo conectar con la API de valoraciones.' : error.message;
}

export default {
  crear: (datos, token) => api.post(base, datos, { token }),
  editar: (id, datos, token) => api.patch(`${base}/${id}`, datos, { token }),
  eliminar: (id, token) => api.delete(`${base}/${id}`, { token }),
};
