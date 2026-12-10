import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';

// Públicas
import { Home } from './pages/Home/Home';
import { Login } from './pages/Login/Login';
import { ForgotPassword } from './pages/ForgotPassword/ForgotPassword';

// Layout Compartido
import { DashboardLayout } from './components/common/DashboardLayout';

// Instructor
import { MiHorario } from './pages/MiHorario/MiHorario';
import { VerificarAmbiente } from './pages/VerificarAmbiente/VerificarAmbiente';
import { ReportarNovedadForm } from './pages/ReportarNovedadForm/ReportarNovedadForm';
import { HistorialReportes } from './pages/HistorialReportes/HistorialReportes';
import { ConsultaMateriales } from './pages/ConsultaMateriales/ConsultaMateriales';

// Coordinación
import Autorizaciones from './pages/Coordinacion/Autorizaciones/Autorizaciones';
import MapaAmbientes from './pages/Coordinacion/MapaAmbientes/MapaAmbientes';
import HistorialDecisiones from './pages/Coordinacion/HistorialDecisiones/HistorialDecisiones';

// Soporte Técnico
import { MesaTrabajoTI } from './pages/Soporte/MesaTrabajoTI';
import { HistorialMantenimientoTI } from './pages/Soporte/HistorialMantenimientoTI';

// Administrador de Edificio
import { PanelAdminEdificio } from './pages/AdminEdificio/PanelAdminEdificio';
import { GestionInfraestructura } from './pages/AdminEdificio/GestionInfraestructura';
import { ControlAforo } from './pages/AdminEdificio/ControlAforo';
import { BitacoraMantenimientoExterno } from './pages/AdminEdificio/BitacoraMantenimientoExterno';

// Cuentadante
import { BienesCuentadancia } from './pages/Cuentadante/BienesCuentadancia';
import { ActasEntregaDevolucion } from './pages/Cuentadante/ActasEntregaDevolucion';
import { HistorialBajasRecepciones } from './pages/Cuentadante/HistorialBajasRecepciones';

// Facilitador
import { CargaMallaHoraria } from './pages/Facilitador/CargaMallaHoraria';
import { GestionAsignacionHorarios } from './pages/Facilitador/GestionAsignacionHorarios';

// Contexto
import { AlertProvider } from './context/AlertContext/AlertContext';
import PrivateRoute from './components/common/PrivateRoute';

function App() {
  return (
    <AlertProvider>
      <Routes>
        {/* Rutas Públicas */}
        <Route path="/" element={<Home />} />
        <Route path="/home" element={<Home />} />
        <Route path="/login" element={<Login />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />

        {/* Rutas Instructor con Sidebar + Topbar + LogoutModal compartidos */}
        <Route
          element={
            <PrivateRoute allowedRoles={['instructor', 'coordinadora', 'admin_edificio', 'soporte_tecnico']}>
              <DashboardLayout role="instructor" />
            </PrivateRoute>
          }
        >
          <Route path="/instructor/horario" element={<MiHorario />} />
          <Route path="/instructor/verificar-ambiente" element={<VerificarAmbiente />} />
          <Route path="/instructor/reportar-novedad" element={<ReportarNovedadForm />} />
          <Route path="/instructor/historial" element={<HistorialReportes />} />
          <Route path="/instructor/consulta-materiales" element={<ConsultaMateriales />} />
        </Route>

        {/* Rutas Coordinación con Sidebar + Topbar + LogoutModal compartidos */}
        <Route
          element={
            <PrivateRoute allowedRoles={['coordinadora', 'admin_edificio', 'soporte_tecnico']}>
              <DashboardLayout role="coordinacion" />
            </PrivateRoute>
          }
        >
          <Route path="/coordinacion/autorizaciones" element={<Autorizaciones />} />
          <Route path="/coordinacion/mapa-ambientes" element={<MapaAmbientes />} />
          <Route path="/coordinacion/historial" element={<HistorialDecisiones />} />
        </Route>

        {/* Rutas Soporte Técnico con Sidebar + Topbar + LogoutModal compartidos */}
        <Route
          element={
            <PrivateRoute allowedRoles={['soporte_tecnico', 'coordinadora', 'admin_edificio']}>
              <DashboardLayout role="soporte" />
            </PrivateRoute>
          }
        >
          <Route path="/soporte/mesa-trabajo" element={<MesaTrabajoTI />} />
          <Route path="/soporte/historial" element={<HistorialMantenimientoTI />} />
        </Route>

        {/* Rutas Administrador de Edificio con Sidebar + Topbar + LogoutModal compartidos */}
        <Route
          element={
            <PrivateRoute allowedRoles={['admin_edificio', 'coordinadora']}>
              <DashboardLayout role="admin_edificio" />
            </PrivateRoute>
          }
        >
          <Route path="/admin-edificio/panel" element={<PanelAdminEdificio />} />
          <Route path="/admin-edificio/infraestructura" element={<GestionInfraestructura />} />
          <Route path="/admin-edificio/aforo" element={<ControlAforo />} />
          <Route path="/admin-edificio/bitacora" element={<BitacoraMantenimientoExterno />} />
        </Route>

        {/* Rutas Cuentadante con Sidebar + Topbar + LogoutModal compartidos */}
        <Route
          element={
            <PrivateRoute allowedRoles={['cuentadante', 'coordinadora', 'admin_edificio']}>
              <DashboardLayout role="cuentadante" />
            </PrivateRoute>
          }
        >
          <Route path="/cuentadante/bienes" element={<BienesCuentadancia />} />
          <Route path="/cuentadante/actas" element={<ActasEntregaDevolucion />} />
          <Route path="/cuentadante/historial" element={<HistorialBajasRecepciones />} />
        </Route>

        {/* Rutas Facilitador con Sidebar + Topbar + LogoutModal compartidos */}
        <Route
          element={
            <PrivateRoute allowedRoles={['facilitador', 'coordinadora', 'admin_edificio']}>
              <DashboardLayout role="facilitador" />
            </PrivateRoute>
          }
        >
          <Route path="/facilitador/carga-malla" element={<CargaMallaHoraria />} />
          <Route path="/facilitador/asignacion-horarios" element={<GestionAsignacionHorarios />} />
        </Route>

        {/* Fallback */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AlertProvider>
  );
}

export default App;