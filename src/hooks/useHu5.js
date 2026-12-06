import { useEffect, useState } from 'react';
import { apiHu5Activa, guardarTokenHu5, leerTokenHu5, pedirHu5 } from '../data/hu5-api';
import { useSesiones } from './useSesiones';

export function useHu5() {
  const contexto = useSesiones();
  return contexto.hu5 ? { ...contexto, ...contexto.hu5 } : contexto;
}

function mensajeError(error) {
  return error instanceof TypeError ? 'No se pudo conectar con la API de tutorías.' : error.message;
}

function useConsulta(ruta, token) {
  const [resultado, setResultado] = useState(null);
  const [intento, setIntento] = useState(0);
  const clave = JSON.stringify([ruta, token, intento]);
  const activa = Boolean(ruta && token);

  useEffect(() => {
    if (!activa) return;
    const solicitud = new AbortController();
    pedirHu5(ruta, token, { signal: solicitud.signal }).then(datos => {
      if (!solicitud.signal.aborted) setResultado({ clave, datos });
    }).catch(error => {
      if (!solicitud.signal.aborted) setResultado({ clave, error: mensajeError(error) });
    });
    return () => solicitud.abort();
  }, [activa, ruta, token, clave]);

  const actual = activa && resultado?.clave === clave ? resultado : null;
  return {
    datos: actual?.datos,
    error: actual?.error,
    cargando: activa && !actual,
    recargar: () => setIntento(anterior => anterior + 1),
    actualizar: cambiar => setResultado(anterior => (
      anterior?.clave === clave && anterior.datos
        ? { ...anterior, datos: cambiar(anterior.datos) }
        : anterior
    )),
  };
}

export function useHu5Remota(usuarioId, rol, tokenEquipo, notificar) {
  const [tokenDemo, setTokenDemo] = useState(null);
  const token = tokenEquipo || (tokenDemo?.id === usuarioId ? tokenDemo?.valor : leerTokenHu5(usuarioId));
  const acceso = apiHu5Activa && usuarioId && ['estudiante', 'tutor'].includes(rol);
  const consulta = useConsulta(acceso ? '/hu5?rol=' + rol : null, token);
  if (!acceso) return null;

  const sesionesUsuario = consulta.datos ?? [];

  async function modificar(codigo, ruta, method, body, exito) {
    try {
      const sesion = await pedirHu5('/' + encodeURIComponent(codigo) + '/hu5/' + ruta, token, { method, body });
      consulta.actualizar(sesiones => sesiones.map(anterior => anterior.codigo === codigo ? sesion : anterior));
      const mensaje = typeof exito === 'function' ? exito(sesion) : exito;
      notificar(mensaje);
      return { ok: true, errores: {}, mensaje };
    } catch (error) {
      const mensaje = mensajeError(error);
      notificar(mensaje, 'error');
      return { ok: false, errores: error.campos ?? {}, mensaje };
    }
  }

  return {
    sesionesUsuario,
    obtenerSesion: codigo => sesionesUsuario.find(sesion => sesion.codigo === codigo),
    obtenerUsuario: id => sesionesUsuario.find(sesion => sesion.tutorId === id)?.tutor
      ?? sesionesUsuario.find(sesion => sesion.estudianteId === id)?.estudiante,
    cargando: consulta.cargando,
    error: consulta.error || (!token ? 'Tu cuenta necesita un token de acceso válido para consultar las tutorías.' : ''),
    recargar: consulta.recargar,
    token,
    configurarTokenDemo: valor => {
      guardarTokenHu5(usuarioId, valor);
      setTokenDemo({ id: usuarioId, valor });
      consulta.recargar();
    },
    guardarBorrador: (codigo, datos) => modificar(codigo, 'borrador', 'PUT', datos, 'Borrador guardado. La sesión sigue programada.'),
    cerrarSesion: (codigo, datos) => modificar(codigo, 'cierre', 'POST', datos, sesion => (
      sesion.estado === 'realizada'
        ? 'Sesión cerrada como realizada. El historial y las horas se actualizaron.'
        : 'Sesión cerrada como no asistió. No se sumaron horas.'
    )),
    guardarMaterial: (codigo, { id, ...datos }) => id
      ? modificar(codigo, 'materiales/' + encodeURIComponent(id), 'PUT', datos, 'Enlace actualizado.')
      : modificar(codigo, 'materiales', 'POST', datos, 'Enlace agregado. El estudiante ya puede consultarlo.'),
    eliminarMaterial: (codigo, id) => modificar(codigo, 'materiales/' + encodeURIComponent(id), 'DELETE', undefined, 'Enlace eliminado.'),
  };
}

export function useResumenHu5({ token, curso, desde, hasta, activo }) {
  const filtros = new URLSearchParams();
  if (curso) filtros.set('curso', curso);
  if (desde) filtros.set('desde', desde);
  if (hasta) filtros.set('hasta', hasta);
  return useConsulta(activo ? '/hu5/resumen?' + filtros : null, token);
}
