import { Link } from 'react-router-dom';
import { puedeCalificar, rutaCalificar } from '../../utils/valoraciones';

export default function AccionValoracion({ sesion, valoracion }) {
  if (valoracion) {
    return <Link className="hu5-text-link" to="/mis-calificaciones">Calificada {valoracion.puntaje.toFixed(1)}</Link>;
  }
  if (!puedeCalificar(sesion)) return null;
  return <Link className="hu5-text-link" to={rutaCalificar(sesion.codigo)}>Calificar</Link>;
}
