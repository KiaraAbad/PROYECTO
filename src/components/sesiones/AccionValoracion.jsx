import { useState } from 'react';
import { Link } from 'react-router-dom';
import { motivoParaNoCalificar, rutaCalificar } from '../../utils/valoraciones';
import FormularioValoracion from './FormularioValoracion';

export default function AccionValoracion({ sesion, valoracion, consultando, token, onCalificada }) {
  const [abierto, setAbierto] = useState(false);

  if (valoracion) {
    return <Link className="valoracion-enlace" to="/mis-calificaciones">Calificada · {valoracion.puntaje}/5</Link>;
  }
  if (consultando) return <small className="valoracion-estado">Consultando calificación…</small>;

  const motivo = motivoParaNoCalificar(sesion);
  if (motivo && !abierto) return <small className="valoracion-estado">{motivo}</small>;
  if (!onCalificada) return <Link className="valoracion-boton" to={rutaCalificar(sesion.codigo)}>Calificar</Link>;

  return (
    <>
      <button type="button" className="valoracion-boton" onClick={() => setAbierto(true)}>Calificar</button>
      {abierto && (
        <FormularioValoracion
          sesion={sesion}
          token={token}
          onCancelar={() => setAbierto(false)}
          onCalificada={(creada) => {
            setAbierto(false);
            onCalificada(creada);
          }}
        />
      )}
    </>
  );
}
