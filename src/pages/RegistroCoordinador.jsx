
import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import Header from '../components/Header';
import Footer from '../components/Footer';
import api from '../services/api';
import '../styles/cuenta.css';

export default function RegistroCoordinador() {

  const [parametros] = useSearchParams();

  const token = parametros.get('token');
  const correo = parametros.get('correo') || '';

  const [datos, setDatos] = useState({
    nombres: '',
    apellidos: '',
    contrasena: '',
    confirmacion: ''
  });

  const [mensaje, setMensaje] = useState('');
  const [error, setError] = useState('');
  const [enviando, setEnviando] = useState(false);

  function cambiar(evento) {

    const { name, value } = evento.target;

    setDatos(anterior => ({
      ...anterior,
      [name]: value
    }));
  }

  async function registrar(evento) {

    evento.preventDefault();
    setError('');

    if (datos.contrasena !== datos.confirmacion) {
      setError('Las contraseñas no coinciden.');
      return;
    }

    if (
      datos.contrasena.length < 8 ||
      new TextEncoder().encode(datos.contrasena).length > 72
    ) {
      setError(
        'Usa al menos 8 caracteres y un máximo de 72 bytes.'
      );
      return;
    }

    setEnviando(true);

    try {

      await api.post(
        '/auth/registro-coordinador',
        {
          ...datos,
          correo,
          token
        }
      );

      setMensaje('Cuenta creada correctamente.');

      setDatos({
        nombres: '',
        apellidos: '',
        contrasena: '',
        confirmacion: ''
      });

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
          style={{
            maxWidth: 520,
            margin: '40px auto'
          }}
        >

          <h1>Registro de coordinador</h1>

          <p>
            Completa tus datos para activar tu cuenta.
          </p>

          {(!token || !correo) && (
            <p className="cuenta-error">
              Necesitas un enlace de invitación válido.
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

          {token && correo && !mensaje && (

            <form onSubmit={registrar}>

              <div className="mi-cuenta-campo">

                <label>Correo institucional</label>

                <input
                  value={correo}
                  disabled
                />

              </div>

              <br />

              {[
                ['nombres', 'Nombres'],
                ['apellidos', 'Apellidos'],
                ['contrasena', 'Contraseña'],
                ['confirmacion', 'Confirmar contraseña']
              ].map(([campo, etiqueta]) => (

                <div
                  className="mi-cuenta-campo"
                  key={campo}
                  style={{ marginBottom: 16 }}
                >

                  <label htmlFor={campo}>
                    {etiqueta}
                  </label>

                  <input
                    id={campo}
                    name={campo}
                    type={
                      ['contrasena', 'confirmacion']
                        .includes(campo)
                        ? 'password'
                        : 'text'
                    }
                    value={datos[campo]}
                    onChange={cambiar}
                    required
                  />

                </div>

              ))}

              <div className="mi-cuenta-acciones">

                <button
                  type="submit"
                  className="mi-cuenta-boton"
                  disabled={enviando}
                >

                  {enviando
                    ? 'Registrando...'
                    : 'Crear cuenta'}

                </button>

              </div>

            </form>

          )}

          <Link to="/login">
            Ir a iniciar sesión
          </Link>

        </section>

      </main>

      <Footer />
    </>
  );
}
