import { useCallback, useContext, useEffect, useState } from 'react';
import { SesionesContext } from '../context/SesionesContext';
import { crearCierreVacio } from '../utils/estadoCompartido';
import {
  listarSesiones,
  solicitarSesion,
  aceptarSolicitud,
  rechazarSolicitud,
  proponerHorario,
  aceptarPropuesta,
  rechazarPropuesta,
  cancelarSesion,
} from '../api/sesionesApi';

const SIN_PERMISO = {
  ok: false,
  error: { codigo: 'PERMISO', mensaje: 'Selecciona tu usuario activo.', campos: {} },
};

export function useSesiones(usuarioId) {
  // Este hook permite leer el estado y las funciones compartidas por el Provider.
  const contexto = useContext(SesionesContext);

  // Estado de la agenda (HU-4): viene de la API, no del JSON local.
  // `cargadoPara` recuerda de qué persona son las sesiones guardadas; mientras no coincida
  // con la persona activa, la pantalla muestra "cargando" en lugar de "no encontrada".
  const [agenda, setAgenda] = useState({ sesiones: [], cargadoPara: null, error: null });

  const activo = contexto?.usuario?.id;
  const esUsuarioActivo = usuarioId !== undefined && usuarioId === activo;

  const recargar = useCallback(async () => {
    if (!esUsuarioActivo) return { ok: false };
    const respuesta = await listarSesiones(usuarioId);
    setAgenda({
      sesiones: respuesta.ok ? respuesta.sesiones : [],
      cargadoPara: usuarioId,
      error: respuesta.ok ? null : respuesta.error,
    });
    return respuesta;
  }, [esUsuarioActivo, usuarioId]);

  useEffect(() => {
    if (!esUsuarioActivo) return undefined;
    let vigente = true;
    listarSesiones(usuarioId).then((respuesta) => {
      if (!vigente) return;
      setAgenda({
        sesiones: respuesta.ok ? respuesta.sesiones : [],
        cargadoPara: usuarioId,
        error: respuesta.ok ? null : respuesta.error,
      });
    });
    return () => { vigente = false; };
  }, [esUsuarioActivo, usuarioId]);

  if (!contexto) {
    throw new Error('useSesiones necesita SesionesProvider.');
  }

  // Sin argumento: API de HU-5 (sigue leyendo el Context local, sin cambios).
  if (usuarioId === undefined) return contexto;

  // El cierre y el material (HU-5) siguen guardados en el Context local; se unen por código.
  const locales = new Map(contexto.sesiones.map((sesion) => [sesion.codigo, sesion]));
  const todas = agenda.sesiones.map((sesion) => {
    const cierre = locales.get(sesion.codigo)?.cierre ?? crearCierreVacio(sesion.codigo);
    return {
      ...sesion,
      cierre,
      estado: cierre.finalizado ? cierre.estadoFinal : sesion.estado,
      calificacion: locales.get(sesion.codigo)?.calificacion ?? null,
    };
  });

  const propias = esUsuarioActivo
    ? todas.filter((sesion) => (contexto.rol === 'tutor' ? sesion.tutorId : sesion.estudianteId) === usuarioId)
    : [];

  // Ejecuta una operación en la API y deja la sesión actualizada en la lista local.
  async function operar(llamada) {
    if (!esUsuarioActivo) return SIN_PERMISO;
    const resultado = await llamada();
    if (resultado.ok) {
      setAgenda((anterior) => {
        const existe = anterior.sesiones.some((sesion) => sesion.codigo === resultado.sesion.codigo);
        return {
          ...anterior,
          sesiones: existe
            ? anterior.sesiones.map((sesion) => (sesion.codigo === resultado.sesion.codigo ? resultado.sesion : sesion))
            : [...anterior.sesiones, resultado.sesion],
        };
      });
    }
    return resultado;
  }

  return {
    todas: esUsuarioActivo ? todas : [],
    sesiones: propias,
    cargando: esUsuarioActivo && agenda.cargadoPara !== usuarioId,
    errorCarga: agenda.error,
    recargar,
    // Todas devuelven una promesa: { ok: true, sesion } o { ok: false, error: { codigo, mensaje, campos } }.
    solicitar: (datos) => operar(() => solicitarSesion(usuarioId, {
      tutorId: datos.tutorId,
      curso: datos.curso ? { codigo: datos.curso.codigo } : null,
      tema: datos.tema,
      modalidad: datos.modalidad,
      fecha: datos.fecha,
      horaInicio: datos.horaInicio,
      horaFin: datos.horaFin,
    })),
    aceptar: (codigo) => operar(() => aceptarSolicitud(usuarioId, codigo)),
    rechazar: (codigo, motivo) => operar(() => rechazarSolicitud(usuarioId, codigo, motivo)),
    proponer: (codigo, horario, mensaje) => operar(() => proponerHorario(usuarioId, codigo, horario, mensaje)),
    aceptarNuevoHorario: (codigo) => operar(() => aceptarPropuesta(usuarioId, codigo)),
    rechazarNuevoHorario: (codigo) => operar(() => rechazarPropuesta(usuarioId, codigo)),
    cancelar: (codigo) => operar(() => cancelarSesion(usuarioId, codigo)),
  };
}
