import { useCallback, useEffect, useState } from "react";
import { TutoresContext } from "./TutoresContext.js";
import tutoresService from "../services/tutoresService";

export function TutoresProvider({ children }) {
  const [tutores, setTutores] = useState([]);
  const [cargandoTutores, setCargandoTutores] = useState(true);
  const [errorTutores, setErrorTutores] = useState(null);
  const [miPerfil, setMiPerfil] = useState(null);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState(null);

  const recargarTutores = useCallback(async (signal) => {
    setCargandoTutores(true);
    try {
      const respuesta = await tutoresService.listarTutores(
        { orden: "promedio", limit: 50 },
        signal ? { signal } : {}
      );
      setTutores(Array.isArray(respuesta?.items) ? respuesta.items : []);
      setErrorTutores(null);
    } catch (err) {
      if (err.name === "AbortError") return;
      setErrorTutores(err.message || "No se pudieron cargar los tutores.");
    } finally {
      if (!signal?.aborted) {
        setCargandoTutores(false);
      }
    }
  }, []);

  useEffect(() => {
    const controlador = new AbortController();

    tutoresService
      .listarTutores({ orden: "promedio", limit: 50 }, { signal: controlador.signal })
      .then((respuesta) => {
        setTutores(Array.isArray(respuesta?.items) ? respuesta.items : []);
        setErrorTutores(null);
        setCargandoTutores(false);
      })
      .catch((err) => {
        if (err.name === "AbortError") return;
        setErrorTutores(err.message || "No se pudieron cargar los tutores.");
        setCargandoTutores(false);
      });

    return () => controlador.abort();
  }, []);

  function guardarPerfil(perfil) {
    setMiPerfil(perfil);

    setTutores((actuales) => {
      const existe = actuales.some(
        (tutor) => String(tutor.id) === String(perfil.id)
      );

      if (!existe) return [...actuales, perfil];

      return actuales.map((tutor) =>
        String(tutor.id) === String(perfil.id)
          ? {
              ...tutor,
              ...perfil,
              perfilTutor: {
                ...tutor.perfilTutor,
                ...perfil.perfilTutor,
              },
              disponibilidad: perfil.disponibilidad ?? tutor.disponibilidad,
            }
          : tutor
      );
    });

    setError(null);
    return perfil;
  }

  const cargarMiPerfil = useCallback(async () => {
    const token =
      localStorage.getItem("token") ||
      sessionStorage.getItem("token");

    if (!token) return null;

    setCargando(true);

    try {
      const perfil = await tutoresService.obtenerMiPerfil();
      return guardarPerfil(perfil);
    } catch (err) {
      if (err.status === 404) setMiPerfil(null);
      setError(err.message);
      throw err;
    } finally {
      setCargando(false);
    }
  }, []);

  async function activarTutor(datos) {
    setCargando(true);

    try {
      const perfil = await tutoresService.activarTutor(datos);
      return guardarPerfil(perfil);
    } catch (err) {
      setError(err.message);
      throw err;
    } finally {
      setCargando(false);
    }
  }

  async function actualizarMiPerfil(cambios) {
    setCargando(true);

    try {
      const perfil = await tutoresService.actualizarMiPerfil(cambios);
      return guardarPerfil(perfil);
    } catch (err) {
      setError(err.message);
      throw err;
    } finally {
      setCargando(false);
    }
  }

  async function actualizarTutor(id, cambios) {
    if (miPerfil && String(id) !== String(miPerfil.id)) {
      throw new Error("No puedes modificar el perfil de otro tutor.");
    }

    const datos = cambios.perfilTutor || cambios;
    const permitidos = {};

    for (const campo of [
      "biografia",
      "modalidad",
      "sedePreferencia",
      "activo",
    ]) {
      if (datos[campo] !== undefined) {
        permitidos[campo] = datos[campo];
      }
    }

    if (!Object.keys(permitidos).length) {
      throw new Error("No hay cambios válidos para actualizar.");
    }

    return actualizarMiPerfil(permitidos);
  }

  const listarCursos = useCallback(async () => {
    const cursos = await tutoresService.listarCursos();

    setMiPerfil((actual) => {
      if (!actual) return actual;
      return {
        ...actual,
        perfilTutor: {
          ...actual.perfilTutor,
          cursos,
        },
      };
    });

    return cursos;
  }, []);

  async function crearCurso(datos) {
    const curso = await tutoresService.crearCurso(datos);
    await listarCursos();
    return curso;
  }

  async function actualizarCurso(codigo, cambios) {
    const curso = await tutoresService.actualizarCurso(codigo, cambios);
    await listarCursos();
    return curso;
  }

  async function eliminarCurso(codigo) {
    const resultado = await tutoresService.eliminarCurso(codigo);
    await listarCursos();
    return resultado;
  }

  const obtenerDisponibilidad = useCallback(async () => {
    const disponibilidad = await tutoresService.obtenerDisponibilidad();

    setMiPerfil((actual) => {
      if (!actual) return actual;
      return {
        ...actual,
        disponibilidad,
      };
    });

    return disponibilidad;
  }, []);

  async function actualizarDisponibilidadRecurrente(bloques) {
    const disponibilidad =
      await tutoresService.actualizarDisponibilidadRecurrente(bloques);

    if (miPerfil) {
      guardarPerfil({
        ...miPerfil,
        disponibilidad,
      });
    }

    return disponibilidad;
  }

  async function crearExcepcion(datos) {
    const excepcion = await tutoresService.crearExcepcion(datos);
    await obtenerDisponibilidad();
    return excepcion;
  }

  async function eliminarExcepcion(id) {
    const resultado = await tutoresService.eliminarExcepcion(id);
    await obtenerDisponibilidad();
    return resultado;
  }

  return (
    <TutoresContext.Provider
      value={{
        tutores,
        cargandoTutores,
        errorTutores,
        recargarTutores,
        miPerfil,
        cargando,
        error,
        cargarMiPerfil,
        activarTutor,
        actualizarMiPerfil,
        actualizarTutor,
        listarCursos,
        crearCurso,
        actualizarCurso,
        eliminarCurso,
        obtenerDisponibilidad,
        actualizarDisponibilidadRecurrente,
        crearExcepcion,
        eliminarExcepcion,
      }}
    >
      {children}
    </TutoresContext.Provider>
  );
}
