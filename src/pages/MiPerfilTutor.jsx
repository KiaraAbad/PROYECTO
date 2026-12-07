import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import Header from "../components/Header";
import Footer from "../components/Footer";
import { useTutores, useTutoresContext } from "../hooks/useTutores";
import { useAutenticacion } from "../hooks/useAutenticacion";
import "../styles/mi-perfil-tutor.css";

const FORMULARIO_VACIO = {
  biografia: "",
  modalidad: "ambas",
  sedePreferencia: "",
};

function MiPerfilTutor() {
  const { id } = useParams();

  const {
    usuario,
    rol,
    refrescarIdentidad,
    cambiarRol,
  } = useAutenticacion();

  const {
    miPerfil,
    cargando,
    error,
    actualizarTutor,
  } = useTutores();

  const {
    activarTutor,
    cargarMiPerfil,
  } = useTutoresContext();

  const [borrador, setBorrador] = useState(null);
  const [mensaje, setMensaje] = useState("");
  const [guardando, setGuardando] = useState(false);

  const rutaPropia =
    !id || String(id) === String(usuario?.id);

  const tutor =
    miPerfil &&
    String(miPerfil.id) === String(usuario?.id) &&
    rutaPropia
      ? miPerfil
      : null;

  const perfil = tutor?.perfilTutor || {};

  const formulario = borrador ?? (
    tutor
      ? {
          biografia: perfil.biografia || "",
          modalidad: perfil.modalidad || "ambas",
          sedePreferencia: perfil.sedePreferencia || "",
        }
      : FORMULARIO_VACIO
  );

  function cambiarCampo(evento) {
    const { name, value } = evento.target;

    setBorrador({
      ...formulario,
      [name]: value,
    });

    setMensaje("");
  }

  async function activarPerfil(evento) {
    evento.preventDefault();

    if (
      !formulario.biografia.trim() ||
      !formulario.sedePreferencia.trim()
    ) {
      setMensaje(
        "Completa tu biografía y tu sede de preferencia."
      );
      return;
    }

    setGuardando(true);
    setMensaje("");

    try {
      await activarTutor({
        biografia: formulario.biografia.trim(),
        modalidad: formulario.modalidad,
        sedePreferencia: formulario.sedePreferencia.trim(),
      });
      setBorrador(null);

      try {
        await refrescarIdentidad();

        setMensaje(
          "Tu perfil de tutor fue activado correctamente."
        );
      } catch {
        setMensaje(
          "Tu perfil fue creado, pero debes actualizar tu sesión. Recarga la página."
        );
      }
    } catch (error) {
      setMensaje(
        error.message || "No se pudo activar tu perfil de tutor."
      );
    } finally {
      setGuardando(false);
    }
  }

  async function guardarFicha(evento) {
    evento.preventDefault();

    if (
      !formulario.biografia.trim() ||
      !formulario.sedePreferencia.trim()
    ) {
      setMensaje(
        "Completa tu biografía y tu sede de preferencia."
      );
      return;
    }

    setGuardando(true);
    setMensaje("");

    try {
      await actualizarTutor(tutor.id, {
        perfilTutor: {
          biografia: formulario.biografia.trim(),
          modalidad: formulario.modalidad,
          sedePreferencia: formulario.sedePreferencia.trim(),
        },
      });
      setBorrador(null);

      setMensaje("Tu ficha se guardó correctamente.");
    } catch (error) {
      setMensaje(
        error.message || "No se pudo guardar tu ficha."
      );
    } finally {
      setGuardando(false);
    }
  }

  async function cambiarEstado() {
    const nuevoEstado = !perfil.activo;

    if (
      nuevoEstado &&
      (!formulario.biografia.trim() ||
        !formulario.sedePreferencia.trim())
    ) {
      setMensaje(
        "Completa tu biografía y sede antes de activar el perfil."
      );
      return;
    }

    setGuardando(true);
    setMensaje("");

    try {
      await actualizarTutor(tutor.id, {
        perfilTutor: {
          biografia: formulario.biografia.trim(),
          modalidad: formulario.modalidad,
          sedePreferencia: formulario.sedePreferencia.trim(),
          activo: nuevoEstado,
        },
      });

      setMensaje(
        nuevoEstado
          ? "Tu perfil de tutor está activo."
          : "Tu perfil de tutor está desactivado."
      );
    } catch (error) {
      setMensaje(
        error.message || "No se pudo cambiar el estado del perfil."
      );
    } finally {
      setGuardando(false);
    }
  }

  async function reintentarCarga() {
    setGuardando(true);
    setMensaje("");

    try {
      await cargarMiPerfil();
    } catch (error) {
      setMensaje(
        error.message || "No se pudo recuperar tu perfil."
      );
    } finally {
      setGuardando(false);
    }
  }

  if (!rutaPropia) {
    return (
      <div className="mi-perfil-tutor">
        <Header />
        <main className="mi-perfil-tutor__contenedor">
          <h1>No tienes permiso para modificar este perfil.</h1>
          <Link to="/tutores">Volver al directorio</Link>
        </main>
        <Footer />
      </div>
    );
  }

  if (rol === "tutor" && !tutor && (cargando || !error)) {
    return (
      <div className="mi-perfil-tutor">
        <Header />
        <main className="mi-perfil-tutor__contenedor">
          <p>Cargando perfil...</p>
        </main>
        <Footer />
      </div>
    );
  }

  if (rol === "tutor" && !tutor) {
    return (
      <div className="mi-perfil-tutor">
        <Header />
        <main className="mi-perfil-tutor__contenedor">
          <h1>No se encontró tu perfil de tutor.</h1>
          <p>Intenta recuperar la información desde el servidor.</p>

          <button
            type="button"
            className="mi-perfil-tutor__boton es-primario"
            onClick={reintentarCarga}
            disabled={guardando}
          >
            {guardando ? "Consultando..." : "Volver a cargar"}
          </button>

          {mensaje && (
            <p className="mi-perfil-tutor__mensaje" role="status">
              {mensaje}
            </p>
          )}
        </main>
        <Footer />
      </div>
    );
  }

  if (!tutor && rol === "estudiante" && usuario?.rol?.includes("tutor")) {
    return (
      <div className="mi-perfil-tutor">
        <Header />
        <main className="mi-perfil-tutor__contenedor">
          <h1>Ya tienes un perfil de tutor.</h1>
          <p>
            Cambia al rol de tutor para administrar tu perfil,
            cursos y disponibilidad.
          </p>

          <button
            type="button"
            className="mi-perfil-tutor__boton es-primario"
            onClick={() => cambiarRol("tutor")}
          >
            Cambiar al rol tutor
          </button>
        </main>
        <Footer />
      </div>
    );
  }

  if (!tutor) {
    return (
      <div className="mi-perfil-tutor">
        <Header />

        <main className="mi-perfil-tutor__contenedor">
          <nav className="mi-perfil-tutor__migas">
            <Link to="/">Inicio</Link>
            <span>/</span>
            <span>Activar perfil de tutor</span>
          </nav>

          <header className="mi-perfil-tutor__encabezado">
            <div>
              <p className="mi-perfil-tutor__etiqueta">
                GESTIÓN DE TUTORÍAS
              </p>
              <h1>Conviértete en tutor</h1>
              <p>
                Completa tu información para activar tu perfil
                y ofrecer tutorías a otros estudiantes.
              </p>
            </div>
          </header>

          <section className="mi-perfil-tutor__panel">
            <h2>Información de tu ficha</h2>

            <form onSubmit={activarPerfil}>
              <div className="mi-perfil-tutor__campo">
                <label htmlFor="biografia">
                  Biografía y experiencia
                </label>

                <textarea
                  id="biografia"
                  name="biografia"
                  rows={5}
                  maxLength={600}
                  value={formulario.biografia}
                  onChange={cambiarCampo}
                  placeholder="Describe tu experiencia y conocimientos..."
                  required
                  disabled={guardando}
                />

                <small>
                  {formulario.biografia.length}/600 caracteres
                </small>
              </div>

              <div className="mi-perfil-tutor__campo">
                <label htmlFor="modalidad">
                  Modalidad de atención
                </label>

                <select
                  id="modalidad"
                  name="modalidad"
                  value={formulario.modalidad}
                  onChange={cambiarCampo}
                  disabled={guardando}
                >
                  <option value="presencial">Presencial</option>
                  <option value="remota">Remota</option>
                  <option value="ambas">Presencial y remota</option>
                </select>
              </div>

              <div className="mi-perfil-tutor__campo">
                <label htmlFor="sedePreferencia">
                  Sede de preferencia
                </label>

                <input
                  id="sedePreferencia"
                  name="sedePreferencia"
                  value={formulario.sedePreferencia}
                  onChange={cambiarCampo}
                  placeholder="Ej. Monterrico"
                  maxLength={120}
                  required
                  disabled={guardando}
                />
              </div>

              <button
                type="submit"
                className="mi-perfil-tutor__boton es-primario"
                disabled={guardando}
              >
                {guardando
                  ? "Activando perfil..."
                  : "Activar mi perfil de tutor"}
              </button>
            </form>

            {mensaje && (
              <p className="mi-perfil-tutor__mensaje" role="status">
                {mensaje}
              </p>
            )}
          </section>
        </main>

        <Footer />
      </div>
    );
  }

  return (
    <div className="mi-perfil-tutor">
      <Header />

      <main className="mi-perfil-tutor__contenedor">
        <nav className="mi-perfil-tutor__migas" aria-label="Ruta de navegación">
          <Link to="/">Inicio</Link>
          <span>/</span>
          <span>Mi perfil de tutor</span>
        </nav>

        <header className="mi-perfil-tutor__encabezado">
          <div style={{ display: "flex", alignItems: "center", gap: "20px" }}>
            {tutor.fotoUrl ? (
              <img
                src={tutor.fotoUrl}
                alt={`${tutor.nombres} ${tutor.apellidos}`}
                style={{
                  width: "72px",
                  height: "72px",
                  borderRadius: "50%",
                  objectFit: "cover",
                  flexShrink: 0,
                }}
              />
            ) : null}

            <div>
              <p className="mi-perfil-tutor__etiqueta">
                GESTIÓN DE TUTORÍAS
              </p>
              <h1>Mi perfil de tutor</h1>
              <p>
                Administra la información que verán los estudiantes
                en tu ficha pública.
              </p>
              <p className="mi-perfil-tutor__nombre">
                Perfil de {tutor.nombres} {tutor.apellidos}
              </p>
            </div>
          </div>

          <div className="mi-perfil-tutor__navegacion">
            <Link to="/resenas-recibidas" className="mi-perfil-tutor__enlace">
              Reseñas recibidas
            </Link>

            <Link
              to={`/mis-cursos-tutor/${tutor.id}`}
              className="mi-perfil-tutor__enlace"
            >
              Gestionar mis cursos
            </Link>

            <Link
              to={`/tutores/${tutor.id}`}
              className="mi-perfil-tutor__enlace"
            >
              Ver ficha pública
            </Link>

            <Link
              to={`/disponibilidad-tutor/${tutor.id}`}
              className="mi-perfil-tutor__enlace"
            >
              Gestionar disponibilidad
            </Link>
          </div>
        </header>

        <section className="mi-perfil-tutor__panel">
          <div className="mi-perfil-tutor__estado">
            <div>
              <h2>Estado de mi perfil</h2>
              <p>
                {perfil.activo
                  ? "Tu perfil está activo y puede aparecer en el directorio."
                  : "Tu perfil está desactivado y no aparece en el directorio."}
              </p>
            </div>

            <span
              className={`mi-perfil-tutor__insignia ${
                perfil.activo ? "es-activo" : "es-inactivo"
              }`}
            >
              {perfil.activo ? "Activo" : "Inactivo"}
            </span>
          </div>

          <button
            type="button"
            className={`mi-perfil-tutor__boton ${
              perfil.activo ? "es-peligro" : "es-primario"
            }`}
            onClick={cambiarEstado}
            disabled={guardando}
          >
            {guardando
              ? "Guardando..."
              : perfil.activo
                ? "Desactivar perfil"
                : "Activar perfil"}
          </button>
        </section>

        <section className="mi-perfil-tutor__panel">
          <h2>Información de mi ficha</h2>

          <p className="mi-perfil-tutor__ayuda">
            Completa estos datos para que los estudiantes conozcan
            tu experiencia y modalidad de atención.
          </p>

          <form onSubmit={guardarFicha}>
            <div className="mi-perfil-tutor__campo">
              <label htmlFor="biografia">
                Biografía y experiencia
              </label>

              <textarea
                id="biografia"
                name="biografia"
                rows={5}
                maxLength={600}
                value={formulario.biografia}
                onChange={cambiarCampo}
                required
                disabled={guardando}
              />

              <small>
                {formulario.biografia.length}/600 caracteres
              </small>
            </div>

            <div className="mi-perfil-tutor__campo">
              <label htmlFor="modalidad">
                Modalidad de atención
              </label>

              <select
                id="modalidad"
                name="modalidad"
                value={formulario.modalidad}
                onChange={cambiarCampo}
                disabled={guardando}
              >
                <option value="presencial">Presencial</option>
                <option value="remota">Remota</option>
                <option value="ambas">Presencial y remota</option>
              </select>
            </div>

            <div className="mi-perfil-tutor__campo">
              <label htmlFor="sedePreferencia">
                Sede de preferencia
              </label>

              <input
                id="sedePreferencia"
                name="sedePreferencia"
                value={formulario.sedePreferencia}
                onChange={cambiarCampo}
                maxLength={120}
                required
                disabled={guardando}
              />
            </div>

            <button
              type="submit"
              className="mi-perfil-tutor__boton es-primario"
              disabled={guardando}
            >
              {guardando ? "Guardando..." : "Guardar ficha"}
            </button>
          </form>
        </section>

        {mensaje && (
          <p className="mi-perfil-tutor__mensaje" role="status">
            {mensaje}
          </p>
        )}

        <p className="mi-perfil-tutor__nota">
          Los cambios de tu perfil se guardan en el servidor y se
          reflejan en tu ficha de tutor.
        </p>
      </main>

      <Footer />
    </div>
  );
}

export default MiPerfilTutor;

