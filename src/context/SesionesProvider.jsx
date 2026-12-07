import { useState } from 'react';
import { SesionesContext } from './SesionesContext';
import { crearDatosDemo } from '../data/sesiones-almacen';
import { useAutenticacion } from '../hooks/useAutenticacion';
import { useCierreSesionesRemoto } from '../hooks/useCierreSesiones';

export default function SesionesProvider({ children }) {
  const { usuario, usuarios, rol, cambiarRol, salir, token } = useAutenticacion();
  const usuarioId = usuario?.id;
  const [notificacion, setNotificacion] = useState(null);

  function notificar(mensaje, tipo = 'success') {
    setNotificacion({ id: crypto.randomUUID(), mensaje, tipo, usuarioId });
  }

  const cierres = useCierreSesionesRemoto(usuarioId, rol, token, notificar);
  const sesionesUsuario = cierres?.sesionesUsuario ?? [];

  function cerrarNotificacion() {
    setNotificacion(null);
  }

  function reiniciarDemo() {
    crearDatosDemo();
    cierres?.recargar();
    notificar('Se actualizaron los datos desde el servidor.');
  }

  function obtenerUsuario(id) {
    return cierres?.obtenerUsuario(id) ?? usuarios.find((persona) => persona.id === id);
  }

  function obtenerSesion(codigo) {
    return cierres?.obtenerSesion(codigo);
  }

  const valorCompartido = {
    sesiones: sesionesUsuario,
    sesionesUsuario,
    sesionesAgenda: sesionesUsuario,
    cierres,
    usuarios,
    usuario,
    rol,
    cambiarRol,
    salir,
    reiniciarDemo,
    obtenerUsuario,
    obtenerSesion,
    notificar,
    notificacion: notificacion?.usuarioId && notificacion.usuarioId !== usuarioId ? null : notificacion,
    cerrarNotificacion,
  };

  // Cambiar la key reinicia los formularios al cambiar de usuario o de rol.
  return (
    <SesionesContext.Provider value={valorCompartido}>
      <div key={`${rol}-${usuarioId ?? 'visitante'}`}>{children}</div>
    </SesionesContext.Provider>
  );
}
