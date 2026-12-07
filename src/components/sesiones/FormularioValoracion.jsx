import { useEffect, useId, useRef, useState } from 'react';
import valoracionesService, { mensajeValoraciones } from '../../services/valoracionesService';
import { formatearFechaValoracion, puedeCalificar } from '../../utils/valoraciones';
import '../../styles/calificaciones.css';

const CALIFICACIONES = [1, 2, 3, 4, 5];
const ASPECTOS = {
  claridad: 'Claridad',
  puntualidad: 'Puntualidad',
  dominio: 'Dominio del tema',
};

function Estrellas({ nombre, etiqueta, valor, onChange }) {
  return (
    <div className="valoracion-puntaje" role="group" aria-label={etiqueta}>
      {CALIFICACIONES.map((numero) => (
        <label key={numero} className={numero <= valor ? 'valoracion-estrella activa' : 'valoracion-estrella'}>
          <input
            type="radio"
            name={nombre}
            aria-label={`${etiqueta}, ${numero} de 5`}
            checked={valor === numero}
            onChange={() => onChange(numero)}
          />
          <span aria-hidden="true">★</span>
        </label>
      ))}
    </div>
  );
}

export default function FormularioValoracion({ sesion, token, onCalificada, onCancelar }) {
  const id = useId();
  const dialogo = useRef(null);
  const [puntaje, setPuntaje] = useState(5);
  const [aspectos, setAspectos] = useState({ claridad: 5, puntualidad: 5, dominio: 5 });
  const [comentario, setComentario] = useState('');
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const elemento = dialogo.current;
    if (!elemento) return;
    const focoAnterior = document.activeElement;
    elemento.showModal();
    return () => {
      elemento.close();
      focoAnterior?.focus();
    };
  }, []);

  async function enviar(evento) {
    evento.preventDefault();
    if (guardando) return;
    if (!puedeCalificar(sesion)) {
      setError('Venció el plazo para calificar esta sesión.');
      return;
    }
    setGuardando(true);
    setError('');
    try {
      const creada = await valoracionesService.crear({
        sesionCodigo: sesion.codigo,
        puntaje,
        aspectos,
        comentario: comentario.trim(),
      }, token);
      onCalificada(creada);
    } catch (err) {
      setError(mensajeValoraciones(err));
    } finally {
      setGuardando(false);
    }
  }

  const formulario = (
    <form className="valoracion-formulario" onSubmit={enviar} aria-busy={guardando}>
      <div className="valoracion-sesion">
        <strong>{sesion.tutor?.nombres} {sesion.tutor?.apellidos}</strong>
        <span>{sesion.curso.nombre} · {formatearFechaValoracion(`${sesion.fecha}T12:00:00-05:00`)} · {sesion.horaInicio} a {sesion.horaFin}</span>
      </div>
      {error && <p role="alert">{error}</p>}
      <fieldset disabled={guardando}>
        <div className="valoracion-general">
          <strong>Puntaje general</strong>
          <Estrellas nombre={`${id}-general`} etiqueta="Puntaje general" valor={puntaje} onChange={setPuntaje} />
          <span>{puntaje} de 5</span>
        </div>
        {Object.entries(ASPECTOS).map(([aspecto, etiqueta]) => (
          <div className="valoracion-aspecto" key={aspecto}>
            <span>{etiqueta}</span>
            <Estrellas
              nombre={`${id}-${aspecto}`}
              etiqueta={etiqueta}
              valor={aspectos[aspecto]}
              onChange={(valor) => setAspectos((anterior) => ({ ...anterior, [aspecto]: valor }))}
            />
          </div>
        ))}
        <label htmlFor={`${id}-comentario`}>Comentario (opcional)</label>
        <textarea id={`${id}-comentario`} rows={3} maxLength={500} value={comentario} onChange={(evento) => setComentario(evento.target.value)} />
        <small>Tu comentario será visible en la ficha del tutor con tu nombre.</small>
      </fieldset>
      <div className="valoracion-acciones">
        {onCancelar && <button type="button" className="valoracion-accion-secundaria" disabled={guardando} onClick={onCancelar}>Más tarde</button>}
        <button type="submit" className="valoracion-boton" disabled={guardando}>
          {guardando ? 'Enviando…' : 'Enviar calificación'}
        </button>
      </div>
    </form>
  );

  if (!onCancelar) return formulario;

  return (
    <dialog
      ref={dialogo}
      className="valoracion-dialogo"
      aria-labelledby={`${id}-titulo`}
      onCancel={(evento) => {
        evento.preventDefault();
        if (!guardando) onCancelar();
      }}
    >
      <header>
        <h2 id={`${id}-titulo`}>Califica tu sesión</h2>
        <button type="button" className="valoracion-accion-secundaria" aria-label="Cerrar" disabled={guardando} onClick={onCancelar} autoFocus>×</button>
      </header>
      {formulario}
    </dialog>
  );
}
