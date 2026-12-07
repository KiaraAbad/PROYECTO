import { Link } from 'react-router-dom';
import { useMisValoraciones } from '../../hooks/useValoraciones';
import { fechaSesion } from '../../utils/sesiones';
import AccionValoracion from './AccionValoracion';

export default function ValoracionSesion({ sesion, rol, token }) {
  const esEstudiante = rol === 'estudiante';
  const realizada = sesion.estado === 'realizada';
  const valoraciones = useMisValoraciones(token, esEstudiante && realizada);

  if (!realizada && (sesion.estado !== 'programada' || !(fechaSesion(sesion, true) <= new Date()))) return null;

  return (
    <section className="valoracion-panel" aria-label="Calificación de la tutoría">
      <h2>Calificación de la tutoría</h2>
      {!esEstudiante ? (
        <>
          <p>La calificación la registra el estudiante que recibió la tutoría.</p>
          {realizada && <Link className="valoracion-enlace" to="/resenas-recibidas">Ver reseñas recibidas</Link>}
        </>
      ) : !realizada ? (
        <p>Podrás calificar cuando el tutor cierre la sesión como realizada y registre ambas asistencias.</p>
      ) : valoraciones.error ? (
        <p role="alert">
          {valoraciones.error}{' '}
          <button type="button" className="valoracion-accion-secundaria" onClick={valoraciones.recargar}>Reintentar</button>
        </p>
      ) : (
        <AccionValoracion
          key={sesion.codigo}
          sesion={sesion}
          valoracion={valoraciones.datos?.find(item => item.sesionCodigo === sesion.codigo)}
          consultando={valoraciones.cargando}
          token={token}
          onCalificada={(creada) => valoraciones.actualizar(anteriores => [...anteriores, creada])}
        />
      )}
    </section>
  );
}
