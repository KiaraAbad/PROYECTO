import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import Header from '../components/Header';
import Footer from '../components/Footer';
import { useCierreSesiones } from '../hooks/useCierreSesiones';
import { useMisValoraciones } from '../hooks/useValoraciones';
import valoracionesService, { mensajeValoraciones } from '../services/valoracionesService';
import { puedeCalificar } from '../utils/valoraciones';
import '../styles/calificaciones.css';

export default function CalificarSesion() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const codigo = params.get('codigo');
  const cierres = useCierreSesiones();
  const consulta = useMisValoraciones(cierres.token, Boolean(codigo));
  const sesion = codigo ? cierres.obtenerSesion(codigo) : null;
  const yaCalificada = consulta.datos?.some(valoracion => valoracion.sesionCodigo === codigo);
  const cargando = codigo && (cierres.cargando || consulta.cargando);
  const errorConsulta = codigo && (cierres.error || consulta.error);
  const disponible = !cargando && !errorConsulta && !yaCalificada && puedeCalificar(sesion);

  const [puntajeGeneral, setPuntajeGeneral] = useState(5);
  const [claridad, setClaridad] = useState(5);
  const [puntualidad, setPuntualidad] = useState(5);
  const [dominio, setDominio] = useState(5);
  const [comentario, setComentario] = useState('');
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!disponible || guardando) return;
    setGuardando(true);
    setError('');
    try {
      await valoracionesService.crear({
        sesionCodigo: codigo,
        puntaje: puntajeGeneral,
        aspectos: { claridad, puntualidad, dominio },
        comentario: comentario.trim(),
      }, cierres.token);
      navigate('/mis-calificaciones', { replace: true });
    } catch (err) {
      setError(mensajeValoraciones(err));
    } finally {
      setGuardando(false);
    }
  };

  return (
    <>
      <Header />
      <main className="main-calificacion">
        <section className="contenedor-formulario-calificacion">
          <h1>Califica tu sesión de tutoría</h1>
          {cargando && <p role="status">Cargando la sesión…</p>}
          {errorConsulta && (
            <div role="alert">
              <p>{errorConsulta}</p>
              <button type="button" onClick={cierres.error ? cierres.recargar : consulta.recargar}>Volver a intentar</button>
            </div>
          )}
          {yaCalificada && <p>Ya calificaste esta sesión. <Link to="/mis-calificaciones">Ver mis calificaciones</Link></p>}
          {!disponible && !cargando && !errorConsulta && !yaCalificada && (
            <p>Elige una sesión realizada que aún esté dentro del plazo para calificar.</p>
          )}
          {!disponible && <Link to="/sesiones/historial">Ir al historial de sesiones</Link>}
          {disponible && (
            <form onSubmit={handleSubmit} className="formulario-reseña" aria-busy={guardando}>
              <p>{sesion.curso.nombre} · {sesion.tutor?.nombres} {sesion.tutor?.apellidos}</p>
              {error && <p role="alert">{error}</p>}

              <div className="campo">
                <label htmlFor="puntajeGeneral">Puntaje General (1 a 5):</label>
                <select
                  id="puntajeGeneral"
                  value={puntajeGeneral}
                  onChange={(e) => setPuntajeGeneral(Number(e.target.value))}
                >
                  <option value={5}>⭐⭐⭐⭐⭐ (5 - Excelente)</option>
                  <option value={4}>⭐⭐⭐⭐ (4 - Muy bueno)</option>
                  <option value={3}>⭐⭐⭐ (3 - Bueno)</option>
                  <option value={2}>⭐⭐ (2 - Regular)</option>
                  <option value={1}>⭐ (1 - Malo)</option>
                </select>
              </div>

              <fieldset className="aspectos-fieldset">
                <legend>Calificación por aspectos</legend>

                <div className="campo-aspecto">
                  <label htmlFor="claridad">Claridad en la explicación:</label>
                  <input
                    id="claridad" type="number" min="1" max="5" required
                    value={claridad}
                    onChange={(e) => setClaridad(Number(e.target.value))}
                  />
                </div>

                <div className="campo-aspecto">
                  <label htmlFor="puntualidad">Puntualidad:</label>
                  <input
                    id="puntualidad" type="number" min="1" max="5" required
                    value={puntualidad}
                    onChange={(e) => setPuntualidad(Number(e.target.value))}
                  />
                </div>

                <div className="campo-aspecto">
                  <label htmlFor="dominio">Dominio del tema:</label>
                  <input
                    id="dominio" type="number" min="1" max="5" required
                    value={dominio}
                    onChange={(e) => setDominio(Number(e.target.value))}
                  />
                </div>
              </fieldset>

              <div className="campo">
                <label htmlFor="comentario">Comentario (opcional)</label>
                <textarea
                  id="comentario"
                  rows="4"
                  placeholder="Escribe detalles sobre cómo te ayudó el tutor..."
                  value={comentario}
                  onChange={(e) => setComentario(e.target.value)}
                  maxLength={500}
                />
              </div>

              <button type="submit" className="boton-principal" disabled={guardando}>
                {guardando ? 'Enviando…' : 'Enviar calificación'}
              </button>
            </form>
          )}
        </section>
      </main>
      <Footer />
    </>
  );
}
