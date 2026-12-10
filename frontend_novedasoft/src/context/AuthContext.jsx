import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
} from 'react';
import { authService } from '../services/authService';
import { api } from '../services/api';

const AuthContext = createContext(null);

/**
 * Contexto de autenticación.
 * Gestiona el estado de sesión, usuario autenticado, rol y banderas
 * de rol (es_coordinacion, es_tecnico) de forma coherente con api.js y authService.js.
 */
export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    try {
      const raw = localStorage.getItem('novedasoft_user');
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  });
  const [loading, setLoading] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(!!api.getToken());

  useEffect(() => {
    const initAuth = async () => {
      const token = api.getToken();
      if (token) {
        try {
          const userData = await authService.me();
          setUser(userData);
          localStorage.setItem('novedasoft_user', JSON.stringify(userData));
          setIsAuthenticated(true);
        } catch {
          api.clearTokens();
          localStorage.removeItem('novedasoft_user');
          setUser(null);
          setIsAuthenticated(false);
        }
      } else {
        setUser(null);
        setIsAuthenticated(false);
      }
      setLoading(false);
    };

    initAuth();
  }, []);

  const login = useCallback(async (credentials) => {
    const data = await authService.login(credentials);
    const userData = data.user || data;
    setUser(userData);
    localStorage.setItem('novedasoft_user', JSON.stringify(userData));
    setIsAuthenticated(true);
    setLoading(false);
    return data;
  }, []);

  const logout = useCallback(async () => {
    try {
      await authService.logout();
    } catch {
      // Ignorar errores del backend al hacer logout.
    }
    api.clearTokens();
    localStorage.removeItem('novedasoft_user');
    setUser(null);
    setIsAuthenticated(false);
    setLoading(false);
  }, []);

  const es_coordinacion =
    user && (user.es_coordinacion === true || user.rol === 'coordinadora' || user.rol === 'admin_edificio');

  const es_tecnico =
    user && (user.es_tecnico === true || user.rol === 'soporte_tecnico');

  const rol = user ? user.rol : null;

  const value = {
    user,
    loading,
    isAuthenticated,
    token: api.getToken(),
    rol,
    es_coordinacion,
    es_tecnico,
    login,
    logout,
  };

  return (
    <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth debe usarse dentro de un AuthProvider');
  }
  return ctx;
};

export default AuthProvider;
