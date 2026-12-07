// Cliente HTTP de la agenda de sesiones (HU-4). Habla con /api/sesiones del backend.
// Cada función devuelve { ok: true, ... } o { ok: false, error: { codigo, mensaje, campos } },
// el mismo formato que ya usan las pantallas.

const URL_API = (import.meta.env.VITE_API_URL ?? 'http://localhost:3001').replace(/\/$/, '');
const CLAVE_TOKEN = 'tutorias_token_';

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

async function pedir(ruta, { metodo = 'GET', cuerpo, token } = {}) {
    let respuesta;
    try {
        respuesta = await fetch(`${URL_API}${ruta}`, {
            method: metodo,
            headers: {
                ...(cuerpo ? { 'Content-Type': 'application/json' } : {}),
                ...(token ? { Authorization: `Bearer ${token}` } : {}),
            },
            body: cuerpo ? JSON.stringify(cuerpo) : undefined,
        });
    } catch {
        return errorDeRed();
    }

    let datos = null;
    try {
        datos = await respuesta.json();
    } catch {
        datos = null;
    }

    if (respuesta.ok) return { ok: true, status: respuesta.status, datos };

    return {
        ok: false,
        status: respuesta.status,
        error: {
            codigo: datos?.detalles?.codigo ?? 'ERROR',
            mensaje: datos?.error ?? 'Ocurrió un error inesperado. Inténtalo de nuevo.',
            campos: datos?.detalles?.campos ?? {},
        },
    };
}

// El token se pide a /api/auth/demo y se guarda por usuario mientras dure la pestaña.
async function obtenerToken(usuarioId, { renovar = false } = {}) {
    const clave = `${CLAVE_TOKEN}${usuarioId}`;
    if (!renovar) {
        try {
            const guardado = window.sessionStorage.getItem(clave);
            if (guardado) return { ok: true, token: guardado };
        } catch { /* sin almacenamiento: se pide de nuevo */ }
    }

    const respuesta = await pedir('/api/auth/demo', { metodo: 'POST', cuerpo: { usuarioId } });
    if (!respuesta.ok) return respuesta;

    try {
        window.sessionStorage.setItem(clave, respuesta.datos.token);
    } catch { /* se usa solo en esta llamada */ }
    return { ok: true, token: respuesta.datos.token };
}

// Llamada autenticada: si el token venció (401), pide uno nuevo y reintenta una vez.
async function pedirAutenticado(usuarioId, ruta, opciones = {}) {
    if (!usuarioId) {
        return { ok: false, error: { codigo: 'NO_AUTENTICADO', mensaje: 'Inicia sesión para continuar.', campos: {} } };
    }

    let credencial = await obtenerToken(usuarioId);
    if (!credencial.ok) return credencial;

    let respuesta = await pedir(ruta, { ...opciones, token: credencial.token });
    if (!respuesta.ok && respuesta.status === 401) {
        credencial = await obtenerToken(usuarioId, { renovar: true });
        if (!credencial.ok) return credencial;
        respuesta = await pedir(ruta, { ...opciones, token: credencial.token });
    }
    return respuesta;
}

function comoSesion(respuesta) {
    return respuesta.ok ? { ok: true, sesion: respuesta.datos } : respuesta;
}

const codigoUrl = (codigo) => encodeURIComponent(codigo);

/** GET /api/sesiones — sesiones de la persona (como tutor y como estudiante). */
export async function listarSesiones(usuarioId, filtros = {}) {
    const parametros = new URLSearchParams(
        Object.entries(filtros).filter(([, valor]) => valor !== undefined && valor !== null && valor !== '')
    ).toString();
    const respuesta = await pedirAutenticado(usuarioId, `/api/sesiones${parametros ? `?${parametros}` : ''}`);
    return respuesta.ok ? { ok: true, sesiones: respuesta.datos } : respuesta;
}

/** GET /api/sesiones/ocupados — bloques ya programados de un tutor (público). */
export async function bloquesOcupados(tutorId, desde, hasta) {
    const parametros = new URLSearchParams({ tutorId, ...(desde && { desde }), ...(hasta && { hasta }) });
    const respuesta = await pedir(`/api/sesiones/ocupados?${parametros}`);
    return respuesta.ok ? { ok: true, bloques: respuesta.datos } : respuesta;
}

/** POST /api/sesiones — solicitar: { tutorId, curso: { codigo }, tema, modalidad, fecha, horaInicio, horaFin }. */
export async function solicitarSesion(usuarioId, datos) {
    return comoSesion(await pedirAutenticado(usuarioId, '/api/sesiones', { metodo: 'POST', cuerpo: datos }));
}

export async function aceptarSolicitud(usuarioId, codigo) {
    return comoSesion(await pedirAutenticado(usuarioId, `/api/sesiones/${codigoUrl(codigo)}/aceptar`, { metodo: 'POST' }));
}

export async function rechazarSolicitud(usuarioId, codigo, motivo) {
    return comoSesion(await pedirAutenticado(usuarioId, `/api/sesiones/${codigoUrl(codigo)}/rechazar`, {
        metodo: 'POST',
        cuerpo: { motivo },
    }));
}

/** horario: { fecha, horaInicio, horaFin } */
export async function proponerHorario(usuarioId, codigo, horario, mensaje) {
    return comoSesion(await pedirAutenticado(usuarioId, `/api/sesiones/${codigoUrl(codigo)}/proponer-horario`, {
        metodo: 'POST',
        cuerpo: {
            fecha: horario?.fecha,
            horaInicio: horario?.horaInicio,
            horaFin: horario?.horaFin,
            mensaje,
        },
    }));
}

export async function aceptarPropuesta(usuarioId, codigo) {
    return comoSesion(await pedirAutenticado(usuarioId, `/api/sesiones/${codigoUrl(codigo)}/propuesta/aceptar`, { metodo: 'POST' }));
}

export async function rechazarPropuesta(usuarioId, codigo) {
    return comoSesion(await pedirAutenticado(usuarioId, `/api/sesiones/${codigoUrl(codigo)}/propuesta/rechazar`, { metodo: 'POST' }));
}

export async function cancelarSesion(usuarioId, codigo) {
    return comoSesion(await pedirAutenticado(usuarioId, `/api/sesiones/${codigoUrl(codigo)}/cancelar`, { metodo: 'POST' }));
}
