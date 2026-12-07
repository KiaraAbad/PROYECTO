import { useEffect, useState } from 'react';
import api from '../services/api.js';
import { mensajeValoraciones, rutasValoraciones } from '../services/valoracionesService.js';

export function useConsultaValoraciones(ruta, token) {
  const [resultado, setResultado] = useState(null);
  const [intento, setIntento] = useState(0);
  const clave = JSON.stringify([ruta, token, intento]);

  useEffect(() => {
    if (!ruta) return;
    const solicitud = new AbortController();
    api.get(ruta, { token, signal: solicitud.signal }).then(datos => {
      if (!solicitud.signal.aborted) setResultado({ clave, datos });
    }).catch(error => {
      if (!solicitud.signal.aborted) {
        setResultado({ clave, error: mensajeValoraciones(error), codigoError: error.status });
      }
    });
    return () => solicitud.abort();
  }, [ruta, token, clave]);

  const actual = ruta && resultado?.clave === clave ? resultado : null;
  return {
    datos: actual?.datos,
    error: actual?.error,
    codigoError: actual?.codigoError,
    cargando: Boolean(ruta && !actual),
    recargar: () => setIntento(anterior => anterior + 1),
    actualizar: cambiar => setResultado(anterior => (
      anterior?.clave === clave && anterior.datos
        ? { ...anterior, datos: cambiar(anterior.datos) }
        : anterior
    )),
  };
}

export function useMisValoraciones(token, habilitada = true) {
  return useConsultaValoraciones(token && habilitada ? rutasValoraciones.propias : null, token);
}
