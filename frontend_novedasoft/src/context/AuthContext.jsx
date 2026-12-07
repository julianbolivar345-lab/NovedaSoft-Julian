import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [token, setToken] = useState(() => localStorage.getItem('novedasoft_token'));
  const [user, setUser] = useState(() => {
    try {
      const raw = localStorage.getItem('novedasoft_user');
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  });

  useEffect(() => {
    if (token) localStorage.setItem('novedasoft_token', token);
    else localStorage.removeItem('novedasoft_token');
  }, [token]);

  useEffect(() => {
    if (user) localStorage.setItem('novedasoft_user', JSON.stringify(user));
    else localStorage.removeItem('novedasoft_user');
  }, [user]);

  const isAuthenticated = !!token;

  const login = useCallback((tokenValue, userData) => {
    setToken(tokenValue);
    setUser(userData || null);
  }, []);

  const logout = useCallback(() => {
    setToken(null);
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider value={{ token, user, isAuthenticated, login, logout }}>
      {children}
    </AuthContext.Provider>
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
