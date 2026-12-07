import { useState } from 'react';
import Header from '../components/Header';
import Footer from '../components/Footer';
import EstrellasRating from '../components/EstrellasRating';
import { useAutenticacion } from '../hooks/useAutenticacion';
import { useMisValoraciones } from '../hooks/useValoraciones';
import valoracionesService, { mensajeValoraciones } from '../services/valoracionesService';
import { formatearFechaValoracion, valoracionVigente } from '../utils/valoraciones';
import '../styles/calificaciones.css';

export default function MisCalificaciones() {
  const { token } = useAutenticacion();
  const consulta = useMisValoraciones(token);
  const misReseñas = consulta.datos ?? [];
  const [cursoSeleccionado, setCursoSeleccionado] = useState('');
  const [reseñaEditando, setReseñaEditando] = useState(null);
  const [borrador, setBorrador] = useState({ puntaje: 5, comentario: '' });
  const [ocupada, setOcupada] = useState(false);
  const [error, setError] = useState('');

  const cursos = Array.from(new Map(misReseñas.map(({ sesion }) => [sesion.curso.codigo, sesion.curso])).values());
  const cursoActivo = cursos.some(curso => curso.codigo === cursoSeleccionado) ? cursoSeleccionado : '';
  const reseñasFiltradas = misReseñas.filter(
    ({ sesion }) => !cursoActivo || sesion.curso.codigo === cursoActivo
  );

  async function handleEliminar(id) {
    if (ocupada || !window.confirm('¿Quieres eliminar esta calificación?')) return;
    setOcupada(true);
    setError('');
    try {
      await valoracionesService.eliminar(id, token);
      consulta.actualizar(actuales => actuales.filter(reseña => reseña.id !== id));
      if (reseñaEditando === id) setReseñaEditando(null);
    } catch (err) {
      setError(mensajeValoraciones(err));
    } finally {
      setOcupada(false);
    }
  }

  function iniciarEdicion(reseña) {
    setError('');
    setReseñaEditando(reseña.id);
    setBorrador({ puntaje: reseña.puntaje, comentario: reseña.comentario, aspectos: reseña.aspectos });
  }

  async function guardarEdicion(event, id) {
    event.preventDefault();
    if (ocupada) return;
    setOcupada(true);
    setError('');
    try {
      const editada = await valoracionesService.editar(id, borrador, token);
      consulta.actualizar(actuales => actuales.map(reseña => reseña.id === id ? { ...reseña, ...editada } : reseña));
      setReseñaEditando(null);
    } catch (err) {
      setError(mensajeValoraciones(err));
    } finally {
      setOcupada(false);
    }
  }
  return (
    <div className="mis-calificaciones-page">
      <Header />
      <main className="main-mis-calificaciones">
        <div className="mis-calificaciones-encabezado">
          <div>
            <h1>Mis calificaciones</h1>
            <p>Puedes editarlas o eliminarlas dentro de los 7 días posteriores al cierre de la sesión.</p>
          </div>
          <label className="filtro-curso">
            <span className="sr-only">Filtrar calificaciones por curso</span>
            <select
              value={cursoActivo}
              onChange={(event) => setCursoSeleccionado(event.target.value)}
            >
              <option value="">Curso: todos</option>
              {cursos.map((curso) => (
                <option key={curso.codigo} value={curso.codigo}>{curso.nombre}</option>
              ))}
            </select>
          </label>
        </div>

        {error && <p role="alert">{error}</p>}
        {consulta.cargando ? (
          <p role="status">Cargando calificaciones…</p>
        ) : (consulta.error || !token) ? (
          <div role="alert">
            <p>{consulta.error || 'Inicia sesión nuevamente para consultar tus valoraciones.'}</p>
            {token && <button type="button" onClick={consulta.recargar}>Volver a intentar</button>}
          </div>
        ) : reseñasFiltradas.length === 0 ? (
          <p className="estado-vacio">
            No has emitido ninguna calificación todavía.
          </p>
        ) : (
          <div className="lista-reseñas">
            {reseñasFiltradas.map((reseña) => {
              const puedeEditar = valoracionVigente(reseña.editableHasta);
              const tutor = reseña.sesion.tutor;
              const editando = reseñaEditando === reseña.id;

              return (
                <article className="tarjeta-reseña-usuario" key={reseña.id}>
                  <div className="calificacion-tutor">
                    <div className="calificacion-avatar" aria-hidden="true">
                      {tutor?.fotoUrl ? (
                        <img src={tutor?.fotoUrl} alt="" className="calificacion-avatar__foto" />
                      ) : null}
                    </div>
                    <div className="calificacion-tutor__datos">
                      <h2>{tutor?.nombres} {tutor?.apellidos}</h2>
                      <p>{reseña.sesion.curso.nombre} · {formatearFechaValoracion(reseña.createdAt)}</p>
                    </div>
                    <EstrellasRating rating={reseña.puntaje} readonly />
                  </div>

                  {editando ? (
                    <form
                      className="edicion-calificacion"
                      onSubmit={(event) => guardarEdicion(event, reseña.id)}
                    >
                      <label>
                        Puntaje
                        <select
                          value={borrador.puntaje}
                          onChange={(event) =>
                            setBorrador((actual) => ({
                              ...actual,
                              puntaje: Number(event.target.value),
                            }))
                          }
                        >
                          {[5, 4, 3, 2, 1].map((puntaje) => (
                            <option key={puntaje} value={puntaje}>{puntaje} estrellas</option>
                          ))}
                        </select>
                      </label>
                      {Object.entries(borrador.aspectos).map(([aspecto, puntaje]) => (
                        <label key={aspecto}>
                          {aspecto[0].toUpperCase() + aspecto.slice(1)}
                          <input
                            type="number"
                            min={1}
                            max={5}
                            required
                            value={puntaje}
                            onChange={event => {
                              const valor = Number(event.target.value);
                              setBorrador(actual => ({
                                ...actual,
                                aspectos: { ...actual.aspectos, [aspecto]: valor },
                              }));
                            }}
                          />
                        </label>
                      ))}
                      <label>
                        Comentario
                        <textarea
                          value={borrador.comentario}
                          onChange={(event) =>
                            setBorrador((actual) => ({
                              ...actual,
                              comentario: event.target.value,
                            }))
                          }
                          maxLength={500}
                        />
                      </label>
                      <div className="acciones-edicion">
                        <button type="submit" className="btn-guardar" disabled={ocupada}>Guardar cambios</button>
                        <button
                          type="button"
                          className="btn-cancelar"
                          onClick={() => setReseñaEditando(null)}
                        >
                          Cancelar
                        </button>
                      </div>
                    </form>
                  ) : (
                    <>
                      <p className="comentario-texto">{reseña.comentario}</p>
                      <div className="acciones-reseña">
                        {puedeEditar ? (
                          <>
                            <button
                              type="button"
                              className="btn-editar" disabled={ocupada}
                              onClick={() => iniciarEdicion(reseña)}
                            >
                              Editar
                            </button>
                            <button
                              type="button"
                              className="btn-eliminar" disabled={ocupada}
                              onClick={() => handleEliminar(reseña.id)}
                            >
                              Eliminar
                            </button>
                            <span className="plazo-edicion">
                              Plazo de edición hasta el {formatearFechaValoracion(reseña.editableHasta, true)}
                            </span>
                          </>
                        ) : (
                          <span className="plazo-edicion">Plazo de edición vencido</span>
                        )}
                      </div>
                    </>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
}
