const SIETE_DIAS = 7 * 86_400_000;
const fechaLima = new Intl.DateTimeFormat('es-PE', {
  timeZone: 'America/Lima', dateStyle: 'short',
});
const fechaHoraLima = new Intl.DateTimeFormat('es-PE', {
  timeZone: 'America/Lima', dateStyle: 'short', timeStyle: 'short',
});

export function formatearFechaValoracion(fecha, conHora = false) {
  return (conHora ? fechaHoraLima : fechaLima).format(new Date(fecha));
}

export function puedeCalificar(sesion, ahora = Date.now()) {
  const cierre = sesion?.cierre;
  const fecha = Date.parse(cierre?.cerradoEn);
  return sesion?.estado === 'realizada' && cierre?.finalizado === true && cierre.estadoFinal === 'realizada'
    && cierre.asistenciaEstudiante && cierre.asistenciaTutor
    && fecha <= ahora && ahora <= fecha + SIETE_DIAS;
}

export function valoracionVigente(editableHasta, ahora = Date.now()) {
  return ahora <= Date.parse(editableHasta);
}

export function rutaCalificar(codigo) {
  return `/calificar?codigo=${encodeURIComponent(codigo)}`;
}
