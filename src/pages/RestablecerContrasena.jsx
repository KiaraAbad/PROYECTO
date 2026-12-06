
import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import Header from '../components/Header';
import Footer from '../components/Footer';
import api from '../services/api';
import '../styles/cuenta.css';

export default function RestablecerContrasena() {

  const [parametros] = useSearchParams();
  const token = parametros.get('token');

  const [nueva, setNueva] = useState('');
  const [confirmacion, setConfirmacion] = useState('');
  const [mensaje, setMensaje] = useState('');
  const [error, setError] = useState('');
  const [enviando, setEnviando] = useState(false);

  async function enviar(evento) {

    evento.preventDefault();

    setError('');

    if (nueva !== confirmacion) {

      setError('Las contraseñas no coinciden.');
      return;

    }

    if (
      nueva.length < 8 ||
      new TextEncoder().encode(nueva).length > 72
    ) {

      setError(
        'Usa al menos 8 caracteres y un máximo de 72 bytes.'
      );

      return;
    }

    setEnviando(true);

    try {

      const respuesta = await api.post(
        '/auth/restablecer',
        {
          token,
          nueva,
          confirmacion
        }
      );

      setMensaje(respuesta.mensaje);
      setNueva('');
      setConfirmacion('');

    } catch (error) {

      setError(error.message);

    } finally {

      setEnviando(false);

    }
  }

  return (
    <>
      <Header />

      <main className="mi-cuenta">

        <section
          className="mi-cuenta-tarjeta"
          style={{ maxWidth: 480, margin: '40px auto' }}
        >

          <h1>Nueva contraseña</h1>

          {!token && (
            <p className="cuenta-error">
              El enlace de recuperación no es válido.
            </p>
          )}

          {error && (
            <p className="cuenta-error" role="alert">
              {error}
            </p>
          )}

          {mensaje && (
            <p className="cuenta-exito" role="status">
              {mensaje}
            </p>
          )}

          {token && !mensaje && (

            <form onSubmit={enviar}>

              <div className="mi-cuenta-campo">

                <label htmlFor="nueva">
                  Nueva contraseña
                </label>

                <input
                  id="nueva"
                  type="password"
                  value={nueva}
                  autoComplete="new-password"
                  onChange={e => setNueva(e.target.value)}
                  minLength={8}
                  required
                />

              </div>

              <br />

              <div className="mi-cuenta-campo">

                <label htmlFor="confirmacion">
                  Confirmar contraseña
                </label>

                <input
                  id="confirmacion"
                  type="password"
                  autoComplete="new-password"
                  value={confirmacion}
                  onChange={e =>
                    setConfirmacion(e.target.value)
                  }
                  required
                />

              </div>

              <div className="mi-cuenta-acciones">

                <button
                  className="mi-cuenta-boton"
                  type="submit"
                  disabled={enviando}
                >
                  {enviando
                    ? 'Guardando...'
                    : 'Guardar contraseña'}
                </button>

              </div>

            </form>

          )}

          <Link to="/login">
            Volver a iniciar sesión
          </Link>

        </section>

      </main>

      <Footer />
    </>
  );
}
