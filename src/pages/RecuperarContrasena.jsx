
import { useState } from 'react';
import { Link } from 'react-router-dom';
import Header from '../components/Header';
import Footer from '../components/Footer';
import api from '../services/api';
import '../styles/cuenta.css';

export default function RecuperarContrasena() {

  const [correo, setCorreo] = useState('');
  const [mensaje, setMensaje] = useState('');
  const [error, setError] = useState('');
  const [enviando, setEnviando] = useState(false);

  async function enviar(evento) {

    evento.preventDefault();

    setError('');
    setMensaje('');
    setEnviando(true);

    try {

      const respuesta = await api.post(
        '/auth/recuperar',
        { correo }
      );

      setMensaje(respuesta.mensaje);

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

          <h1>Recuperar contraseña</h1>

          <p>
            Ingresa tu correo institucional para solicitar
            un enlace de recuperación.
          </p>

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

          <form onSubmit={enviar}>

            <div className="mi-cuenta-campo">

              <label htmlFor="correo">
                Correo institucional
              </label>

              <input
                id="correo"
                type="email"
                value={correo}
                onChange={e => setCorreo(e.target.value)}
                placeholder="usuario@aloe.ulima.edu.pe"
                required
              />

            </div>

            <div className="mi-cuenta-acciones">

              <button
                type="submit"
                className="mi-cuenta-boton"
                disabled={enviando}
              >
                {enviando
                  ? 'Enviando...'
                  : 'Solicitar recuperación'}
              </button>

            </div>

          </form>

          <Link to="/login">
            Volver a iniciar sesión
          </Link>

        </section>

      </main>

      <Footer />
    </>
  );
}
