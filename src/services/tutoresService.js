
import api from './api';

function construirQuery(params = {}) {
  const query = new URLSearchParams();

  for (const [clave, valor] of Object.entries(params)) {
    if (
      valor !== undefined &&
      valor !== null &&
      String(valor).trim() !== ''
    ) {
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

  activarTutor(datos, options = {}) {
    return api.post('/tutores/activar', datos, options);
  },

  obtenerMiPerfil(options = {}) {
    return api.get('/tutores/mi-perfil', options);
  },

  actualizarMiPerfil(cambios, options = {}) {
    return api.patch('/tutores/mi-perfil', cambios, options);
  },

  listarCursos(options = {}) {
    return api.get('/tutores/cursos', options);
  },

  crearCurso(datos, options = {}) {
    return api.post('/tutores/cursos', datos, options);
  },

  actualizarCurso(codigo, cambios, options = {}) {
    return api.patch(
      `/tutores/cursos/${encodeURIComponent(codigo)}`,
      cambios,
      options
    );
  },

  eliminarCurso(codigo, options = {}) {
    return api.delete(
      `/tutores/cursos/${encodeURIComponent(codigo)}`,
      options
    );
  },
  
  obtenerDisponibilidad(options = {}) {
    return api.get('/tutores/disponibilidad', options);
  },

  actualizarDisponibilidadRecurrente(bloques, options = {}) {
    return api.put(
      '/tutores/disponibilidad/recurrente',
      { bloques },
      options
    );
  },

  crearExcepcion(datos, options = {}) {
    return api.post('/tutores/disponibilidad/excepciones', datos, options);
  },

  eliminarExcepcion(id, options = {}) {
    return api.delete(
      `/tutores/disponibilidad/excepciones/${encodeURIComponent(id)}`,
      options
    );
  },
};

export default tutoresService;
