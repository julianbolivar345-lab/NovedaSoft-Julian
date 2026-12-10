import { api } from './api';

/**
 * Servicio de Facilitador.
 * Comunica con los endpoints de mallas horarias y ambientes del backend.
 * Permite crear, listar, editar y reasignar horarios de malla y consultar
 * ambientes disponibles para asignación.
 */
export const facilitadorService = {
  /**
   * Lista las mallas horarias (paginado/filtrado).
   * @param {Object} params
   * @returns {Promise<Object>}
   */
  getMallasHorarias: async (params = {}) => {
    const query = new URLSearchParams(params).toString();
    return api.get(`/mallas-horarias/${query ? `?${query}` : ''}`);
  },

  /**
   * Obtiene el detalle de una malla horaria por su ID.
   * @param {number|string} id
   * @returns {Promise<Object>}
   */
  getMallaHoraria: async (id) => {
    return api.get(`/mallas-horarias/${id}/`);
  },

  /**
   * Crea una nueva malla horaria.
   * @param {Object} data - { ambiente, instructor, ficha, programa, competencia, trimestre, jornada, dia_semana, hora_inicio, hora_fin, aprendices_convocados }
   * @returns {Promise<Object>}
   */
  crearMallaHoraria: async (data) => {
    return api.post('/mallas-horarias/', data);
  },

  /**
   * Actualiza una malla horaria existente (horario, ambiente, instructor, etc.).
   * @param {number|string} id
   * @param {Object} data
   * @returns {Promise<Object>}
   */
  actualizarMallaHoraria: async (id, data) => {
    return api.patch(`/mallas-horarias/${id}/`, data);
  },

  /**
   * Elimina una malla horaria.
   * @param {number|string} id
   * @returns {Promise<Object>}
   */
  eliminarMallaHoraria: async (id) => {
    return api.delete(`/mallas-horarias/${id}/`);
  },

  /**
   * Lista los ambientes disponibles para asignación (paginado/filtrado).
   * @param {Object} params
   * @returns {Promise<Object>}
   */
  getAmbientes: async (params = {}) => {
    const query = new URLSearchParams(params).toString();
    return api.get(`/ambientes/${query ? `?${query}` : ''}`);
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
   * Actualiza un ambiente (estado, bloque, piso, responsable, aforo, etc.).
   * @param {number|string} id
   * @param {Object} data
   * @returns {Promise<Object>}
   */
  actualizarAmbiente: async (id, data) => {
    return api.patch(`/ambientes/${id}/`, data);
  },
};

export default facilitadorService;
