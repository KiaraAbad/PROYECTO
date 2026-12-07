import { useState, useEffect } from "react";
import { Link, useParams } from "react-router-dom";
import Header from "../components/Header";
import Footer from "../components/Footer";
import { useTutores, useTutoresContext } from "../hooks/useTutores";
import { useAutenticacion } from "../hooks/useAutenticacion";
import "../styles/disponibilidad-tutor.css";

const DIAS = [
  "lunes",
  "martes",
  "miercoles",
  "jueves",
  "viernes",
  "sabado",
];

const BLOQUE_VACIO = {
  dia: "lunes",
  horaInicio: "09:00",
  horaFin: "11:00",
};

const EXCEPCION_VACIA = {
  fecha: "",
  horaInicio: "08:00",
  horaFin: "20:00",
};

function esHoraCompleta(hora) {
  return /^\d{2}:00$/.test(hora);
}

function obtenerDia(fecha) {
  const numero = new Date(`${fecha}T12:00:00Z`).getUTCDay();

  return [
    "domingo",
    "lunes",
    "martes",
    "miercoles",
    "jueves",
    "viernes",
    "sabado",
  ][numero];
}

function horarioDentroDelRango(inicio, fin) {
  return inicio >= "08:00" && fin <= "21:00";
}

function DisponibilidadTutor() {
  const { id } = useParams();
  const { usuario } = useAutenticacion();
  const { miPerfil, cargando } = useTutores();

  const {
    obtenerDisponibilidad,
    actualizarDisponibilidadRecurrente,
    crearExcepcion,
    eliminarExcepcion,
  } = useTutoresContext();

  const [disponibilidad, setDisponibilidad] = useState([]);
  const [bloque, setBloque] = useState(BLOQUE_VACIO);
  const [excepcion, setExcepcion] = useState(EXCEPCION_VACIA);
  const [editando, setEditando] = useState(null);
  const [mensaje, setMensaje] = useState("");
  const [cargandoDatos, setCargandoDatos] = useState(false);
  const [guardando, setGuardando] = useState(false);

  const tutor =
    miPerfil &&
    (!id || String(id) === String(miPerfil.id)) &&
    (!usuario?.id || String(usuario.id) === String(miPerfil.id))
      ? miPerfil
      : null;

  const recurrentes = disponibilidad.filter(
    (item) => item.tipo === "recurrente"
  );

  const excepciones = disponibilidad.filter(
    (item) => item.tipo === "excepcion"
  );

  useEffect(() => {
    if (!tutor?.id) return;

    let activo = true;

    async function cargarDatos() {
      setCargandoDatos(true);

      try {
        const resultado = await obtenerDisponibilidad();

        if (activo) {
          setDisponibilidad(
            Array.isArray(resultado) ? resultado : []
          );
        }
      } catch (error) {
        if (activo) {
          setMensaje(
            error.message || "No se pudo cargar la disponibilidad."
          );
        }
      } finally {
        if (activo) {
          setCargandoDatos(false);
        }
      }
    }

    cargarDatos();

    return () => {
      activo = false;
    };
  }, [tutor?.id, obtenerDisponibilidad]);

  function cambiarBloque(evento) {
    setBloque({
      ...bloque,
      [evento.target.name]: evento.target.value,
    });

    setMensaje("");
  }

  async function guardarBloque(evento) {
    evento.preventDefault();

    if (
      !esHoraCompleta(bloque.horaInicio) ||
      !esHoraCompleta(bloque.horaFin)
    ) {
      setMensaje("Los horarios deben utilizar horas completas.");
      return;
    }

    if (bloque.horaInicio >= bloque.horaFin) {
      setMensaje("La hora de inicio debe ser anterior a la hora de fin.");
      return;
    }

    if (!horarioDentroDelRango(bloque.horaInicio, bloque.horaFin)) {
      setMensaje("Los horarios deben estar entre las 08:00 y las 21:00.");
      return;
    }

    const conflicto = recurrentes.some((item, indice) => {
      if (editando !== null && indice === editando) return false;

      return (
        item.dia === bloque.dia &&
        bloque.horaInicio < item.horaFin &&
        bloque.horaFin > item.horaInicio
      );
    });

    if (conflicto) {
      setMensaje("Ese horario se cruza con otro bloque del mismo día.");
      return;
    }

    const nuevosBloques =
      editando === null
        ? [...recurrentes, bloque]
        : recurrentes.map((item, indice) =>
            indice === editando ? bloque : item
          );

    setGuardando(true);
    setMensaje("");

    try {
      const resultado =
        await actualizarDisponibilidadRecurrente(nuevosBloques);

      setDisponibilidad(
        Array.isArray(resultado) ? resultado : []
      );

      setBloque(BLOQUE_VACIO);
      setEditando(null);

      setMensaje(
        editando === null
          ? "Horario registrado correctamente."
          : "Horario actualizado correctamente."
      );
    } catch (error) {
      setMensaje(error.message || "No se pudo guardar el horario.");
    } finally {
      setGuardando(false);
    }
  }

  function editarBloque(item) {
    setEditando(recurrentes.indexOf(item));

    setBloque({
      dia: item.dia,
      horaInicio: item.horaInicio,
      horaFin: item.horaFin,
    });

    setMensaje("");
  }

  function cancelarEdicion() {
    setEditando(null);
    setBloque(BLOQUE_VACIO);
    setMensaje("");
  }

  async function eliminarBloque(item) {
    if (!window.confirm("¿Deseas eliminar este bloque horario?")) return;

    const nuevosBloques = recurrentes.filter(
      (actual) => actual !== item
    );

    setGuardando(true);
    setMensaje("");

    try {
      const resultado =
        await actualizarDisponibilidadRecurrente(nuevosBloques);

      setDisponibilidad(
        Array.isArray(resultado) ? resultado : []
      );

      if (recurrentes.indexOf(item) === editando) {
        cancelarEdicion();
      }

      setMensaje("Bloque horario eliminado correctamente.");
    } catch (error) {
      setMensaje(error.message || "No se pudo eliminar el horario.");
    } finally {
      setGuardando(false);
    }
  }

  function cambiarExcepcion(evento) {
    setExcepcion({
      ...excepcion,
      [evento.target.name]: evento.target.value,
    });

    setMensaje("");
  }

  async function guardarExcepcion(evento) {
    evento.preventDefault();

    if (!excepcion.fecha) {
      setMensaje("Selecciona la fecha de la excepción.");
      return;
    }

    const dia = obtenerDia(excepcion.fecha);

    if (!DIAS.includes(dia)) {
      setMensaje("Las excepciones solo se pueden registrar de lunes a sábado.");
      return;
    }

    if (
      !esHoraCompleta(excepcion.horaInicio) ||
      !esHoraCompleta(excepcion.horaFin)
    ) {
      setMensaje("Las horas de la excepción deben ser completas.");
      return;
    }

    if (excepcion.horaInicio >= excepcion.horaFin) {
      setMensaje("La hora de inicio debe ser anterior a la hora de fin.");
      return;
    }

    if (
      !horarioDentroDelRango(
        excepcion.horaInicio,
        excepcion.horaFin
      )
    ) {
      setMensaje("Las excepciones deben estar entre las 08:00 y las 21:00.");
      return;
    }

    const conflicto = excepciones.some(
      (item) =>
        item.fecha === excepcion.fecha &&
        excepcion.horaInicio < item.horaFin &&
        excepcion.horaFin > item.horaInicio
    );

    if (conflicto) {
      setMensaje("Ya existe una excepción que se cruza con ese horario.");
      return;
    }

    setGuardando(true);
    setMensaje("");

    try {
      await crearExcepcion({
        fecha: excepcion.fecha,
        horaInicio: excepcion.horaInicio,
        horaFin: excepcion.horaFin,
      });

      const resultado = await obtenerDisponibilidad();

      setDisponibilidad(
        Array.isArray(resultado) ? resultado : []
      );

      setExcepcion(EXCEPCION_VACIA);
      setMensaje("Excepción registrada correctamente.");
    } catch (error) {
      setMensaje(error.message || "No se pudo registrar la excepción.");
    } finally {
      setGuardando(false);
    }
  }

  async function eliminarExcepcionSeleccionada(item) {
    if (!window.confirm("¿Deseas eliminar esta excepción?")) return;

    setGuardando(true);
    setMensaje("");

    try {
      await eliminarExcepcion(item.id);

      const resultado = await obtenerDisponibilidad();

      setDisponibilidad(
        Array.isArray(resultado) ? resultado : []
      );

      setMensaje("Excepción eliminada correctamente.");
    } catch (error) {
      setMensaje(error.message || "No se pudo eliminar la excepción.");
    } finally {
      setGuardando(false);
    }
  }

  if (cargando || cargandoDatos) {
    return (
      <div className="disponibilidad-tutor">
        <Header />
        <main className="disponibilidad-tutor__contenedor">
          <p>Cargando disponibilidad...</p>
        </main>
        <Footer />
      </div>
    );
  }

  if (!tutor) {
    return (
      <div className="disponibilidad-tutor">
        <Header />
        <main className="disponibilidad-tutor__contenedor">
          <h1>No se encontró el tutor.</h1>
          <Link to="/tutores">Volver al directorio</Link>
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div className="disponibilidad-tutor">
      <Header />

      <main className="disponibilidad-tutor__contenedor">
        <nav className="disponibilidad-tutor__migas">
          <Link to="/">Inicio</Link>
          <span>/</span>
          <Link to={`/mi-perfil-tutor/${tutor.id}`}>
            Mi perfil
          </Link>
          <span>/</span>
          <span>Disponibilidad</span>
        </nav>

        <header className="disponibilidad-tutor__encabezado">
          <div>
            <p className="disponibilidad-tutor__etiqueta">
              GESTIÓN DE TUTORÍAS
            </p>
            <h1>Mi disponibilidad</h1>
            <p>
              Define tus horarios semanales y registra fechas en las
              que no podrás atender tutorías.
            </p>
          </div>

          <Link
            className="disponibilidad-tutor__enlace"
            to={`/mi-perfil-tutor/${tutor.id}`}
          >
            Volver a mi perfil
          </Link>
        </header>

        <section className="disponibilidad-tutor__panel">
          <h2>
            {editando === null
              ? "Agregar horario semanal"
              : "Editar horario semanal"}
          </h2>

          <form onSubmit={guardarBloque}>
            <div className="disponibilidad-tutor__rejilla">
              <div className="disponibilidad-tutor__campo">
                <label htmlFor="dia">Día de la semana</label>
                <select
                  id="dia"
                  name="dia"
                  value={bloque.dia}
                  onChange={cambiarBloque}
                  disabled={guardando}
                >
                  {DIAS.map((dia) => (
                    <option value={dia} key={dia}>
                      {dia.charAt(0).toUpperCase() + dia.slice(1)}
                    </option>
                  ))}
                </select>
              </div>

              <div className="disponibilidad-tutor__campo">
                <label htmlFor="horaInicio">Hora de inicio</label>
                <input
                  id="horaInicio"
                  name="horaInicio"
                  type="time"
                  min="08:00"
                  max="21:00"
                  step="3600"
                  value={bloque.horaInicio}
                  onChange={cambiarBloque}
                  required
                  disabled={guardando}
                />
              </div>

              <div className="disponibilidad-tutor__campo">
                <label htmlFor="horaFin">Hora de fin</label>
                <input
                  id="horaFin"
                  name="horaFin"
                  type="time"
                  min="08:00"
                  max="21:00"
                  step="3600"
                  value={bloque.horaFin}
                  onChange={cambiarBloque}
                  required
                  disabled={guardando}
                />
              </div>
            </div>

            <div className="disponibilidad-tutor__acciones">
              <button
                className="disponibilidad-tutor__boton es-primario"
                type="submit"
                disabled={guardando}
              >
                {guardando
                  ? "Guardando..."
                  : editando === null
                    ? "Agregar horario"
                    : "Guardar cambios"}
              </button>

              {editando !== null && (
                <button
                  className="disponibilidad-tutor__boton es-secundario"
                  type="button"
                  onClick={cancelarEdicion}
                  disabled={guardando}
                >
                  Cancelar
                </button>
              )}
            </div>
          </form>

          <h3>Horarios semanales registrados</h3>

          {recurrentes.length === 0 ? (
            <p>No hay horarios semanales registrados.</p>
          ) : (
            <div className="disponibilidad-tutor__lista">
              {recurrentes.map((item) => (
                <article
                  className="disponibilidad-tutor__elemento"
                  key={item.id || `${item.dia}-${item.horaInicio}-${item.horaFin}`}
                >
                  <div>
                    <strong>
                      {item.dia.charAt(0).toUpperCase() + item.dia.slice(1)}
                    </strong>
                    <p>
                      {item.horaInicio} – {item.horaFin}
                    </p>
                  </div>

                  <div className="disponibilidad-tutor__acciones">
                    <button
                      type="button"
                      className="disponibilidad-tutor__boton es-secundario"
                      onClick={() => editarBloque(item)}
                      disabled={guardando}
                    >
                      Editar
                    </button>

                    <button
                      type="button"
                      className="disponibilidad-tutor__boton es-peligro"
                      onClick={() => eliminarBloque(item)}
                      disabled={guardando}
                    >
                      Eliminar
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        <section className="disponibilidad-tutor__panel">
          <h2>Registrar una excepción por fecha</h2>

          <p>
            Indica las fechas y horas en las que no podrás atender tutorías.
          </p>

          <form onSubmit={guardarExcepcion}>
            <div className="disponibilidad-tutor__rejilla">
              <div className="disponibilidad-tutor__campo">
                <label htmlFor="fecha">Fecha</label>
                <input
                  id="fecha"
                  name="fecha"
                  type="date"
                  value={excepcion.fecha}
                  onChange={cambiarExcepcion}
                  required
                  disabled={guardando}
                />
              </div>

              <div className="disponibilidad-tutor__campo">
                <label htmlFor="excepcionInicio">Hora de inicio</label>
                <input
                  id="excepcionInicio"
                  name="horaInicio"
                  type="time"
                  min="08:00"
                  max="21:00"
                  step="3600"
                  value={excepcion.horaInicio}
                  onChange={cambiarExcepcion}
                  required
                  disabled={guardando}
                />
              </div>

              <div className="disponibilidad-tutor__campo">
                <label htmlFor="excepcionFin">Hora de fin</label>
                <input
                  id="excepcionFin"
                  name="horaFin"
                  type="time"
                  min="08:00"
                  max="21:00"
                  step="3600"
                  value={excepcion.horaFin}
                  onChange={cambiarExcepcion}
                  required
                  disabled={guardando}
                />
              </div>
            </div>

            <div className="disponibilidad-tutor__acciones">
              <button
                type="submit"
                className="disponibilidad-tutor__boton es-primario"
                disabled={guardando}
              >
                {guardando ? "Guardando..." : "Registrar excepción"}
              </button>
            </div>
          </form>

          <h3>Excepciones registradas</h3>

          {excepciones.length === 0 ? (
            <p>No tienes excepciones registradas.</p>
          ) : (
            <div className="disponibilidad-tutor__lista">
              {excepciones.map((item) => (
                <article
                  className="disponibilidad-tutor__elemento"
                  key={item.id}
                >
                  <div>
                    <strong>{item.fecha}</strong>
                    <p>
                      {item.horaInicio} – {item.horaFin}
                    </p>
                    <small>No disponible</small>
                  </div>

                  <button
                    type="button"
                    className="disponibilidad-tutor__boton es-peligro"
                    onClick={() => eliminarExcepcionSeleccionada(item)}
                    disabled={guardando}
                  >
                    Eliminar
                  </button>
                </article>
              ))}
            </div>
          )}
        </section>

        {mensaje && (
          <p className="disponibilidad-tutor__mensaje" role="status">
            {mensaje}
          </p>
        )}

        <p className="disponibilidad-tutor__nota">
          Los horarios y las excepciones se guardan en el servidor.
        </p>
      </main>

      <Footer />
    </div>
  );
}

export default DisponibilidadTutor;
