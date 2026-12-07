import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAutenticacion } from '../hooks/useAutenticacion';
import './Header.css';

function Header({ children, variante }) {
  const { usuario, rol, cambiarRol, salir } = useAutenticacion();
  const { pathname } = useLocation();
  const navegar = useNavigate();

  const rolesUsuario = Array.isArray(usuario?.rol)
    ? usuario.rol
    : [usuario?.rol].filter(Boolean);

  const esSoloCoordinador =
    Boolean(usuario) &&
    rol === 'coordinador' &&
    !rolesUsuario.includes('estudiante') &&
    !rolesUsuario.includes('tutor');

  const mostrarActivacionTutor =
    Boolean(usuario) &&
    rol === 'estudiante' &&
    !rolesUsuario.includes('tutor');

  const enDetalleSesiones = pathname === '/sesiones'
    || (pathname.startsWith('/sesiones/')
      && !['historial', 'resumen', 'guia', 'ayuda', 'pruebas']
        .includes(pathname.split('/')[2]));

  const esPublico = !usuario
    || variante === 'publico'
    || pathname === '/';

  if (children) {
    return <header className="hu5-header">{children}</header>;
  }

  let enlaces;
  if (esPublico) {
    enlaces = [
      { texto: 'Inicio', ruta: '/' },
      { texto: 'Directorio', ruta: '/tutores' },
    ];
  } else if (esSoloCoordinador) {
    enlaces = [
      { texto: 'Directorio', ruta: '/tutores' },
      { texto: 'Mi cuenta', ruta: '/mi-cuenta' },
    ];
  } else {
    enlaces = [
      { texto: 'Directorio', ruta: '/tutores' },
      ...(rol === 'tutor'
        ? [
            { texto: 'Mi perfil', ruta: '/mi-perfil-tutor' },
            { texto: 'Solicitudes', ruta: '/solicitudes' },
          ]
        : []),
      { texto: 'Mis sesiones', ruta: '/mis-sesiones' },
      { texto: 'Historial', ruta: '/sesiones/historial' },
      ...(rol === 'tutor'
        ? [{ texto: 'Resumen de horas', ruta: '/sesiones/resumen' }]
        : [{ texto: 'Mis calificaciones', ruta: '/mis-calificaciones' }]),
    ];
  }

  return (
    <header className={`app-header${esPublico ? ' app-header--publico' : ''}`}>
      <div className="app-header__izquierda">
        <Link to="/" className="app-header__logo">
          Tutorías entre pares
        </Link>

        <nav className="app-header__nav" aria-label="Navegación principal">
          {enlaces.map((enlace) => {
            const activo =
              (enlace.ruta === '/mis-sesiones' && enDetalleSesiones)
              || pathname === enlace.ruta
              || (enlace.ruta !== '/'
                && pathname.startsWith(`${enlace.ruta}/`));

            return (
              <Link
                key={enlace.ruta}
                to={enlace.ruta}
                className={`app-header__link${activo ? ' app-header__link--activo' : ''}`}
                aria-current={activo ? 'page' : undefined}
              >
                {enlace.texto}
              </Link>
            );
          })}

          {mostrarActivacionTutor && (
            <Link
              to="/mi-perfil-tutor"
              className="app-header__btn-registro"
            >
              Conviértete en tutor
            </Link>
          )}

          {esPublico && (
            <a href="/#como-funciona" className="app-header__link">
              Cómo funciona
            </a>
          )}
        </nav>
      </div>

      {!usuario ? (
        <div className="app-header__acciones-publicas">
          <Link to="/login" className="app-header__btn-login">
            Iniciar sesión
          </Link>

          <Link to="/registro" className="app-header__btn-registro">
            Crear cuenta
          </Link>

          <Link to="/mis-sesiones" className="app-header__link">
            Mis sesiones
          </Link>
        </div>
      ) : (
        <div className="app-header__derecha">
          {!esSoloCoordinador && (
            <div
              className="app-header__rol-switch"
              role="group"
              aria-label="Cambio de rol"
            >
              {['estudiante', 'tutor'].map((opcion) => (
                <button
                  key={opcion}
                  type="button"
                  aria-pressed={rol === opcion}
                  disabled={!rolesUsuario.includes(opcion)}
                  className={`app-header__rol-btn${rol === opcion ? ' app-header__rol-btn--activo' : ''}${rol === opcion && opcion === 'tutor' ? ' app-header__rol-btn--tutor' : ''}`}
                  onClick={() => cambiarRol(opcion)}
                >
                  {opcion === 'tutor' ? 'Tutor' : 'Estudiante'}
                </button>
              ))}
            </div>
          )}

          <Link
            to="/mi-cuenta"
            className="app-header__perfil"
            title="Ir a mi cuenta"
            style={{ textDecoration: 'none', color: 'inherit' }}
          >
            {usuario.fotoUrl ? (
              <img
                src={usuario.fotoUrl}
                alt="Mi perfil"
                className="app-header__avatar"
                referrerPolicy="no-referrer"
                style={{ objectFit: 'cover' }}
              />
            ) : (
              <div
                className="app-header__avatar"
                aria-hidden="true"
              >
                {usuario.nombres[0]}{usuario.apellidos[0]}
              </div>
            )}

            <span className="app-header__usuario-nombre">
              {usuario.nombres.split(' ')[0]}{' '}
              {usuario.apellidos.split(' ')[0]}
            </span>
          </Link>

          <button
            type="button"
            className="app-header__btn-login"
            onClick={async () => {
              await salir();
              navegar('/login', { replace: true });
            }}
          >
            Cerrar sesión
          </button>
        </div>
      )}
    </header>
  );
}

export default Header;
