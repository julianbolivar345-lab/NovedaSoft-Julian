import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';

const PrivateRoute = ({ children, allowedRoles = [], redirectTo = '/login' }) => {
  const { isAuthenticated, loading, rol, obtenerRutaPorRol } = useAuth();

  if (loading) {
    return null;
  }

  if (!isAuthenticated) {
    return <Navigate to={redirectTo} replace />;
  }

  if (allowedRoles && allowedRoles.length > 0) {
    const rolLower = String(rol || '').toLowerCase();
    const tieneRol = allowedRoles.some((r) => String(r).toLowerCase() === rolLower);

    if (!tieneRol) {
      return <Navigate to={obtenerRutaPorRol(rolLower) || '/instructor/reportar-novedad'} replace />;
    }
  }

  return children;
};

export default PrivateRoute;
