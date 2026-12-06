import api from './api';

function construirQuery(params = {}) {
  const query = new URLSearchParams();
  for (const [clave, valor] of Object.entries(params)) {
    if (valor !== undefined && valor !== null && String(valor).trim() !== '') {
      query.set(clave, String(valor).trim());
    }
  }
  const texto = query.toString();
  return texto ? `?${texto}` : '';
}

const tutoresService = {
  listarTutores(params = {}, options = {}) {
    return api.get(`/tutores${construirQuery(params)}`, options);
  },

  obtenerTutorPorId(id, options = {}) {
    return api.get(`/tutores/${encodeURIComponent(id)}`, options);
  },

  obtenerDisponibilidadTutor(id, params = {}, options = {}) {
    return api.get(
      `/tutores/${encodeURIComponent(id)}/disponibilidad${construirQuery(params)}`,
      options
    );
  },
};

export default tutoresService;
