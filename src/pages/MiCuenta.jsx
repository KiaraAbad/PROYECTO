import { useState, useEffect } from 'react';
import Header from '../components/Header';
import Footer from '../components/Footer';
import ErrorCampo from '../components/ErrorCampo';
import { useAutenticacion } from '../hooks/useAutenticacion';
import autenticacionService from '../services/autenticacionService';
import '../styles/cuenta.css';

const campos = [
  ['nombres', 'Nombres'],
  ['apellidos', 'Apellidos'],
  ['carrera', 'Carrera'],
  ['ciclo', 'Ciclo'],
  ['celular', 'Celular'],
  ['fotoUrl', 'URL de fotografía']
];

function prepararDatos(usuario) {
  return {
    nombres: usuario.nombres ?? '',
    apellidos: usuario.apellidos ?? '',
    carrera: usuario.carrera ?? '',
    ciclo: usuario.ciclo ?? '',
    celular: usuario.celular ?? '',
    fotoUrl: usuario.fotoUrl ?? ''
  };
}
export default function MiCuenta() {
  const { usuario, actualizarCuenta } = useAutenticacion();

  const esCoordinador = usuario?.rol?.includes('coordinador');

  const camposVisibles = esCoordinador
    ? campos.filter(([campo]) => !['carrera', 'ciclo'].includes(campo))
    : campos;
  const [datos, setDatos] = useState(null);
  const [original, setOriginal] = useState(null);
  const [correo, setCorreo] = useState('');
  const [errores, setErrores] = useState({});
  const [mensaje, setMensaje] = useState('');
  const [error, setError] = useState('');
  const [guardando, setGuardando] = useState(false);

  const [claves, setClaves] = useState({
    actual: '',
    nueva: '',
    confirmacion: ''
  });

  const [erroresClaves, setErroresClaves] = useState({});
  const [mensajeClaves, setMensajeClaves] = useState('');
  const [errorClaves, setErrorClaves] = useState('');
  const [cambiando, setCambiando] = useState(false);

  // Consulta los datos reales desde el API.
  useEffect(() => {

    let activo = true;

    async function cargarCuenta() {

      try {
        const cuenta =
          await autenticacionService.obtenerCuenta();

        if (!activo) return;

        const formulario = prepararDatos(cuenta);

        setDatos(formulario);
        setOriginal(formulario);
        setCorreo(cuenta.correo);

      } catch (error) {
        if (activo) setError(error.message);
      }
    }

    cargarCuenta();

    return () => {
      activo = false;
    };

  }, [usuario?.id]);

  // Actualiza los valores de los campos.
  function cambiar(evento) {
    const { name, value } = evento.target;

    setDatos(anterior => ({
      ...anterior,
      [name]: value
    }));
  }

  // Guarda los datos personales mediante PATCH.
  async function guardar(evento) {

    evento.preventDefault();

    setMensaje('');
    setError('');
    setErrores({});
    setGuardando(true);

    try {

      const cambios = {
        nombres: datos.nombres,
        apellidos: datos.apellidos,
        celular: datos.celular || null,
        fotoUrl: datos.fotoUrl || null
      };

      if (!esCoordinador) {
        cambios.carrera = datos.carrera;
        cambios.ciclo = Number(datos.ciclo);
      }

      const actualizado = await actualizarCuenta(cambios);

      const formulario = prepararDatos(actualizado);

      setDatos(formulario);
      setOriginal(formulario);

      setMensaje('Datos actualizados correctamente.');

    } catch (error) {
      setError(error.message);
      setErrores(error.detalles || {});
    } finally {
      setGuardando(false);
    }
  }

  // Recupera los datos anteriores.
  function descartar() {
    setDatos({ ...original });
    setErrores({});
    setError('');
    setMensaje('');
  }

  // Actualiza los campos de contraseña.
  function cambiarClave(evento) {

    const { name, value } = evento.target;

    setClaves(anterior => ({
      ...anterior,
      [name]: value
    }));
  }

  // Cambia la contraseña mediante el API.
  async function guardarContrasena(evento) {

    evento.preventDefault();

    setMensajeClaves('');
    setErrorClaves('');
    setErroresClaves({});

    if (claves.nueva !== claves.confirmacion) {
      setErroresClaves({
        confirmacion: 'Las contraseñas no coinciden.'
      });
      return;
    }

    setCambiando(true);

    try {

      const respuesta =
        await autenticacionService.cambiarContrasena(claves);

      setMensajeClaves(respuesta.mensaje);

      setClaves({
        actual: '',
        nueva: '',
        confirmacion: ''
      });

    } catch (error) {
      setErrorClaves(error.message);
      setErroresClaves(error.detalles || {});
    } finally {
      setCambiando(false);
    }
  }

  return (
    <>
      <Header />

      <main className="mi-cuenta">

        <p className="mi-cuenta-ruta">Inicio / Mi cuenta</p>

        <h1>Mi cuenta</h1>

        {!datos ? (
          <p role="status">
            {error || 'Cargando datos de la cuenta...'}
          </p>
        ) : (
          <>
            <section className="mi-cuenta-tarjeta">

              <h2>Datos personales y de contacto</h2>

              {mensaje && (
                <p className="cuenta-exito" role="status">
                  {mensaje}
                </p>
              )}

              {error && (
                <p className="cuenta-error" role="alert">
                  {error}
                </p>
              )}

              <form onSubmit={guardar}>

                <div className="mi-cuenta-grid">

                  {camposVisibles.map(([campo, etiqueta]) => (
                    <div className="mi-cuenta-campo" key={campo}>

                      <label htmlFor={campo}>{etiqueta}</label>

                      {campo === 'ciclo' ? (
                        <select
                          id={campo}
                          name={campo}
                          value={datos[campo]}
                          onChange={cambiar}
                          required
                        >
                          <option value="">Selecciona</option>
                          {Array.from({ length: 12 }, (_, i) => (
                            <option key={i + 1} value={i + 1}>
                              {i + 1}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <input
                          id={campo}
                          name={campo}
                          type="text"
                          inputMode={campo === 'fotoUrl' ? 'url' : undefined}
                          value={datos[campo]}
                          onChange={cambiar}
                          required={
                            ['nombres', 'apellidos', 'carrera']
                              .includes(campo)
                          }
                          aria-invalid={Boolean(errores[campo])}
                        />
                      )}

                      <ErrorCampo mensaje={errores[campo]} />

                    </div>
                  ))}

                  <div className="mi-cuenta-campo">
                    <label>Correo institucional</label>
                    <input value={correo} disabled />
                    <small>No editable.</small>
                  </div>

                </div>

                {(datos.fotoUrl.startsWith('https://') || datos.fotoUrl.startsWith('/img/')) && (
                  <img
                    className="mi-cuenta-foto"
                    src={datos.fotoUrl}
                    alt="Fotografía de perfil"
                    referrerPolicy="no-referrer"
                  />
                )}

                <div className="mi-cuenta-acciones">

                  <button
                    type="button"
                    className="cuenta-salir"
                    onClick={descartar}
                    disabled={guardando}
                  >
                    Descartar
                  </button>

                  <button
                    type="submit"
                    className="mi-cuenta-boton"
                    disabled={guardando}
                  >
                    {guardando ? 'Guardando...' : 'Guardar cambios'}
                  </button>

                </div>

              </form>

            </section>

            <section className="mi-cuenta-tarjeta">

              <h2>Cambiar contraseña</h2>

              {mensajeClaves && (
                <p className="cuenta-exito" role="status">
                  {mensajeClaves}
                </p>
              )}

              {errorClaves && (
                <p className="cuenta-error" role="alert">
                  {errorClaves}
                </p>
              )}

              <form onSubmit={guardarContrasena}>

                <div className="mi-cuenta-grid-claves">

                  {[
                    ['actual', 'Contraseña actual'],
                    ['nueva', 'Nueva contraseña'],
                    ['confirmacion', 'Confirmar contraseña']
                  ].map(([campo, etiqueta]) => (
                    <div className="mi-cuenta-campo" key={campo}>

                      <label htmlFor={campo}>{etiqueta}</label>

                      <input
                        type="password"
                        id={campo}
                        name={campo}
                        value={claves[campo]}
                        onChange={cambiarClave}
                        autoComplete={
                          campo === 'actual'
                            ? 'current-password'
                            : 'new-password'
                        }
                        required
                      />

                      <ErrorCampo mensaje={erroresClaves[campo]} />

                    </div>
                  ))}

                </div>

                <div className="mi-cuenta-acciones">

                  <button
                    type="submit"
                    className="mi-cuenta-boton"
                    disabled={cambiando}
                  >
                    {cambiando
                      ? 'Actualizando...'
                      : 'Actualizar contraseña'}
                  </button>

                </div>

              </form>

            </section>
          </>
        )}

      </main>

      <Footer />
    </>
  );
}
