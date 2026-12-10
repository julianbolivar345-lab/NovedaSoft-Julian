import { api } from './api';

/**
 * Servicio de autenticación.
 * Comunica con los endpoints auth/login, auth/logout, auth/me del backend.
 */
export const authService = {
  /**
   * Inicia sesión con email y contraseña.
   * Guarda los tokens JWT (access y refresh) en localStorage mediante api.setTokens.
   * @param {Object} credentials - { email, password }
   * @returns {Promise<{access: string, refresh: string, user: Object}>}
   */
  login: async (credentials) => {
    const data = await api.post('/auth/login/', credentials);
    if (data.access) {
      api.setTokens(data.access, data.refresh);
    }
    return data;
  },

  /**
   * Cierra sesión. Invalidar refresh token en backend y limpiar almacenamiento local.
   * @returns {Promise<void>}
   */
  logout: async () => {
    const refresh = api.getRefreshToken();
    if (refresh) {
      try {
        await api.post('/auth/logout/', { refresh });
      } catch {
        // Ignorar errores del backend al hacer logout; igual se limpian tokens locales.
      }
    }
    api.clearTokens();
  },

  /**
   * Obtiene el perfil del usuario autenticado.
   * @returns {Promise<Object>} Datos del usuario (id, email, rol, etc.)
   */
  me: async () => {
    return api.get('/auth/me/');
  },
};

export default authService;
