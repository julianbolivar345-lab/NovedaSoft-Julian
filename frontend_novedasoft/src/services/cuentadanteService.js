import { api } from './api';

/**
 * Servicio de Cuentadante.
 * Comunica con los endpoints de inventario y novedades del backend.
 * Nota: los endpoints de inventario (/equipos, /placas, /actas) están
 * restringidos a coordinación/soporte en el backend; si el cuentadante
 * no tiene permiso, se lanza ApiError (403) y la página debe mostrar
 * un estado de permiso vacío en lugar de romper la UI.
 */
export const cuentadanteService = {
  /**
   * Lista los equipos de inventario (paginado/filtrado).
   * El cuentadante puede filtrar por su cuenta de cuentadante.
   * @param {Object} params
   * @returns {Promise<Object>}
   */
  getEquipos: async (params = {}) => {
    const query = new URLSearchParams(params).toString();
    return api.get(`/equipos/${query ? `?${query}` : ''}`);
  },

  /**
   * Obtiene el detalle de un equipo por su ID.
   * @param {number|string} id
   * @returns {Promise<Object>}
   */
  getEquipo: async (id) => {
    return api.get(`/equipos/${id}/`);
  },

  /**
   * Actualiza un equipo (estado operativo, observaciones).
   * @param {number|string} id
   * @param {Object} data
   * @returns {Promise<Object>}
   */
  actualizarEquipo: async (id, data) => {
    return api.patch(`/equipos/${id}/`, data);
  },

  /**
   * Lista las placas de identificación de activos (paginado/filtrado).
   * @param {Object} params
   * @returns {Promise<Object>}
   */
  getPlacas: async (params = {}) => {
    const query = new URLSearchParams(params).toString();
    return api.get(`/placas/${query ? `?${query}` : ''}`);
  },

  /**
   * Lista las actas de corresponsabilidad (paginado/filtrado).
   * @param {Object} params
   * @returns {Promise<Object>}
   */
  getActas: async (params = {}) => {
    const query = new URLSearchParams(params).toString();
    return api.get(`/actas/${query ? `?${query}` : ''}`);
  },

  /**
   * Obtiene el detalle de una acta por su ID.
   * @param {number|string} id
   * @returns {Promise<Object>}
   */
  getActa: async (id) => {
    return api.get(`/actas/${id}/`);
  },

  /**
   * Actualiza una acta (firmada, observaciones).
   * @param {number|string} id
   * @param {Object} data
   * @returns {Promise<Object>}
   */
  actualizarActa: async (id, data) => {
    return api.patch(`/actas/${id}/`, data);
  },

  /**
   * Lista los reportes de novedad vinculados a equipos/placas.
   * @param {Object} params
   * @returns {Promise<Object>}
   */
  getReportesNovedad: async (params = {}) => {
    const query = new URLSearchParams(params).toString();
    return api.get(`/reportes-novedad/${query ? `?${query}` : ''}`);
  },

  /**
   * Crea un reporte de novedad vinculado a un bien del cuentadante.
   * @param {Object} data
   * @returns {Promise<Object>}
   */
  crearReporteNovedad: async (data) => {
    return api.post('/reportes-novedad/', data);
  },

  /**
   * Lista los registros de auditoría (trazabilidad de cambios).
   * @param {Object} params
   * @returns {Promise<Object>}
   */
  getAuditoria: async (params = {}) => {
    const query = new URLSearchParams(params).toString();
    return api.get(`/auditoria/${query ? `?${query}` : ''}`);
  },
};

export default cuentadanteService;
