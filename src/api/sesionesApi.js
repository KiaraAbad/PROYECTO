import { request } from '../services/api';

// Cliente HTTP de la agenda de sesiones. Habla con /api/sesiones reutilizando el token real.
function errorDeRed() {
  return {
    ok: false,
    error: {
      codigo: 'RED',
      mensaje: 'No pudimos conectar con el servidor. Revisa tu conexión e inténtalo de nuevo.',
      campos: {},
    },
  };
}

function tokenGuardado() {
  return localStorage.getItem('token') || sessionStorage.getItem('token');
}

async function pedir(ruta, { metodo = 'GET', cuerpo, requiereAuth = false } = {}) {
  if (requiereAuth && !tokenGuardado()) {
    return {
      ok: false,
      status: 401,
      error: {
        codigo: 'NO_AUTENTICADO',
        mensaje: 'Inicia sesión para continuar.',
        campos: {},
      },
    };
  }

  try {
    const datos = await request(metodo, ruta, cuerpo);
    return { ok: true, datos };
  } catch (error) {
    if (!error.status) {
      return errorDeRed();
    }
    return {
      ok: false,
      status: error.status,
      error: {
        codigo: error.detalles?.codigo ?? 'ERROR',
        mensaje: error.message || 'Ocurrió un error inesperado. Inténtalo de nuevo.',
        campos: error.detalles?.campos ?? {},
      },
    };
  }
}

function comoSesion(respuesta) {
  return respuesta.ok ? { ok: true, sesion: respuesta.datos } : respuesta;
}

const codigoUrl = (codigo) => encodeURIComponent(codigo);

/** GET /api/sesiones — sesiones de la persona (como tutor y como estudiante). */
export async function listarSesiones(usuarioId, filtros = {}) {
  if (!usuarioId) {
    return { ok: false, error: { codigo: 'NO_AUTENTICADO', mensaje: 'Inicia sesión para continuar.', campos: {} } };
  }
  const parametros = new URLSearchParams(
    Object.entries(filtros).filter(([, valor]) => valor !== undefined && valor !== null && valor !== '')
  ).toString();
  const respuesta = await pedir(`/sesiones${parametros ? `?${parametros}` : ''}`, { requiereAuth: true });
  return respuesta.ok ? { ok: true, sesiones: respuesta.datos } : respuesta;
}

/** GET /api/sesiones/ocupados — bloques ya programados de un tutor (público). */
export async function bloquesOcupados(tutorId, desde, hasta) {
  const parametros = new URLSearchParams({ tutorId, ...(desde && { desde }), ...(hasta && { hasta }) });
  const respuesta = await pedir(`/sesiones/ocupados?${parametros}`);
  return respuesta.ok ? { ok: true, bloques: respuesta.datos } : respuesta;
}

/** POST /api/sesiones — solicitar: { tutorId, curso: { codigo }, tema, modalidad, fecha, horaInicio, horaFin }. */
export async function solicitarSesion(usuarioId, datos) {
  if (!usuarioId) {
    return { ok: false, error: { codigo: 'NO_AUTENTICADO', mensaje: 'Inicia sesión para continuar.', campos: {} } };
  }
  return comoSesion(await pedir('/sesiones', { metodo: 'POST', cuerpo: datos, requiereAuth: true }));
}

export async function aceptarSolicitud(usuarioId, codigo) {
  if (!usuarioId) {
    return { ok: false, error: { codigo: 'NO_AUTENTICADO', mensaje: 'Inicia sesión para continuar.', campos: {} } };
  }
  return comoSesion(await pedir(`/sesiones/${codigoUrl(codigo)}/aceptar`, { metodo: 'POST', requiereAuth: true }));
}

export async function rechazarSolicitud(usuarioId, codigo, motivo) {
  if (!usuarioId) {
    return { ok: false, error: { codigo: 'NO_AUTENTICADO', mensaje: 'Inicia sesión para continuar.', campos: {} } };
  }
  return comoSesion(await pedir(`/sesiones/${codigoUrl(codigo)}/rechazar`, {
    metodo: 'POST',
    cuerpo: { motivo },
    requiereAuth: true,
  }));
}

/** horario: { fecha, horaInicio, horaFin } */
export async function proponerHorario(usuarioId, codigo, horario, mensaje) {
  if (!usuarioId) {
    return { ok: false, error: { codigo: 'NO_AUTENTICADO', mensaje: 'Inicia sesión para continuar.', campos: {} } };
  }
  return comoSesion(await pedir(`/sesiones/${codigoUrl(codigo)}/proponer-horario`, {
    metodo: 'POST',
    cuerpo: {
      fecha: horario?.fecha,
      horaInicio: horario?.horaInicio,
      horaFin: horario?.horaFin,
      mensaje,
    },
    requiereAuth: true,
  }));
}

export async function aceptarPropuesta(usuarioId, codigo) {
  if (!usuarioId) {
    return { ok: false, error: { codigo: 'NO_AUTENTICADO', mensaje: 'Inicia sesión para continuar.', campos: {} } };
  }
  return comoSesion(await pedir(`/sesiones/${codigoUrl(codigo)}/propuesta/aceptar`, { metodo: 'POST', requiereAuth: true }));
}

export async function rechazarPropuesta(usuarioId, codigo) {
  if (!usuarioId) {
    return { ok: false, error: { codigo: 'NO_AUTENTICADO', mensaje: 'Inicia sesión para continuar.', campos: {} } };
  }
  return comoSesion(await pedir(`/sesiones/${codigoUrl(codigo)}/propuesta/rechazar`, { metodo: 'POST', requiereAuth: true }));
}

export async function cancelarSesion(usuarioId, codigo) {
  if (!usuarioId) {
    return { ok: false, error: { codigo: 'NO_AUTENTICADO', mensaje: 'Inicia sesión para continuar.', campos: {} } };
  }
  return comoSesion(await pedir(`/sesiones/${codigoUrl(codigo)}/cancelar`, { metodo: 'POST', requiereAuth: true }));
}
