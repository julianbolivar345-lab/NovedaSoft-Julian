import { api } from './api';

/**
 * Servicio de Soporte Técnico (soporte_tecnico).
 * Comunica con los endpoints de reportes de novedad, diagnósticos y
 * mantenimientos accesibles para el rol soporte_tecnico del backend.
 */
export const soporteService = {
  /**
   * Lista los reportes de novedad (paginado/filtrado).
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
   * Actualiza un reporte de novedad (incluye cambio de estado).
   * @param {number|string} id
   * @param {Object} data
   * @returns {Promise<Object>}
   */
  actualizarReporteNovedad: async (id, data) => {
    return api.patch(`/reportes-novedad/${id}/`, data);
  },

  /**
   * Crea un diagnóstico técnico para una novedad.
   * @param {Object} data - { novedad, hallazgos, sla_restante? }
   * @returns {Promise<Object>}
   */
  crearDiagnostico: async (data) => {
    return api.post('/diagnosticos/', data);
  },

  /**
   * Lista los diagnósticos (paginado/filtrado).
   * @param {Object} params
   * @returns {Promise<Object>}
   */
  getDiagnosticos: async (params = {}) => {
    const query = new URLSearchParams(params).toString();
    return api.get(`/diagnosticos/${query ? `?${query}` : ''}`);
  },

  /**
   * Obtiene el detalle de un diagnóstico por su ID.
   * @param {number|string} id
   * @returns {Promise<Object>}
   */
  getDiagnostico: async (id) => {
    return api.get(`/diagnosticos/${id}/`);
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
   * Lista los mantenimientos (paginado/filtrado).
   * @param {Object} params
   * @returns {Promise<Object>}
   */
  getMantenimientos: async (params = {}) => {
    const query = new URLSearchParams(params).toString();
    return api.get(`/mantenimientos/${query ? `?${query}` : ''}`);
  },

  /**
   * Obtiene el detalle de un mantenimiento por su ID.
   * @param {number|string} id
   * @returns {Promise<Object>}
   */
  getMantenimiento: async (id) => {
    return api.get(`/mantenimientos/${id}/`);
  },
};

export default soporteService;
