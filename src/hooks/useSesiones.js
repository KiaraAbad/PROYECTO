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
  const contexto = useContext(SesionesContext);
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

  if (usuarioId === undefined) return contexto;

  // Unifica las sesiones de la agenda con los cierres y materiales reales del backend.
  const cierresRemotos = new Map(
    (contexto.cierres?.sesionesUsuario ?? []).map((sesion) => [sesion.codigo, sesion])
  );
  const todas = agenda.sesiones.map((sesion) => {
    const remota = cierresRemotos.get(sesion.codigo);
    const cierre = remota?.cierre ?? crearCierreVacio(sesion.codigo);
    return {
      ...sesion,
      cierre,
      estado: cierre.finalizado && cierre.estadoFinal ? cierre.estadoFinal : sesion.estado,
    };
  });

  const propias = esUsuarioActivo
    ? todas.filter((sesion) => (contexto.rol === 'tutor' ? sesion.tutorId : sesion.estudianteId) === usuarioId)
    : [];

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
      contexto.cierres?.recargar();
    }
    return resultado;
  }

  return {
    todas: esUsuarioActivo ? todas : [],
    sesiones: propias,
    cargando: esUsuarioActivo && agenda.cargadoPara !== usuarioId,
    errorCarga: agenda.error,
    recargar,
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
