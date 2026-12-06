
import api from './api.js';

// Registrar un estudiante.
async function registrar(datos) {
  return api.post('/auth/registro', datos);
}

// Iniciar sesion.
async function ingresar(datos) {
  return api.post('/auth/login', datos);
}

// Consultar la identidad autenticada.
async function obtenerIdentidad() {
  return api.get('/auth/me');
}

// Cerrar sesion.
async function salir() {
  return api.post('/auth/logout');
}

// Consultar los datos de mi cuenta.
async function obtenerCuenta() {
  return api.get('/usuarios/me');
}

// Actualizar los datos personales.
async function actualizarCuenta(datos) {
  return api.patch('/usuarios/me', datos);
}

// Cambiar la contrasena.
async function cambiarContrasena(datos) {
  return api.patch('/usuarios/me/contrasena', datos);
}

export default {
  registrar,
  ingresar,
  obtenerIdentidad,
  salir,
  obtenerCuenta,
  actualizarCuenta,
  cambiarContrasena
};
