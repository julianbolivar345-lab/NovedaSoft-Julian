import { api } from './api';

/**
 * Servicio de usuarios y perfiles.
 * Comunica con los endpoints /usuarios y /perfiles del backend.
 */
export const userService = {
  /**
   * Lista todos los usuarios (paginado).
   * @returns {Promise<Object>}
   */
  getUsers: async (params = {}) => {
    const query = new URLSearchParams(params).toString();
    return api.get(`/usuarios/${query ? `?${query}` : ''}`);
  },

  /**
   * Obtiene un usuario por su ID.
   * @param {number|string} id
   * @returns {Promise<Object>}
   */
  getUser: async (id) => {
    return api.get(`/usuarios/${id}/`);
  },

  /**
   * Crea un nuevo usuario.
   * @param {Object} data
   * @returns {Promise<Object>}
   */
  createUser: async (data) => {
    return api.post('/usuarios/', data);
  },

  /**
   * Actualiza un usuario existente (parcial).
   * @param {number|string} id
   * @param {Object} data
   * @returns {Promise<Object>}
   */
  updateUser: async (id, data) => {
    return api.patch(`/usuarios/${id}/`, data);
  },

  /**
   * Elimina un usuario.
   * @param {number|string} id
   * @returns {Promise<void>}
   */
  deleteUser: async (id) => {
    return api.delete(`/usuarios/${id}/`);
  },

  /**
   * Lista todos los perfiles.
   * @returns {Promise<Object>}
   */
  getProfiles: async (params = {}) => {
    const query = new URLSearchParams(params).toString();
    return api.get(`/perfiles/${query ? `?${query}` : ''}`);
  },

  /**
   * Obtiene un perfil por su ID.
   * @param {number|string} id
   * @returns {Promise<Object>}
   */
  getProfile: async (id) => {
    return api.get(`/perfiles/${id}/`);
  },
};

export default userService;
