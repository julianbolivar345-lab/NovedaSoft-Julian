import { api } from './api';

/**
 * Servicio de Coordinación Académica.
 * Comunica con los endpoints del backend accesibles para los roles
 * coordinadora y admin_edificio (gestionar autorizaciones, ambientes y
 * historial de decisiones de novedades).
 */
export const coordinacionService = {
  /**
   * Lista las autorizaciones de novedad (paginado/filtrado).
   * @param {Object} params
   * @returns {Promise<Object>}
   */
  getAutorizaciones: async (params = {}) => {
    const query = new URLSearchParams(params).toString();
    return api.get(`/autorizaciones/${query ? `?${query}` : ''}`);
  },

  /**
   * Actualiza (aprueba/rechaza) una autorización existente.
   * @param {number|string} id
   * @param {Object} data - { estado: 'aprobada'|'rechazada', comentario?: string }
   * @returns {Promise<Object>}
   */
  actualizarAutorizacion: async (id, data) => {
    return api.patch(`/autorizaciones/${id}/`, data);
  },

  /**
   * Obtiene el detalle de una autorización por su ID.
   * @param {number|string} id
   * @returns {Promise<Object>}
   */
  getAutorizacion: async (id) => {
    return api.get(`/autorizaciones/${id}/`);
  },

  /**
   * Lista los ambientes disponibles (coordinación puede listar y editar).
   * @param {Object} params
   * @returns {Promise<Object>}
   */
  getAmbientes: async (params = {}) => {
    const query = new URLSearchParams(params).toString();
    return api.get(`/ambientes/${query ? `?${query}` : ''}`);
  },

  /**
   * Actualiza un ambiente (estado, bloque, piso, responsable, etc.).
   * @param {number|string} id
   * @param {Object} data
   * @returns {Promise<Object>}
   */
  actualizarAmbiente: async (id, data) => {
    return api.patch(`/ambientes/${id}/`, data);
  },

  /**
   * Obtiene el detalle de un ambiente por su ID.
   * @param {number|string} id
   * @returns {Promise<Object>}
   */
  getAmbiente: async (id) => {
    return api.get(`/ambientes/${id}/`);
  },

  /**
   * Lista el historial de cambios de estado de novedades (solo coordinación).
   * @param {Object} params
   * @returns {Promise<Object>}
   */
  getHistorialNovedad: async (params = {}) => {
    const query = new URLSearchParams(params).toString();
    return api.get(`/historial-novedad/${query ? `?${query}` : ''}`);
  },

  /**
   * Obtiene el detalle de un reporte de novedad (para enlazar con autorización).
   * @param {number|string} id
   * @returns {Promise<Object>}
   */
  getReporteNovedad: async (id) => {
    return api.get(`/reportes-novedad/${id}/`);
  },
};

export default coordinacionService;
