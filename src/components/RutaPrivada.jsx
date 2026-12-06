
import {
  Navigate,
  Outlet,
  useLocation,
  Link
} from 'react-router-dom';

import { useAutenticacion } from '../hooks/useAutenticacion';
import { rutaMisSesiones } from '../utils/autenticacion';
import Header from './Header';

export default function RutaPrivada({
  roles,
  integrada = false
}) {

  const { usuario, rol, cargando } = useAutenticacion();

  const ubicacion = useLocation();

  // Espera mientras se consulta la identidad.
  if (cargando) {
    return <p>Verificando sesión...</p>;
  }

  // Si no inicio sesion, redirige al login.
  if (!usuario) {
    return (
      <Navigate
        to="/login"
        replace
        state={{
          desde: ubicacion.pathname + ubicacion.search
        }}
      />
    );
  }

  // Comprueba el rol activo.
  if (roles && !roles.includes(rol)) {
    return (
      <>
        {!integrada && <Header />}

        <section className="acceso-denegado">
          <h1>Acceso denegado</h1>

          <p>
            Tu rol activo no permite abrir esta pantalla.
          </p>

          <Link to={rutaMisSesiones(rol)}>
            Volver a mis sesiones
          </Link>
        </section>
      </>
    );
  }

  return <Outlet />;
}
