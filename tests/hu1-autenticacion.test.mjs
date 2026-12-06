import test from 'node:test';
import assert from 'node:assert/strict';
import {
  destinoTrasIngreso, normalizarCorreo, validarIngreso, validarRegistro,
} from '../src/utils/autenticacion.js';

const valores = {
  nombres: 'Alumno', apellidos: 'De prueba', correo: 'alumno@aloe.ulima.edu.pe',
  contrasena: 'SoloPrueba2026!', confirmacion: 'SoloPrueba2026!', carrera: 'Ingeniería', ciclo: '5',
};

test('el ingreso normaliza el correo y admite los dominios institucionales exactos', () => {
  assert.equal(normalizarCorreo('  ALUMNO@ULIMA.EDU.PE '), 'alumno@ulima.edu.pe');
  assert.deepEqual(validarIngreso(valores), {});
  assert.deepEqual(validarIngreso({ ...valores, correo: 'alumno@ulima.edu.pe' }), {});
  for (const correo of ['x@gmail.com', 'x@ulima.edu.pe.evil.com', 'x@@ulima.edu.pe', 'x@otra.ulima.edu.pe']) {
    assert.ok(validarIngreso({ ...valores, correo }).correo);
  }
  assert.ok(validarIngreso({ ...valores, contrasena: '' }).contrasena);
});

test('el registro exige correo de alumno, nombres, carrera, ciclo y confirmación', () => {
  assert.deepEqual(validarRegistro(valores), {});
  assert.ok(validarRegistro({ ...valores, correo: 'alumno@ulima.edu.pe' }).correo);
  for (const campo of ['nombres', 'apellidos', 'carrera']) {
    assert.ok(validarRegistro({ ...valores, [campo]: '' })[campo]);
  }
  for (const ciclo of ['', 0, 13, 1.5, 'otro']) {
    assert.ok(validarRegistro({ ...valores, ciclo }).ciclo);
  }
  assert.ok(validarRegistro({ ...valores, contrasena: 'corta' }).contrasena);
  assert.ok(validarRegistro({ ...valores, confirmacion: 'distinta' }).confirmacion);
});

test('el registro valida el límite de 72 bytes de la contraseña', () => {
  const valida = 'á'.repeat(36);
  const larga = valida + 'a';
  assert.deepEqual(validarRegistro({ ...valores, contrasena: valida, confirmacion: valida }), {});
  assert.ok(validarRegistro({ ...valores, contrasena: larga, confirmacion: larga }).contrasena);
});

test('la redirección posterior al login respeta las rutas privadas de cada rol', () => {
  assert.equal(destinoTrasIngreso('/sesiones/TU-2026-0184/cerrar', 'tutor'), '/sesiones/TU-2026-0184/cerrar');
  assert.equal(destinoTrasIngreso('/mis-sesiones', 'tutor'), '/sesiones');
  assert.equal(destinoTrasIngreso('/mis-sesiones', 'estudiante'), '/mis-sesiones');
  assert.equal(destinoTrasIngreso('/mis-sesiones/TU-2026-0184', 'tutor'), '/mis-sesiones/TU-2026-0184');
  assert.equal(destinoTrasIngreso('https://otro.example', 'tutor'), '/sesiones');
  assert.equal(destinoTrasIngreso('//otro.example', 'estudiante'), '/mis-sesiones');
  assert.equal(destinoTrasIngreso('/solicitudes', 'estudiante'), '/mis-sesiones');
  assert.equal(destinoTrasIngreso('/sesiones/resumen', 'estudiante'), '/mis-sesiones');
  assert.equal(destinoTrasIngreso('/login', 'tutor'), '/sesiones');
  assert.equal(destinoTrasIngreso('/sesiones', 'coordinador'), '/mi-cuenta');
});
