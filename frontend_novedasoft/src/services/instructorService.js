import { api } from './api';

/**
 * Servicio de instructor.
 * Comunica con los endpoints del backend accesibles para el rol instructor
 * y maneja de forma controlada los endpoints restringidos (403) con estados
 * de permiso vacíos en lugar de romper la UI.
 */
export const instructorService = {
  /**
   * Obtiene las mallas horarias del instructor autenticado.
   * Nota: el backend restringe este endpoint a coordinación/soporte;
   * si el instructor no tiene permiso, se lanza ApiError (403) y la
   * página debe mostrar un estado de permiso vacío.
   * @returns {Promise<Array>}
   */
  getMallasHorarias: async () => {
    return api.get('/mallas-horarias/');
  },

  /**
   * Obtiene los ambientes disponibles.
   * Restringido a coordinación/soporte (403 para instructor).
   * @returns {Promise<Array>}
   */
  getAmbientes: async () => {
    return api.get('/ambientes/');
  },

  /**
   * Obtiene el inventario de equipos.
   * Restringido a coordinación/soporte (403 para instructor).
   * @param {Object} params
   * @returns {Promise<Object>}
   */
  getEquipos: async (params = {}) => {
    const query = new URLSearchParams(params).toString();
    return api.get(`/equipos/${query ? `?${query}` : ''}`);
  },

  /**
   * Lista los reportes de novedad (paginado/filtrado).
   * El instructor puede listar sus propios reportes.
   * @param {Object} params
   * @returns {Promise<Object>}
   */
  getReportesNovedad: async (params = {}) => {
    const query = new URLSearchParams(params).toString();
    return api.get(`/reportes-novedad/${query ? `?${query}` : ''}`);
  },

  /**
   * Crea un nuevo reporte de novedad.
   * @param {Object} data
   * @returns {Promise<Object>}
   */
  crearReporteNovedad: async (data) => {
    return api.post('/reportes-novedad/', data);
  },

  /**
   * Sube evidencias (archivos de imagen) de una novedad mediante FormData.
   * Restringido a soporte/coordinación (403 para instructor).
   * @param {FormData} formData
   * @returns {Promise<Object>}
   */
  subirEvidencia: async (formData) => {
    return api.postForm('/evidencias/', formData);
  },
};

export default instructorService;
