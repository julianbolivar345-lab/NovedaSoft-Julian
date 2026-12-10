import { api } from './api';

/**
 * Servicio de Administrador de Edificio (admin_edificio).
 * Comunica con los endpoints del backend accesibles para el rol
 * admin_edificio: reportes de novedad del centro, notificaciones,
 * ambientes (estado/aforo), mantenimientos e historial de novedades.
 */
export const adminEdificioService = {
  /**
   * Lista los reportes de novedad del centro (paginado/filtrado).
   * @param {Object} params
   * @returns {Promise<Object>}
   */
  getReportesNovedad: async (params = {}) => {
    const query = new URLSearchParams(params).toString();
    return api.get(`/reportes-novedad/${query ? `?${query}` : ''}`);
  },

  /**
   * Obtiene el detalle de un reporte de novedad por su ID.
   * @param {number|string} id
   * @returns {Promise<Object>}
   */
  getReporteNovedad: async (id) => {
    return api.get(`/reportes-novedad/${id}/`);
  },

  /**
   * Actualiza un reporte de novedad (estado, solución, etc.).
   * @param {number|string} id
   * @param {Object} data
   * @returns {Promise<Object>}
   */
  actualizarReporteNovedad: async (id, data) => {
    return api.patch(`/reportes-novedad/${id}/`, data);
  },

  /**
   * Lista las notificaciones del usuario autenticado (paginado/filtrado).
   * @param {Object} params
   * @returns {Promise<Object>}
   */
  getNotificaciones: async (params = {}) => {
    const query = new URLSearchParams(params).toString();
    return api.get(`/notificaciones/${query ? `?${query}` : ''}`);
  },

  /**
   * Marca una notificación como leída.
   * @param {number|string} id
   * @param {Object} data - { leida: boolean }
   * @returns {Promise<Object>}
   */
  actualizarNotificacion: async (id, data) => {
    return api.patch(`/notificaciones/${id}/`, data);
  },

  /**
   * Lista los ambientes del centro (paginado/filtrado).
   * @param {Object} params
   * @returns {Promise<Object>}
   */
  getAmbientes: async (params = {}) => {
    const query = new URLSearchParams(params).toString();
    return api.get(`/ambientes/${query ? `?${query}` : ''}`);
  },

  /**
   * Actualiza un ambiente (estado, bloque, piso, responsable, aforo, etc.).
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
   * Lista los mantenimientos del centro (paginado/filtrado).
   * @param {Object} params
   * @returns {Promise<Object>}
   */
  getMantenimientos: async (params = {}) => {
    const query = new URLSearchParams(params).toString();
    return api.get(`/mantenimientos/${query ? `?${query}` : ''}`);
  },

  /**
   * Lista los diagnósticos técnicos del centro (paginado/filtrado).
   * @param {Object} params
   * @returns {Promise<Object>}
   */
  getDiagnosticos: async (params = {}) => {
    const query = new URLSearchParams(params).toString();
    return api.get(`/diagnosticos/${query ? `?${query}` : ''}`);
  },

  /**
   * Crea un mantenimiento para una novedad.
   * @param {Object} data - { novedad, tipo, accion_realizada, repuestos_utilizados?, fecha_inicio, fecha_cierre? }
   * @returns {Promise<Object>}
   */
  crearMantenimiento: async (data) => {
    return api.post('/mantenimientos/', data);
  },

  /**
   * Obtiene el detalle de un mantenimiento por su ID.
   * @param {number|string} id
   * @returns {Promise<Object>}
   */
  getMantenimiento: async (id) => {
    return api.get(`/mantenimientos/${id}/`);
  },

  /**
   * Lista el historial de cambios de estado de novedades.
   * @param {Object} params
   * @returns {Promise<Object>}
   */
  getHistorialNovedad: async (params = {}) => {
    const query = new URLSearchParams(params).toString();
    return api.get(`/historial-novedad/${query ? `?${query}` : ''}`);
  },
};

export default adminEdificioService;
