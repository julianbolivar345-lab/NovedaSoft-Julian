import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';

/**
 * Componente de protección de rutas.
 *
 * - Espera a que termine la carga inicial de autenticación (loading).
 * - Redirige al login si el usuario no está autenticado.
 * - Valida roles permitidos cuando se especifican en `allowedRoles`.
 * - Si el usuario está autenticado pero no tiene un rol permitido, redirige
 *   a la ruta principal correspondiente a su rol.
 *
 * @param {Object} props
 * @param {React.ReactNode} props.children - Elemento a renderizar si se autoriza el acceso.
 * @param {string[]} [props.allowedRoles] - Roles autorizados a acceder.
 * @param {string} [props.redirectTo='/login'] - Ruta de redirección si no está autenticado.
 */
const PrivateRoute = ({ children, allowedRoles = [], redirectTo = '/login' }) => {
  const { isAuthenticated, loading, rol, es_coordinacion, es_tecnico } = useAuth();

  // Mientras se resuelve la sesión, no renderizamos nada ni redirigimos.
  if (loading) {
    return null;
  }

  // No autenticado -> login.
  if (!isAuthenticated) {
    return <Navigate to={redirectTo} replace />;
  }

  // Si se especifican roles permitidos, validar pertenencia.
  if (allowedRoles && allowedRoles.length > 0) {
    const rolLower = String(rol || '').toLowerCase();
    const tieneRol = allowedRoles.some((r) => String(r).toLowerCase() === rolLower);

    if (!tieneRol) {
      // Redirigir a la ruta principal según el rol del usuario.
      if (es_coordinacion || rolLower === 'coordinadora' || rolLower === 'admin_edificio') {
        return <Navigate to="/coordinacion/autorizaciones" replace />;
      }
      if (es_tecnico || rolLower === 'soporte_tecnico') {
        return <Navigate to="/instructor/reportar-novedad" replace />;
      }
      // Por defecto, instructor u otros roles van a sus rutas propias.
      return <Navigate to="/instructor/reportar-novedad" replace />;
    }
  }

  return children;
};

export default PrivateRoute;
