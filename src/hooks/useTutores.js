import { useState, useEffect, useContext } from "react";
import { TutoresContext } from "../context/TutoresContext.js";
import { useAutenticacion } from "./useAutenticacion";
import tutoresService from "../services/tutoresService.js";

const OPCIONES_VACIAS = {
  carreras: [],
  cursos: [],
  modalidades: [],
  dias: [],
};

export function useTutoresContext() {
  const contexto = useContext(TutoresContext);

  if (!contexto) {
    throw new Error(
      "useTutoresContext debe utilizarse dentro de TutoresProvider"
    );
  }

  return contexto;
}

export function useTutores() {
  const contexto = useTutoresContext();
  const { usuario, rol } = useAutenticacion();
  const usuarioId = usuario?.id;

  const {
    tutores,
    actualizarTutor,
    cargarMiPerfil,
    miPerfil,
    cargando,
    error,
  } = contexto;

  const [claveCargada, setClaveCargada] = useState(null);
  const activo = Boolean(usuarioId && rol === "tutor");
  const clave = activo ? `${usuarioId}|${rol}` : null;

  useEffect(() => {
    if (!activo) return undefined;

    let vigente = true;

    cargarMiPerfil()
      .catch((err) => {
        if (err.status !== 404) {
          console.error("Error al cargar el perfil del tutor:", err);
        }
      })
      .finally(() => {
        if (vigente) {
          setClaveCargada(clave);
        }
      });

    return () => {
      vigente = false;
    };
  }, [activo, clave, cargarMiPerfil]);

  const cargandoPerfil = activo && claveCargada !== clave;

  return {
    tutores,
    miPerfil,
    cargando: cargando || cargandoPerfil,
    error,
    actualizarTutor,
  };
}

export function useDirectorioTutores({
  busqueda = "",
  curso = "",
  carrera = "",
  modalidad = "",
  dia = "",
  orden = "promedio",
  page = 1,
  limit = 8,
  habilitado = true,
} = {}) {
  const claveSolicitada = habilitado
    ? JSON.stringify({
        busqueda,
        curso,
        carrera,
        modalidad,
        dia,
        orden,
        page,
        limit,
      })
    : "__deshabilitado__";

  const [estado, setEstado] = useState({
    clave: null,
    items: [],
    paginacion: { total: 0, page: 1, limit: 8, totalPaginas: 0 },
    opciones: OPCIONES_VACIAS,
    error: null,
  });

  useEffect(() => {
    if (!habilitado) return undefined;

    const controlador = new AbortController();

    tutoresService
      .listarTutores(
        { busqueda, curso, carrera, modalidad, dia, orden, page, limit },
        { signal: controlador.signal }
      )
      .then((respuesta) => {
        setEstado({
          clave: claveSolicitada,
          items: Array.isArray(respuesta?.items) ? respuesta.items : [],
          paginacion: respuesta?.paginacion || {
            total: 0,
            page,
            limit,
            totalPaginas: 0,
          },
          opciones: respuesta?.opciones || OPCIONES_VACIAS,
          error: null,
        });
      })
      .catch((error) => {
        if (error.name === "AbortError") return;

        setEstado((prev) => ({
          ...prev,
          clave: claveSolicitada,
          items: [],
          error:
            error.message || "No se pudo cargar el directorio de tutores.",
        }));
      });

    return () => controlador.abort();
  }, [
    habilitado,
    claveSolicitada,
    busqueda,
    curso,
    carrera,
    modalidad,
    dia,
    orden,
    page,
    limit,
  ]);

  return {
    items: estado.items,
    paginacion: estado.paginacion,
    opciones: estado.opciones,
    cargando: habilitado && estado.clave !== claveSolicitada,
    error: estado.error,
  };
}

export function useTutorDetalle(id) {
  const claveSolicitada = id ? String(id) : "__sin_id__";

  const [estado, setEstado] = useState({
    clave: null,
    tutor: null,
    noEncontrado: false,
    error: null,
  });

  useEffect(() => {
    if (!id) return undefined;

    const controlador = new AbortController();

    tutoresService
      .obtenerTutorPorId(id, { signal: controlador.signal })
      .then((tutor) => {
        setEstado({
          clave: claveSolicitada,
          tutor,
          noEncontrado: false,
          error: null,
        });
      })
      .catch((error) => {
        if (error.name === "AbortError") return;

        setEstado({
          clave: claveSolicitada,
          tutor: null,
          noEncontrado: error.status === 404,
          error:
            error.status === 404
              ? null
              : error.message || "No se pudo cargar el perfil del tutor.",
        });
      });

    return () => controlador.abort();
  }, [id, claveSolicitada]);

  return {
    tutor: estado.tutor,
    noEncontrado: estado.noEncontrado,
    error: estado.error,
    cargando: Boolean(id) && estado.clave !== claveSolicitada,
  };
}

export function useDisponibilidadTutor(id, semana = 0, habilitado = true) {
  const claveSolicitada =
    habilitado && id ? `${id}|${semana}` : "__deshabilitado__";

  const [estado, setEstado] = useState({
    clave: null,
    disponibilidad: null,
    error: null,
  });

  useEffect(() => {
    if (!habilitado || !id) return undefined;

    const controlador = new AbortController();

    tutoresService
      .obtenerDisponibilidadTutor(
        id,
        { semana },
        { signal: controlador.signal }
      )
      .then((disponibilidad) => {
        setEstado({
          clave: claveSolicitada,
          disponibilidad,
          error: null,
        });
      })
      .catch((error) => {
        if (error.name === "AbortError") return;

        setEstado({
          clave: claveSolicitada,
          disponibilidad: null,
          error:
            error.message ||
            "No se pudo cargar la disponibilidad semanal del tutor.",
        });
      });

    return () => controlador.abort();
  }, [id, semana, habilitado, claveSolicitada]);

  return {
    disponibilidad: estado.disponibilidad,
    error: estado.error,
    cargando:
      habilitado && Boolean(id) && estado.clave !== claveSolicitada,
  };
}
