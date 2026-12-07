import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';

import Home from './pages/Home';
import Login from './pages/Login';
import Registro from './pages/Registro';
import RegistroCoordinador from './pages/RegistroCoordinador';
import RecuperarContrasena from './pages/RecuperarContrasena';
import RestablecerContrasena from './pages/RestablecerContrasena';
import Directorio from './pages/Directorio';
import DetalleTutor from './pages/DetalleTutor';
import NoEncontrada from './pages/NoEncontrada';
import FichaTutorReseñas from './pages/FichaTutorReseñas';

import AutenticacionProvider from './context/AutenticacionProvider';
import { TutoresProvider } from './context/TutoresContext.jsx';
import SesionesProvider from './context/SesionesProvider';
import RutaPrivada from './components/RutaPrivada';

import SesionesLayout from './components/sesiones/SesionesLayout';
import HistorialSesiones from './pages/HistorialSesiones';
import ResumenHoras from './pages/ResumenHoras';
import CerrarSesion from './pages/CerrarSesion';
import MaterialCompartido from './pages/MaterialCompartido';
import DetalleCierreSesion from './pages/DetalleCierreSesion';
import PruebasSesiones from './pages/PruebasSesiones';
import AyudaSesiones from './pages/AyudaSesiones';
import MisCalificaciones from './pages/MisCalificaciones';
import CalificarSesion from './pages/CalificarSesion';
import MisSesiones from './pages/MisSesiones';
import Solicitudes from './pages/Solicitudes';
import DetalleSesion from './pages/DetalleSesion';
import MiCuenta from './pages/MiCuenta';

import MiPerfilTutor from './pages/MiPerfilTutor';
import MisCursosTutor from './pages/MisCursosTutor';
import DisponibilidadTutor from './pages/DisponibilidadTutor';

function App() {
  return (
    <BrowserRouter>
      <AutenticacionProvider>
        <TutoresProvider>
          <SesionesProvider>
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/login" element={<Login />} />
              <Route path="/registro" element={<Registro />} />
              <Route path="/registro-coordinador" element={<RegistroCoordinador />} />

              <Route path="/recuperar-contrasena" element={<RecuperarContrasena />} />
              <Route path="/restablecer-contrasena" element={<RestablecerContrasena />} />

              <Route path="/tutores" element={<Directorio />} />
              <Route path="/tutores/:id" element={<DetalleTutor />} />
              <Route path="/ranking" element={<Navigate to="/tutores?vista=ranking" replace />} />
              <Route path="/tutor/:id" element={<FichaTutorReseñas />} />

              <Route element={<RutaPrivada />}>
                <Route path="/mi-cuenta" element={<MiCuenta />} />

                <Route element={<RutaPrivada roles={['estudiante']} />}>
                  <Route path="/mis-calificaciones" element={<MisCalificaciones />} />
                  <Route path="/calificar" element={<CalificarSesion />} />
                </Route>

                <Route path="/mis-sesiones" element={<MisSesiones />} />
                <Route path="/mis-sesiones/:codigo" element={<DetalleSesion />} />

                <Route element={<RutaPrivada roles={['estudiante', 'tutor']} />}>
                  <Route path="/mi-perfil-tutor/:id?" element={<MiPerfilTutor />} />
                </Route>

                <Route element={<RutaPrivada roles={['tutor']} />}>
                  <Route path="/resenas-recibidas" element={<FichaTutorReseñas propias />} />
                  <Route path="/solicitudes" element={<Solicitudes />} />
                  <Route path="/mis-cursos-tutor/:id?" element={<MisCursosTutor />} />
                  <Route path="/disponibilidad-tutor/:id?" element={<DisponibilidadTutor />} />
                </Route>

                <Route path="/hu5" element={<Navigate to="/sesiones" replace />} />

                <Route path="/sesiones" element={<SesionesLayout />}>
                  <Route index element={<HistorialSesiones />} />
                  <Route path="historial" element={<HistorialSesiones historial />} />

                  <Route element={<RutaPrivada roles={['tutor']} integrada />}>
                    <Route path="resumen" element={<ResumenHoras />} />
                    <Route path=":codigo/cerrar" element={<CerrarSesion />} />
                  </Route>

                  <Route path="guia" element={<AyudaSesiones guia />} />
                  <Route path="ayuda" element={<AyudaSesiones />} />

                  <Route
                    path="pruebas"
                    element={
                      import.meta.env.DEV
                        ? <PruebasSesiones />
                        : <Navigate to="/sesiones" replace />
                    }
                  />

                  <Route path=":codigo" element={<DetalleCierreSesion />} />
                  <Route path=":codigo/material" element={<MaterialCompartido />} />
                  <Route path="*" element={<Navigate to="/sesiones" replace />} />
                </Route>
              </Route>

              <Route path="*" element={<NoEncontrada />} />
            </Routes>
          </SesionesProvider>
        </TutoresProvider>
      </AutenticacionProvider>
    </BrowserRouter>
  );
}

export default App;
