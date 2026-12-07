import { useState } from "react";
import Modal from "./Modal";
import { useDisponibilidadTutor } from "../hooks/useTutores";
import { capitalizar, formatearFechaLarga, sumarMinutos, aMinutos } from "../utils/reglasSesion";
import "../styles/sesiones-comun.css";
import "./ModalProponerHorario.css";

function ModalProponerHorario({ sesion, rol, sesionesTutor, onProponer, onCerrar }) {
  const [semanaIndice, setSemanaIndice] = useState(0);
  const [elegido, setElegido] = useState(null);
  const [mensaje, setMensaje] = useState("");
  const [error, setError] = useState("");

  const {
    disponibilidad,
    cargando: cargandoDisponibilidad,
    error: errorDisponibilidad,
  } = useDisponibilidadTutor(sesion.tutorId, semanaIndice, true);

  const esReprogramacion = sesion.estado === "programada";
  const contraparte = rol === "tutor" ? sesion.estudiante : sesion.tutor;
  const duracion = aMinutos(sesion.horaFin) - aMinutos(sesion.horaInicio);

  const dias = disponibilidad?.dias ?? [];
  const horas = disponibilidad?.horas ?? [];
  const bloques = disponibilidad?.bloques ?? [];
  const mapaBloques = new Map(
    bloques.map((bloque) => [`${bloque.fecha}|${bloque.horaInicio}`, bloque])
  );

  function estadoDeCelda(hora, dia) {
    if (sesion.fecha === dia.fechaISO && sesion.horaInicio === hora) return "solicitado";
    if (elegido && elegido.fecha === dia.fechaISO && elegido.horaInicio === hora) return "propuesto";

    const bloque = mapaBloques.get(`${dia.fechaISO}|${hora}`);
    if (!bloque || bloque.estado === null || bloque.estado === "no-disponible" || bloque.vencido) {
      return "no-disponible";
    }

    const ocupadoPorSesion = sesionesTutor.some(
      (otra) =>
        otra.codigo !== sesion.codigo &&
        ["programada", "horario-propuesto"].includes(otra.estado) &&
        otra.fecha === dia.fechaISO &&
        aMinutos(hora) < aMinutos(otra.horaFin) &&
        aMinutos(otra.horaInicio) < aMinutos(hora) + duracion
    );
    if (ocupadoPorSesion || bloque.estado === "ocupado") return "ocupado";

    return "libre";
  }

  function elegir(hora, dia) {
    setElegido({
      fecha: dia.fechaISO,
      horaInicio: hora,
      horaFin: sumarMinutos(hora, duracion),
    });
    setError("");
  }

  async function enviar() {
    if (!elegido) {
      setError("Elige un bloque libre de la grilla.");
      return;
    }
    const resultado = await onProponer(elegido, mensaje);
    if (resultado.ok) {
      onCerrar();
    } else {
      setError(resultado.error.mensaje);
    }
  }

  const etiquetas = {
    solicitado: "Solicitado",
    propuesto: "Propuesto",
    libre: "",
    ocupado: "",
    "no-disponible": "",
  };

  return (
    <Modal
      titulo={esReprogramacion ? "Reprogramar sesión" : "Proponer otro horario"}
      subtitulo={`${contraparte.nombreCompleto} · ${sesion.curso.codigo} ${sesion.curso.nombre}`}
      tamano="ancho"
      onCerrar={onCerrar}
    >
      <div className="proponer-horario">
        <div>
          <p className="proponer-horario__etiqueta">
            {esReprogramacion ? "Horario actual" : "Bloque solicitado"}
          </p>
          <div className="proponer-horario__bloque">
            <p className="proponer-horario__bloque-dia">{capitalizar(formatearFechaLarga(sesion.fecha))}</p>
            <p className="proponer-horario__bloque-hora">
              {sesion.horaInicio} a {sesion.horaFin} · {sesion.modalidad}
            </p>
            <p className="proponer-horario__bloque-tema">Tema: «{sesion.tema}»</p>
          </div>

          <label className="proponer-horario__etiqueta" htmlFor="mensaje-propuesta">
            Mensaje al {rol === "tutor" ? "estudiante" : "tutor"} (opcional)
          </label>
          <textarea
            id="mensaje-propuesta"
            className="modal-campo__control"
            rows="4"
            maxLength="200"
            placeholder="Ej. Ese día tengo laboratorio hasta las 18:00. ¿Te sirve el martes a la misma hora?"
            value={mensaje}
            onChange={(e) => setMensaje(e.target.value)}
          />

          <p
            className={`proponer-horario__nuevo proponer-horario__nuevo--separado ${
              elegido ? "" : "proponer-horario__nuevo--vacio"
            }`}
          >
            {elegido
              ? `Nuevo bloque: ${formatearFechaLarga(elegido.fecha)}, ${elegido.horaInicio} a ${elegido.horaFin}`
              : "Elige un bloque libre en la grilla."}
          </p>
        </div>

        <div>
          <div className="proponer-horario__cabecera-semana">
            <p className="proponer-horario__etiqueta">
              {rol === "tutor"
                ? "Elige el reemplazo en tu disponibilidad"
                : "Elige el reemplazo en la disponibilidad del tutor"}
            </p>
            <div className="proponer-horario__controles-semana">
              <button
                type="button"
                className="sesion-btn sesion-btn--contorno sesion-btn--chico"
                disabled={semanaIndice <= 0}
                onClick={() => setSemanaIndice((actual) => Math.max(0, actual - 1))}
              >
                Semana anterior
              </button>
              <button
                type="button"
                className="sesion-btn sesion-btn--contorno sesion-btn--chico"
                onClick={() => setSemanaIndice((actual) => actual + 1)}
              >
                Semana siguiente
              </button>
            </div>
          </div>

          {disponibilidad?.rango && (
            <p className="proponer-horario__rango">{disponibilidad.rango}</p>
          )}

          {cargandoDisponibilidad ? (
            <p role="status">Cargando disponibilidad del tutor...</p>
          ) : errorDisponibilidad ? (
            <p className="modal-campo__error" role="alert">
              {errorDisponibilidad}
            </p>
          ) : !disponibilidad?.tieneHorariosRegistrados ? (
            <p>El tutor aún no tiene horarios recurrentes disponibles.</p>
          ) : (
            <div className="grilla-reemplazo" role="group" aria-label="Disponibilidad de la semana">
              <span />
              {dias.map((dia) => (
                <span key={dia.fechaISO} className="grilla-reemplazo__dia">
                  {dia.etiqueta} {dia.fechaNum}
                </span>
              ))}

              {horas.map((fila) => (
                <GrillaFila
                  key={fila.hora}
                  hora={fila.hora}
                  celdas={dias.map((dia) => ({ dia, estado: estadoDeCelda(fila.hora, dia) }))}
                  etiquetas={etiquetas}
                  onElegir={elegir}
                />
              ))}
            </div>
          )}

          <div className="grilla-reemplazo__leyenda">
            <span className="grilla-reemplazo__leyenda-item">
              <span className="grilla-reemplazo__muestra grilla-reemplazo__muestra--libre" /> Libre
            </span>
            <span className="grilla-reemplazo__leyenda-item">
              <span className="grilla-reemplazo__muestra grilla-reemplazo__muestra--ocupado" /> Ocupado
            </span>
            <span className="grilla-reemplazo__leyenda-item">
              <span className="grilla-reemplazo__muestra grilla-reemplazo__muestra--propuesto" /> Propuesto
            </span>
          </div>

          {error && (
            <p className="modal-campo__error proponer-horario__error" role="alert">
              {error}
            </p>
          )}

          <div className="modal__acciones">
            <button type="button" className="sesion-btn sesion-btn--texto" onClick={onCerrar}>
              Cancelar
            </button>
            <button type="button" className="sesion-btn sesion-btn--primario" onClick={enviar}>
              Enviar propuesta
            </button>
          </div>
        </div>
      </div>
    </Modal>
  );
}

function GrillaFila({ hora, celdas, etiquetas, onElegir }) {
  return (
    <>
      <span className="grilla-reemplazo__hora">{hora}</span>
      {celdas.map(({ dia, estado }) => {
        const clase = `grilla-reemplazo__celda grilla-reemplazo__celda--${estado}`;
        if (estado === "libre" || estado === "propuesto") {
          return (
            <button
              key={dia.fechaISO}
              type="button"
              className={clase}
              aria-label={`${dia.etiqueta} ${dia.fechaNum} ${hora}: ${estado}`}
              onClick={() => onElegir(hora, dia)}
            >
              {etiquetas[estado]}
            </button>
          );
        }
        return (
          <div key={dia.fechaISO} className={clase}>
            {etiquetas[estado] && (
              <span className="grilla-reemplazo__texto-celda">{etiquetas[estado]}</span>
            )}
          </div>
        );
      })}
    </>
  );
}

export default ModalProponerHorario;
