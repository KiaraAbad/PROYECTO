import assert from 'node:assert/strict';
import test from 'node:test';
import { destinoTrasIngreso } from '../src/utils/autenticacion.js';
import { motivoParaNoCalificar, puedeCalificar, rutaCalificar, valoracionVigente } from '../src/utils/valoraciones.js';

const cerradoEn = '2026-12-05T17:30:00-05:00';
const plazo = Date.parse(cerradoEn) + 7 * 86_400_000;
const sesion = {
  estado: 'realizada',
  cierre: {
    finalizado: true,
    estadoFinal: 'realizada',
    asistenciaEstudiante: true,
    asistenciaTutor: true,
    cerradoEn,
  },
};

test('la acción de calificar solo aparece para cierres realizados dentro del plazo', () => {
  assert.equal(puedeCalificar(sesion, plazo), true);
  assert.equal(puedeCalificar(sesion, plazo + 1), false);
  assert.equal(puedeCalificar(sesion, Date.parse(cerradoEn) - 1), false);
  assert.equal(puedeCalificar({ ...sesion, estado: 'programada' }, plazo), false);
  assert.equal(puedeCalificar({ ...sesion, cierre: { ...sesion.cierre, asistenciaTutor: false } }, plazo), false);
  assert.equal(puedeCalificar({ ...sesion, cierre: { ...sesion.cierre, finalizado: false } }, plazo), false);
  assert.equal(puedeCalificar(null, plazo), false);
});

test('el historial distingue un plazo vencido de un cierre sin asistencias registradas', () => {
  assert.equal(motivoParaNoCalificar(sesion, plazo), null);
  assert.match(motivoParaNoCalificar(sesion, plazo + 1), /plazo de 7 días/);
  assert.match(motivoParaNoCalificar({ ...sesion, cierre: null }, plazo), /asistencias registradas/);
});

test('la edición usa el instante de vencimiento devuelto por la API', () => {
  const editableHasta = new Date(plazo).toISOString();
  assert.equal(valoracionVigente(editableHasta, plazo), true);
  assert.equal(valoracionVigente(editableHasta, plazo + 1), false);
});

test('la navegación conserva el código de sesión y vuelve al ranking después del login', () => {
  const ruta = new URL(rutaCalificar('TU-26/001 + 2'), 'https://example.test');
  assert.equal(ruta.searchParams.get('codigo'), 'TU-26/001 + 2');
  assert.equal(destinoTrasIngreso('/tutores?vista=ranking', 'estudiante'), '/tutores?vista=ranking');
});
