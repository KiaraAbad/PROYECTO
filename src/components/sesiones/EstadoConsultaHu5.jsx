import { EstadoVacio } from './ElementosSesion';

export default function EstadoConsultaHu5({ cargando, error, recargar }) {
  if (cargando) {
    return <p className="hu5-card" role="status">Cargando datos de tutoría…</p>;
  }
  return (
    <EstadoVacio
      titulo="No pudimos cargar los datos"
      descripcion={error}
      accion={(
        <button type="button" className="hu5-button hu5-button--secondary" onClick={recargar}>
          Reintentar
        </button>
      )}
    />
  );
}
