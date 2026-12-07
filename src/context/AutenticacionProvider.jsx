import { useState, useEffect } from 'react';
import { AutenticacionContext } from './AutenticacionContext';
import autenticacionService from '../services/autenticacionService';
import {
  normalizarCorreo,
  validarIngreso,
  validarRegistro,
} from '../utils/autenticacion';

function adaptarUsuario(usuario) {
  return {
    ...usuario,
    nombreCompleto: `${usuario.nombres} ${usuario.apellidos}`,
  };
}

function limpiarSesion() {
  for (const almacen of [localStorage, sessionStorage]) {
    almacen.removeItem('token');
    almacen.removeItem('rolActivo');
  }
}

function almacenActivo() {
  return localStorage.getItem('token')
    ? localStorage
    : sessionStorage;
}

export default function AutenticacionProvider({ children }) {
  const [usuario, setUsuario] = useState(null);
  const [token, setToken] = useState(null);
  const [rol, setRol] = useState(null);
  const [aviso, setAviso] = useState('');
  const [cargando, setCargando] = useState(true);

  const usuarios = usuario ? [usuario] : [];

  useEffect(() => {
    let activo = true;

    async function recuperarSesion() {
      try {
        const tokenGuardado =
          localStorage.getItem('token') || sessionStorage.getItem('token');

        if (!tokenGuardado) return;

        const persona = adaptarUsuario(
          await autenticacionService.obtenerIdentidad()
        );

        if (!activo) return;

        const rolGuardado = almacenActivo().getItem('rolActivo');

        const rolSeleccionado = persona.rol.includes(rolGuardado)
          ? rolGuardado
          : persona.rol.includes('coordinador')
            ? 'coordinador'
            : persona.rol.includes('tutor')
              ? 'tutor'
              : 'estudiante';

        setUsuario(persona);
        setToken(tokenGuardado);
        setRol(rolSeleccionado);
        setAviso('');
      } catch (error) {
        if (!activo) return;

        if (error.status === 401 || error.status === 403) {
          limpiarSesion();
          setUsuario(null);
          setToken(null);
          setRol(null);
          setAviso('Inicia sesión nuevamente.');
        } else {
          const tokenGuardado =
            localStorage.getItem('token') || sessionStorage.getItem('token');
          setToken(tokenGuardado);
          setAviso(
            'No se pudo verificar la sesión por un problema de conexión. Recarga la página en unos segundos.'
          );
        }
      } finally {
        if (activo) setCargando(false);
      }
    }

    recuperarSesion();

    return () => {
      activo = false;
    };
  }, []);

  async function ingresar(valores) {
    const errores = validarIngreso(valores);

    if (Object.keys(errores).length) {
      return { ok: false, errores };
    }

    try {
      const respuesta = await autenticacionService.ingresar({
        correo: normalizarCorreo(valores.correo),
        contrasena: valores.contrasena,
      });

      limpiarSesion();

      const almacen = valores.recordar
        ? localStorage
        : sessionStorage;

      almacen.setItem('token', respuesta.token);
      almacen.setItem('rolActivo', respuesta.rol);

      setUsuario(adaptarUsuario(respuesta.usuario));
      setToken(respuesta.token);
      setRol(respuesta.rol);
      setAviso('');

      return {
        ok: true,
        rol: respuesta.rol,
      };
    } catch (error) {
      return {
        ok: false,
        errores: error.detalles || {},
        mensaje: error.message,
      };
    }
  }

  async function registrar(valores) {
    const errores = validarRegistro(valores);

    if (Object.keys(errores).length) {
      return { ok: false, errores };
    }

    try {
      await autenticacionService.registrar({
        nombres: valores.nombres.trim(),
        apellidos: valores.apellidos.trim(),
        correo: normalizarCorreo(valores.correo),
        contrasena: valores.contrasena,
        confirmacion: valores.confirmacion,
        carrera: valores.carrera.trim(),
        ciclo: Number(valores.ciclo),
      });

      return { ok: true };
    } catch (error) {
      return {
        ok: false,
        errores: error.status === 409
          ? { correo: error.message }
          : error.detalles || {},
        mensaje: error.message,
      };
    }
  }

  function cambiarRol(nuevoRol) {
    if (!usuario?.rol.includes(nuevoRol)) return;
    if (!['estudiante', 'tutor'].includes(nuevoRol)) return;

    almacenActivo().setItem('rolActivo', nuevoRol);
    setRol(nuevoRol);
  }

  async function refrescarIdentidad() {
    const persona = adaptarUsuario(
      await autenticacionService.obtenerIdentidad()
    );

    setUsuario(persona);

    const nuevoRol = persona.rol.includes('tutor')
      ? 'tutor'
      : persona.rol.includes('estudiante')
        ? 'estudiante'
        : 'coordinador';

    almacenActivo().setItem('rolActivo', nuevoRol);
    setRol(nuevoRol);

    return persona;
  }

  async function actualizarCuenta(datos) {
    const actualizado = await autenticacionService.actualizarCuenta(datos);

    setUsuario(adaptarUsuario(actualizado));

    return actualizado;
  }

  async function salir() {
    try {
      await autenticacionService.salir();
    } catch {
      /* Si falla la red al cerrar sesión, igualmente limpiamos las credenciales locales. */
    } finally {
      limpiarSesion();
      setUsuario(null);
      setToken(null);
      setRol(null);
      setAviso('');
    }
  }

  return (
    <AutenticacionContext.Provider value={{
      usuario,
      token,
      usuarios,
      rol,
      ingresar,
      registrar,
      cambiarRol,
      refrescarIdentidad,
      salir,
      aviso,
      cargando,
      actualizarCuenta,
    }}>
      {children}
    </AutenticacionContext.Provider>
  );
}
