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
  return motivoParaNoCalificar(sesion, ahora) === null;
}

export function motivoParaNoCalificar(sesion, ahora = Date.now()) {
  const cierre = sesion?.cierre;
  const fecha = Date.parse(cierre?.cerradoEn);
  if (sesion?.estado !== 'realizada' || cierre?.finalizado !== true
    || cierre.estadoFinal !== 'realizada' || !cierre.asistenciaEstudiante
    || !cierre.asistenciaTutor || !Number.isFinite(fecha) || fecha > ahora) {
    return 'Se requiere un cierre con ambas asistencias registradas.';
  }
  return ahora > fecha + SIETE_DIAS ? 'Venció el plazo de 7 días.' : null;
}

export function valoracionVigente(editableHasta, ahora = Date.now()) {
  return ahora <= Date.parse(editableHasta);
}

export function rutaCalificar(codigo) {
  return `/calificar?codigo=${encodeURIComponent(codigo)}`;
}

export function rutaResenasTutor(id, curso) {
  const ruta = `/tutor/${encodeURIComponent(id)}`;
  return curso ? `${ruta}?${new URLSearchParams({ curso })}` : ruta;
}
