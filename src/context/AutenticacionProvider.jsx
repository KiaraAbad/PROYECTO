
import { useState, useEffect } from 'react';
import { AutenticacionContext } from './AutenticacionContext';
import autenticacionService from '../services/autenticacionService';
import { usuariosDemo } from '../data/hu5-almacen';

import {
  normalizarCorreo,
  validarIngreso,
  validarRegistro
} from '../utils/autenticacion';

// Adapta los datos del API al formato del frontend.
function adaptarUsuario(usuario) {
  return {
    ...usuario,
    nombreCompleto: `${usuario.nombres} ${usuario.apellidos}`
  };
}

// Elimina los datos de autenticacion del navegador.
function limpiarSesion() {
  for (const almacen of [localStorage, sessionStorage]) {
    almacen.removeItem('token');
    almacen.removeItem('rolActivo');
  }
}

// Obtiene el almacenamiento de la sesion actual.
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

  // Conserva temporalmente el catalogo compartido de HU-5.
  // No se utiliza para validar credenciales.
  const usuarios = [
    ...usuariosDemo.filter(persona => persona.id !== usuario?.id),
    ...(usuario ? [usuario] : [])
  ];

  // Recupera la identidad desde el API al recargar.
  useEffect(() => {

    let activo = true;

    async function recuperarSesion() {

      try {

        const tokenGuardado = localStorage.getItem('token')
          || sessionStorage.getItem('token');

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

      } catch {

        if (activo) {
          limpiarSesion();
          setUsuario(null);
          setToken(null);
          setRol(null);
          setAviso('Inicia sesión nuevamente.');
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

  // Inicio de sesion mediante API.
  async function ingresar(valores) {

    const errores = validarIngreso(valores);

    if (Object.keys(errores).length) {
      return { ok: false, errores };
    }

    try {

      const respuesta = await autenticacionService.ingresar({
        correo: normalizarCorreo(valores.correo),
        contrasena: valores.contrasena
      });

      limpiarSesion();

      // Recordarme utiliza almacenamiento permanente.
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
        rol: respuesta.rol
      };

    } catch (error) {

      return {
        ok: false,
        errores: error.detalles || {},
        mensaje: error.message
      };
    }
  }

  // Registro mediante API.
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
        ciclo: Number(valores.ciclo)
      });

      return { ok: true };

    } catch (error) {

      return {
        ok: false,
        errores: error.status === 409
          ? { correo: error.message }
          : error.detalles || {},
        mensaje: error.message
      };
    }
  }

  // Cambia el rol activo sin cambiar de cuenta.
  function cambiarRol(nuevoRol) {

    if (!usuario?.rol.includes(nuevoRol)) return;

    if (!['estudiante', 'tutor'].includes(nuevoRol)) return;

    almacenActivo().setItem('rolActivo', nuevoRol);

    setRol(nuevoRol);
  }

  // Actualiza los datos de la cuenta.
  async function actualizarCuenta(datos) {

    const actualizado =
      await autenticacionService.actualizarCuenta(datos);

    setUsuario(adaptarUsuario(actualizado));

    return actualizado;
  }

  // Cierra la sesion.
  async function salir() {

    try {

      await autenticacionService.salir();

    } catch {

      // Se elimina la sesion local aunque el API no responda.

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
      salir,
      aviso,
      cargando,
      actualizarCuenta
    }}>
      {children}
    </AutenticacionContext.Provider>
  );
}
