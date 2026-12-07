import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import Header from '../components/Header';
import Footer from '../components/Footer';
import FormularioValoracion from '../components/sesiones/FormularioValoracion';
import { useCierreSesiones } from '../hooks/useCierreSesiones';
import { useMisValoraciones } from '../hooks/useValoraciones';
import { motivoParaNoCalificar } from '../utils/valoraciones';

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
  const motivo = sesion ? motivoParaNoCalificar(sesion) : 'Elige una tutoría realizada desde el historial.';
  const disponible = !cargando && !errorConsulta && !yaCalificada && !motivo;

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
          {motivo && !cargando && !errorConsulta && !yaCalificada && <p>{motivo}</p>}
          {!disponible && <Link to="/sesiones/historial">Ir al historial de sesiones</Link>}
          {disponible && (
            <FormularioValoracion
              key={sesion.codigo}
              sesion={sesion}
              token={cierres.token}
              onCalificada={() => navigate('/mis-calificaciones', { replace: true })}
            />
          )}
        </section>
      </main>
      <Footer />
    </>
  );
}
