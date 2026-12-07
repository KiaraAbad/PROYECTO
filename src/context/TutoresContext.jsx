
import { useState } from "react";
import datosTutores from "../data/tutores.json";
import { TutoresContext } from "./TutoresContext.js";
import tutoresService from "../services/tutoresService";

export function TutoresProvider({ children }) {
  const [tutores, setTutores] = useState(datosTutores);
  const [miPerfil, setMiPerfil] = useState(null);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState(null);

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

  async function cargarMiPerfil() {
    const token =
      localStorage.getItem("token") ||
      sessionStorage.getItem("token");

    if (!token) return null;

    setCargando(true);

    try {
      const perfil = await tutoresService.obtenerMiPerfil();
      return guardarPerfil(perfil);
    } catch (error) {
      if (error.status === 404) setMiPerfil(null);
      setError(error.message);
      throw error;
    } finally {
      setCargando(false);
    }
  }

  async function activarTutor(datos) {
    setCargando(true);

    try {
      const perfil = await tutoresService.activarTutor(datos);
      return guardarPerfil(perfil);
    } catch (error) {
      setError(error.message);
      throw error;
    } finally {
      setCargando(false);
    }
  }

  async function actualizarMiPerfil(cambios) {
    setCargando(true);

    try {
      const perfil = await tutoresService.actualizarMiPerfil(cambios);
      return guardarPerfil(perfil);
    } catch (error) {
      setError(error.message);
      throw error;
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

  async function listarCursos() {
    const cursos = await tutoresService.listarCursos();

    if (miPerfil) {
      guardarPerfil({
        ...miPerfil,
        perfilTutor: {
          ...miPerfil.perfilTutor,
          cursos,
        },
      });
    }

    return cursos;
  }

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

  async function obtenerDisponibilidad() {
    const disponibilidad = await tutoresService.obtenerDisponibilidad();

    if (miPerfil) {
      guardarPerfil({
        ...miPerfil,
        disponibilidad,
      });
    }

    return disponibilidad;
  }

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

