
// HU-1: Validaciones y navegacion de autenticacion.

// Normaliza el correo institucional.
export function normalizarCorreo(correo) {
  return String(correo ?? '').trim().toLowerCase();
}

// Valida los datos del inicio de sesion.
export function validarIngreso(datos = {}) {

  const errores = {};

  const correo = normalizarCorreo(datos.correo);

  if (
    !/^[^\s@]+@(aloe\.)?ulima\.edu\.pe$/i.test(correo)
    || correo.length > 150
  ) {
    errores.correo =
      'Ingresa un correo @aloe.ulima.edu.pe o @ulima.edu.pe.';
  }

  if (
    typeof datos.contrasena !== 'string' ||
    !datos.contrasena
  ) {
    errores.contrasena = 'Ingresa tu contraseña.';
  }

  return errores;
}

// Valida los datos del registro de estudiantes.
export function validarRegistro(datos = {}) {

  const errores = validarIngreso(datos);

  if (!normalizarCorreo(datos.correo)
      .endsWith('@aloe.ulima.edu.pe')) {

    errores.correo =
      'Utiliza tu correo @aloe.ulima.edu.pe.';
  }

  for (const campo of ['nombres', 'apellidos', 'carrera']) {

    const valor = String(datos[campo] ?? '').trim();

    if (valor.length < 2 || valor.length > 100) {

      errores[campo] =
        'Escribe entre 2 y 100 caracteres.';
    }
  }

  const ciclo = Number(datos.ciclo);

  if (!Number.isInteger(ciclo) || ciclo < 1 || ciclo > 12) {

    errores.ciclo =
      'Selecciona un ciclo del 1 al 12.';
  }

  const contrasena = String(datos.contrasena ?? '');

  if (
    contrasena.length < 8 ||
    new TextEncoder().encode(contrasena).length > 72
  ) {

    errores.contrasena =
      'Usa al menos 8 caracteres y un máximo de 72 bytes.';
  }

  if (
    !datos.confirmacion ||
    datos.confirmacion !== datos.contrasena
  ) {

    errores.confirmacion =
      'Las contraseñas no coinciden.';
  }

  return errores;
}

export function rutaMisSesiones(rol) {
  return rol === 'tutor' ? '/sesiones' : '/mis-sesiones';
}

// Determina la pagina de destino despues del login.
export function destinoTrasIngreso(desde, rol) {

  if (rol === 'coordinador') {
    return '/mi-cuenta';
  }

  if (desde === '/mis-sesiones') {
    return rutaMisSesiones(rol);
  }

  if (
    typeof desde === 'string' &&
    /^\/(sesiones|mis-sesiones|solicitudes|mis-calificaciones|calificar|mi-cuenta)(\/|\?|$)/.test(desde)
    &&
    (
      rol === 'tutor' ||
      !/^\/(solicitudes|sesiones\/resumen)(\/|\?|$)/.test(desde)
    )
  ) {
    return desde;
  }

  return rutaMisSesiones(rol);
}
