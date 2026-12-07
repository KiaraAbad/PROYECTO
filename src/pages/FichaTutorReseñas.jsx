import { useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import Header from '../components/Header';
import Footer from '../components/Footer';
import EstrellasRating from '../components/EstrellasRating';
import { useAutenticacion } from '../hooks/useAutenticacion';
import { useConsultaValoraciones } from '../hooks/useValoraciones';
import { rutasValoraciones } from '../services/valoracionesService';
import { formatearFechaValoracion } from '../utils/valoraciones';
import '../styles/ficha-resenas.css';

export default function FichaTutorReseñas({ propias = false }) {
  const { id } = useParams();
  const { token } = useAutenticacion();
  const [parametros, setParametros] = useSearchParams();
  const filtroCurso = parametros.get('curso') ?? '';
  const [filtroPuntaje, setFiltroPuntaje] = useState('');
  const resumen = useConsultaValoraciones(
    propias ? rutasValoraciones.recibidas : rutasValoraciones.resenas(id),
    propias ? token : undefined,
  );
  const directorio = filtroCurso ? `/tutores?${new URLSearchParams({ curso: filtroCurso })}` : '/tutores';

  if (!resumen.datos) {
    return (
      <div className="ficha-resenas-page">
        <Header />
        <main className="ficha-resenas">
          {resumen.cargando ? (
            <p className="ficha-resenas__estado" role="status">Cargando reseñas del tutor…</p>
          ) : (
            <>
              <h1>{resumen.codigoError === 404 ? 'No se encontró al tutor' : 'No se pudieron cargar las reseñas'}</h1>
              {resumen.codigoError !== 404 && (
                <>
                  <p role="alert">{resumen.error}</p>
                  <button type="button" onClick={resumen.recargar}>Volver a intentar</button>
                </>
              )}
              {propias
                ? <Link to="/mi-perfil-tutor">Volver a mi perfil</Link>
                : <Link to={directorio}>Volver al directorio</Link>}
            </>
          )}
        </main>
        <Footer />
      </div>
    );
  }

  const { tutor: perfil, promedio, totalResenas, distribucion, aspectos, resenas } = resumen.datos;
  const tutor = perfil.usuario;
  const nombreCompleto = `${tutor.nombres} ${tutor.apellidos}`;
  const cursos = perfil.cursos.map(curso => curso.codigo);
  const cursosParaFiltrar = new Map(
    [...perfil.cursos, ...resenas.map(reseña => reseña.sesion.curso)].map(curso => [curso.codigo, curso.nombre]),
  );
  const comentarios = resenas.filter(reseña => (
    (!filtroCurso || reseña.sesion.curso.codigo === filtroCurso)
    && (!filtroPuntaje || reseña.puntaje === Number(filtroPuntaje))
  ));

  function cambiarCurso(evento) {
    const codigo = evento.target.value;
    const nuevos = new URLSearchParams(parametros);
    if (codigo) nuevos.set('curso', codigo);
    else nuevos.delete('curso');
    setParametros(nuevos, { replace: true });
  }

  return (
    <div className="ficha-resenas-page">
      <Header />
      <main className="ficha-resenas">
        <nav className="ficha-resenas__breadcrumb" aria-label="Ruta de navegación">
          {propias ? <Link to="/mi-perfil-tutor">Mi perfil de tutor</Link> : (
            <>
              <Link to={directorio}>Directorio</Link>
              <span aria-hidden="true">›</span>
              <Link to={`/tutores/${id}`}>{nombreCompleto}</Link>
            </>
          )}
          <span aria-hidden="true">›</span>
          <span>Reseñas</span>
        </nav>

        <section className="ficha-resenas__perfil">
          <div className="ficha-resenas__avatar">
            {tutor.fotoUrl || perfil.fotoUrl ? (
              <img src={tutor.fotoUrl || perfil.fotoUrl} alt={nombreCompleto} />
            ) : null}
          </div>
          <div className="ficha-resenas__datos-tutor">
            <h1>{propias ? 'Reseñas recibidas' : nombreCompleto}</h1>
            <p>
              {[tutor.carrera, tutor.ciclo ? `${tutor.ciclo}.° ciclo` : null, ...cursos]
                .filter(Boolean)
                .join(' · ')}
            </p>
          </div>
          {!propias && (
            <Link className="ficha-resenas__solicitar" to={`/tutores/${id}`}>
              Solicitar sesión
            </Link>
          )}
        </section>

        <section className="ficha-resenas__contenido" aria-label="Calificación y comentarios">
          <aside className="ficha-resenas__resumen">
            <div className="ficha-resenas__calificacion">
              <div className="ficha-resenas__promedio">
                <span>Promedio general</span>
                <strong>{promedio.toFixed(1)}</strong>
                <EstrellasRating rating={Math.round(promedio)} readonly />
                <span>{totalResenas} {totalResenas === 1 ? 'reseña' : 'reseñas'}</span>
              </div>

              <div className="ficha-resenas__distribucion" aria-label="Distribución de puntajes">
                {[5, 4, 3, 2, 1].map((puntaje) => (
                  <div className="ficha-resenas__fila-puntaje" key={puntaje}>
                    <span>{puntaje}</span>
                    <div
                      className="ficha-resenas__barra"
                      role="img"
                      aria-label={`${distribucion[puntaje]} reseñas con ${puntaje} estrellas`}
                    >
                      <span
                        style={{
                          width: `${totalResenas ? (distribucion[puntaje] / totalResenas) * 100 : 0}%`,
                        }}
                      />
                    </div>
                    <span>{distribucion[puntaje]}</span>
                  </div>
                ))}
              </div>
            </div>

            {totalResenas > 0 && (
              <dl className="ficha-resenas__aspectos">
                {Object.entries(aspectos).map(([nombre, promedioAspecto]) => (
                  <div key={nombre}>
                    <dt>{nombre.charAt(0).toUpperCase() + nombre.slice(1)}</dt>
                    <dd>{promedioAspecto.toFixed(1)}</dd>
                  </div>
                ))}
              </dl>
            )}
          </aside>

          <section className="ficha-resenas__comentarios">
            <div className="ficha-resenas__comentarios-encabezado">
              <h2>Reseñas</h2>
              <label className="ficha-resenas__filtro">
                <span className="sr-only">Filtrar reseñas por curso</span>
                <select value={filtroCurso} onChange={cambiarCurso}>
                  <option value="">Todos los cursos</option>
                  {filtroCurso && !cursosParaFiltrar.has(filtroCurso) && <option value={filtroCurso}>{filtroCurso}</option>}
                  {[...cursosParaFiltrar].map(([codigo, nombre]) => (
                    <option key={codigo} value={codigo}>{codigo} {nombre}</option>
                  ))}
                </select>
              </label>
              <label className="ficha-resenas__filtro">
                <span className="sr-only">Filtrar comentarios por puntaje</span>
                <select
                  value={filtroPuntaje}
                  onChange={(event) => setFiltroPuntaje(event.target.value)}
                >
                  <option value="">Puntaje: todos</option>
                  {[5, 4, 3, 2, 1].map((puntaje) => (
                    <option key={puntaje} value={puntaje}>
                      {puntaje} estrellas
                    </option>
                  ))}
                </select>
              </label>
            </div>

            {comentarios.length ? (
              <div className="ficha-resenas__lista">
                {comentarios.map((comentario) => (
                  <article className="ficha-resenas__comentario" key={comentario.id}>
                    <div className="ficha-resenas__comentario-cabecera">
                      <div>
                        <h3>{comentario.autor.nombres} {comentario.autor.apellidos}</h3>
                        <p>{comentario.sesion.curso.nombre} · {formatearFechaValoracion(comentario.createdAt)}</p>
                      </div>
                      <EstrellasRating rating={comentario.puntaje} readonly />
                    </div>
                    {comentario.comentario && <p className="ficha-resenas__texto">{comentario.comentario}</p>}
                  </article>
                ))}
              </div>
            ) : (
              <p className="ficha-resenas__estado">
                {filtroPuntaje || filtroCurso
                  ? 'No hay reseñas para los filtros seleccionados.'
                  : 'Aún no hay reseñas para este tutor.'}
              </p>
            )}

          </section>
        </section>
      </main>
      <Footer />
    </div>
  );
}
