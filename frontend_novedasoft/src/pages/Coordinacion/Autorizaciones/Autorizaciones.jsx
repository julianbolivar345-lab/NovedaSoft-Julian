import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { useAlert } from '../../../context/AlertContext/AlertContext';
import Button from '../../../components/Button/Button';
import coordinacionService from '../../../services/coordinacionService';
import { api } from '../../../services/api';
import './Autorizaciones.css';

const ITEMS_POR_PAGINA = 5;

// Mapea el estado de autorización del backend a la categoría/etiqueta de la UI.
const ESTADO_BACKEND_A_CATEGORIA = {
  pendiente: 'pendiente',
  aprobada: 'aprobada',
  rechazada: 'rechazada',
};

const NIVEL_URGENCIA = {
  alto: 'Alta • Bloqueante Formativo',
  critico: 'Crítica • Bloqueante Formativo',
  medio: 'Media • Continuidad Práctica',
  bajo: 'Baja • Soporte Visual',
};

const CATEGORIA_TITULO = {
  reemplazo: 'Reemplazo de Equipo',
  ambiente: 'Cambio de Ambiente',
  mantenimiento: 'Mantenimiento Preventivo',
  otros: 'Solicitud General',
};

export const Autorizaciones = () => {
  const { showAlert } = useAlert() || {};

  const [autorizaciones, setAutorizaciones] = useState([]);
  const [reportesMap, setReportesMap] = useState({});
  const [ambientesMap, setAmbientesMap] = useState({});
  const [usuariosMap, setUsuariosMap] = useState({});
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');

  const [busqueda, setBusqueda] = useState('');
  const [filtroCategoria, setFiltroCategoria] = useState('todas');
  const [paginaActual, setPaginaActual] = useState(1);

  // Estados del Drawer de Evaluación
  const [solicitudActiva, setSolicitudActiva] = useState(null);
  const [decision, setDecision] = useState('aprobar');
  const [ambienteDestino, setAmbienteDestino] = useState('Amb 202 - Telecomunicaciones');
  const [observacion, setObservacion] = useState('');
  const [isDeciding, setIsDeciding] = useState(false);

  const searchInputRef = useRef(null);

  // Cargar datos del backend
  const cargarDatos = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage('');
    try {
      // Autorizaciones pendientes (coordinación puede ver todas)
      const authData = await coordinacionService.getAutorizaciones({ estado: 'pendiente' });
      const authList = Array.isArray(authData) ? authData : authData.results || [];

      // Reportes de novedad para enriquecer cada autorización (page_size alto para no truncar enriquecimiento)
      const reportesRaw = await api.get('/reportes-novedad/?page_size=100');
      const reportesList = Array.isArray(reportesRaw) ? reportesRaw : reportesRaw.results || [];
      const reportesMap = {};
      reportesList.forEach((r) => { reportesMap[r.id] = r; });

      // Ambientes para mostrar nombre legible (page_size alto para no truncar enriquecimiento)
      const ambRaw = await api.get('/ambientes/?page_size=100');
      const ambientesList = Array.isArray(ambRaw) ? ambRaw : ambRaw.results || [];
      const ambientesMap = {};
      ambientesList.forEach((a) => { ambientesMap[a.id] = a; });

      // Usuarios (instructores/aprobadores) (page_size alto para no truncar enriquecimiento)
      const userRaw = await api.get('/usuarios/?page_size=100');
      const usuariosList = Array.isArray(userRaw) ? userRaw : userRaw.results || [];
      const usuariosMap = {};
      usuariosList.forEach((u) => { usuariosMap[u.id] = u; });

      setReportesMap(reportesMap);
      setAmbientesMap(ambientesMap);
      setUsuariosMap(usuariosMap);
      setAutorizaciones(authList);
    } catch (err) {
      const es403 = String(err?.message || '').includes('403');
      setErrorMessage(es403
        ? 'No tienes permiso para consultar la bandeja de autorizaciones. Esta función está disponible para Coordinación y Administración de Edificio.'
        : err?.message || 'No se pudo cargar la bandeja de autorizaciones.');
      setAutorizaciones([]);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    cargarDatos();
  }, [cargarDatos]);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
      if (e.key === 'Escape' && solicitudActiva) {
        setSolicitudActiva(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [solicitudActiva]);

  // Construir solicitudes enriquecidas a partir de autorizaciones + reportes
  const solicitudes = useMemo(() => {
    return autorizaciones.map((auth) => {
      const reporte = reportesMap[auth.novedad] || {};
      const ambiente = ambientesMap[reporte.ambiente] || {};
      const instructor = usuariosMap[reporte.instructor] || {};
      const codigoAmbiente = ambiente.codigo || `Amb ${reporte.ambiente}`;
      const nombreAmbiente = ambiente.nombre || '';
      return {
        id: auth.id,
        radicado: reporte.radicado || `NOV-${reporte.id}`,
        fecha: reporte.fecha_reporte ? new Date(reporte.fecha_reporte).toLocaleString('es-CO', {
          day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit',
        }) : '—',
        ambiente: `${codigoAmbiente} - ${nombreAmbiente}`.replace(/ - $/, '') || '—',
        ficha: reporte.ficha || '—',
        elemento: reporte.elemento_afectado || '—',
        placa: reporte.placa_serial || '—',
        categoria: reporte.categoria || 'otros',
        tituloSolicitud: CATEGORIA_TITULO[reporte.categoria] || 'Solicitud',
        resumenMotivo: reporte.descripcion || '—',
        diagnosticoTI: reporte.resolucion_texto || 'Sin diagnóstico técnico registrado.',
        instructorReporta: instructor.email || instructor.username || '—',
        urgencia: NIVEL_URGENCIA[reporte.nivel_impacto] || 'Media • Continuidad Práctica',
        estadoAuth: auth.estado,
        novedadId: reporte.id,
      };
    });
  }, [autorizaciones, reportesMap, ambientesMap, usuariosMap]);

  const contadores = useMemo(
    () => ({
      todas: solicitudes.length,
      reemplazo: solicitudes.filter((s) => s.categoria === 'reemplazo').length,
      ambiente: solicitudes.filter((s) => s.categoria === 'ambiente').length,
    }),
    [solicitudes]
  );

  const solicitudesFiltradas = useMemo(() => {
    const q = busqueda.toLowerCase().trim();
    return solicitudes.filter((item) => {
      const coincideCat = filtroCategoria === 'todas' || item.categoria === filtroCategoria;
      const coincideTexto =
        !q ||
        item.radicado.toLowerCase().includes(q) ||
        item.ambiente.toLowerCase().includes(q) ||
        item.ficha.toLowerCase().includes(q) ||
        item.elemento.toLowerCase().includes(q) ||
        item.placa.toLowerCase().includes(q) ||
        item.tituloSolicitud.toLowerCase().includes(q);
      return coincideCat && coincideTexto;
    });
  }, [solicitudes, filtroCategoria, busqueda]);

  useEffect(() => {
    setPaginaActual(1);
  }, [filtroCategoria, busqueda]);

  const totalPaginas = Math.max(1, Math.ceil(solicitudesFiltradas.length / ITEMS_POR_PAGINA));
  const indiceInicio = (paginaActual - 1) * ITEMS_POR_PAGINA;
  const indiceFin = indiceInicio + ITEMS_POR_PAGINA;
  const solicitudesPaginadas = solicitudesFiltradas.slice(indiceInicio, indiceFin);

  const abrirEvaluacion = (solicitud) => {
    setSolicitudActiva(solicitud);
    setDecision(solicitud.categoria === 'ambiente' ? 'reasignar' : 'aprobar');
    setObservacion('');
    setAmbienteDestino('Amb 202 - Telecomunicaciones');
  };

  const handleConfirmarDecision = async (e) => {
    e.preventDefault();
    if (!solicitudActiva) return;

    setIsDeciding(true);
    try {
      const estadoBackend =
        decision === 'rechazar' ? 'rechazada' : 'aprobada';

      await coordinacionService.actualizarAutorizacion(solicitudActiva.id, {
        estado: estadoBackend,
        comentario: observacion.trim() || `Decisión de coordinación: ${decision}.`,
      });

      const accionTexto =
        decision === 'aprobar'
          ? 'Reemplazo aprobado y notificado a Almacén'
          : decision === 'reasignar'
          ? `Ambiente reasignado a ${ambienteDestino}`
          : 'Solicitud rechazada con observaciones';

      setAutorizaciones((prev) =>
        prev.filter((a) => a.id !== solicitudActiva.id)
      );

      showAlert?.({
        title: 'Decisión Registrada',
        message: `${solicitudActiva.radicado}: ${accionTexto}.`,
        type: decision === 'rechazar' ? 'warning' : 'success',
      });

      setSolicitudActiva(null);
      setDecision('aprobar');
      setObservacion('');
    } catch (err) {
      showAlert?.({
        title: 'Error al decidir',
        message: err?.message || 'No se pudo registrar la decisión. Intente nuevamente.',
        type: 'error',
      });
    } finally {
      setIsDeciding(false);
    }
  };

  if (isLoading && autorizaciones.length === 0) {
    return (
      <div className="coord-content" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '60vh', color: '#64748B' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '14px' }}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ animation: 'spin 1s linear infinite' }}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <span>Cargando bandeja de autorizaciones...</span>
        </div>
      </div>
    );
  }

  if (errorMessage && autorizaciones.length === 0) {
    return (
      <div className="coord-content" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '60vh', textAlign: 'center', padding: '24px' }}>
        <div style={{ fontSize: '48px', marginBottom: '16px' }}>⚠️</div>
        <h2 style={{ color: '#0F172A', marginBottom: '8px' }}>No se pudo cargar la bandeja</h2>
        <p style={{ color: '#64748B', maxWidth: '400px', margin: '0 auto 16px' }}>{errorMessage}</p>
      </div>
    );
  }

  return (
    <div className="coord-content">
      <div className="page-header">
        <div className="nsw-eyebrow-pill">
          <span className="nsw-dot green" />
          <span>COORDINACIÓN ACADÉMICA • CIDE SOACHA</span>
        </div>
        <h1 className="page-title">Bandeja de Autorizaciones</h1>
        <p className="page-subtitle">
          Revisión y aprobación de solicitudes de reemplazo de equipos y reasignación de ambientes.
        </p>
      </div>

      {/* Buscador y Filtros */}
      <section className="auth-filters-section">
        <div className="search-box-wrapper">
          <svg className="search-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#94A3B8" strokeWidth="2">
            <circle cx="11" cy="11" r="8" />
            <line x1="21" y1="21" x2="16.65" y2="16.65" />
          </svg>
          <input
            ref={searchInputRef}
            type="text"
            className="search-input-white"
            placeholder="Buscar por radicado, ambiente o equipo..."
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
          />
          {busqueda && (
            <button type="button" className="clear-search-btn" onClick={() => setBusqueda('')}>
              ✕
            </button>
          )}
          <div className="shortcut-hint-mono hide-mobile">Ctrl + K</div>
        </div>

        <div className="filter-pills-row">
          <button
            type="button"
            className={`filter-pill ${filtroCategoria === 'todas' ? 'active-all' : ''}`}
            onClick={() => setFiltroCategoria('todas')}
          >
            <span>Todas</span>
            <span className="pill-count">{contadores.todas}</span>
          </button>

          <button
            type="button"
            className={`filter-pill ${filtroCategoria === 'reemplazo' ? 'active-status' : ''}`}
            onClick={() => setFiltroCategoria('reemplazo')}
          >
            <span>Por Reemplazo de Equipo</span>
            <span className="pill-count">{contadores.reemplazo}</span>
          </button>

          <button
            type="button"
            className={`filter-pill ${filtroCategoria === 'ambiente' ? 'active-status' : ''}`}
            onClick={() => setFiltroCategoria('ambiente')}
          >
            <span>Por Cambio de Ambiente</span>
            <span className="pill-count">{contadores.ambiente}</span>
          </button>
        </div>
      </section>

      {/* Tabla Responsiva de Autorizaciones */}
      <section className="auth-table-card">
        <div className="table-responsive">
          <table className="auth-table">
            <thead>
              <tr>
                <th>RADICADO / FECHA</th>
                <th>AMBIENTE / FICHA</th>
                <th>ELEMENTO / PLACA SENA</th>
                <th>SOLICITUD / MOTIVO</th>
                <th className="text-right">ACCIONES</th>
              </tr>
            </thead>
            <tbody>
              {solicitudesPaginadas.length > 0 ? (
                solicitudesPaginadas.map((item) => (
                  <tr key={item.id}>
                    <td data-label="Radicado / Fecha">
                      <div>
                        <div className="radicado-code">{item.radicado}</div>
                        <div className="fecha-row">
                          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#94A3B8" strokeWidth="2">
                            <circle cx="12" cy="12" r="10" />
                            <polyline points="12 6 12 12 16 14" />
                          </svg>
                          <span>{item.fecha}</span>
                        </div>
                      </div>
                    </td>

                    <td data-label="Ambiente / Ficha">
                      <div>
                        <div className="cell-title">{item.ambiente}</div>
                        <div className="cell-sub">{item.ficha}</div>
                      </div>
                    </td>

                    <td data-label="Elemento / Placa">
                      <div>
                        <div className="cell-element">{item.elemento}</div>
                        <span className="placa-badge">{item.placa}</span>
                      </div>
                    </td>

                    <td data-label="Solicitud / Motivo" className="motivo-cell">
                      <div>
                        <div className="motivo-title">{item.tituloSolicitud}</div>
                        <p className="motivo-desc">{item.resumenMotivo}</p>
                      </div>
                    </td>

                    <td data-label="Acciones" className="text-right">
                      <Button
                        variant="primary"
                        className="btn-evaluar-mobile"
                        onClick={() => abrirEvaluacion(item)}
                      >
                        <span>Evaluar</span>
                        <span>›</span>
                      </Button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="5" className="empty-table-cell">
                    <p>No hay solicitudes pendientes con los filtros actuales.</p>
                    {(busqueda || filtroCategoria !== 'todas') && (
                      <Button
                        variant="secondary"
                        onClick={() => {
                          setBusqueda('');
                          setFiltroCategoria('todas');
                        }}
                      >
                        Mostrar todas las solicitudes
                      </Button>
                    )}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Footer de Paginación */}
        <div className="table-footer">
          <div className="pagination-summary">
            Mostrando{' '}
            <strong>
              {solicitudesFiltradas.length === 0 ? 0 : indiceInicio + 1} -{' '}
              {Math.min(indiceFin, solicitudesFiltradas.length)}
            </strong>{' '}
            de <strong>{solicitudesFiltradas.length}</strong> solicitudes pendientes
          </div>

          <div className="pagination-controls-compact">
            <button
              type="button"
              className="page-arrow-btn"
              disabled={paginaActual === 1}
              onClick={() => setPaginaActual((p) => Math.max(1, p - 1))}
              aria-label="Página anterior"
            >
              ‹
            </button>

            {Array.from({ length: totalPaginas }, (_, i) => i + 1).map((num) => (
              <button
                key={num}
                type="button"
                className={`page-num-btn ${paginaActual === num ? 'active' : ''}`}
                onClick={() => setPaginaActual(num)}
              >
                {num}
              </button>
            ))}

            <button
              type="button"
              className="page-arrow-btn"
              disabled={paginaActual === totalPaginas}
              onClick={() => setPaginaActual((p) => Math.min(totalPaginas, p + 1))}
              aria-label="Página siguiente"
            >
              ›
            </button>
          </div>
        </div>
      </section>

      {/* DRAWER LATERAL DESLIZANTE DE EVALUACIÓN */}
      {solicitudActiva && (
        <div className="drawer-overlay" onClick={() => setSolicitudActiva(null)}>
          <aside className="drawer-panel" onClick={(e) => e.stopPropagation()}>
            <div className="drawer-header">
              <div>
                <span className="drawer-radicado">{solicitudActiva.radicado}</span>
                <h3>Evaluación de Solicitud</h3>
                <p>
                  {solicitudActiva.ambiente} • {solicitudActiva.ficha}
                </p>
              </div>
              <button
                type="button"
                className="drawer-close-btn"
                onClick={() => setSolicitudActiva(null)}
              >
                ✕
              </button>
            </div>

            <form className="drawer-body" onSubmit={handleConfirmarDecision}>
              <div className="drawer-box-info">
                <div className="drawer-info-row">
                  <span>Elemento / Placa:</span>
                  <strong>
                    {solicitudActiva.elemento} ({solicitudActiva.placa})
                  </strong>
                </div>
                <div className="drawer-info-row">
                  <span>Instructor solicitante:</span>
                  <strong>{solicitudActiva.instructorReporta}</strong>
                </div>
                <div className="drawer-info-row">
                  <span>Nivel de impacto:</span>
                  <span className="impact-tag">{solicitudActiva.urgencia}</span>
                </div>

                <div className="drawer-peritaje">
                  <label>DICTAMEN DE SOPORTE TÉCNICO TI</label>
                  <p>{solicitudActiva.diagnosticoTI}</p>
                </div>
              </div>

              <div className="drawer-form-group">
                <label className="group-label">
                  Resolución de Coordinación Académica <span className="req">*</span>
                </label>

                <label className={`decision-option ${decision === 'aprobar' ? 'selected' : ''}`}>
                  <input
                    type="radio"
                    name="decision"
                    value="aprobar"
                    checked={decision === 'aprobar'}
                    onChange={(e) => setDecision(e.target.value)}
                    disabled={isDeciding}
                  />
                  <div>
                    <strong>Aprobar Reemplazo de Equipo</strong>
                    <span>Autoriza a Almacén / Cuentadante la reposición del activo.</span>
                  </div>
                </label>

                <label className={`decision-option ${decision === 'reasignar' ? 'selected' : ''}`}>
                  <input
                    type="radio"
                    name="decision"
                    value="reasignar"
                    checked={decision === 'reasignar'}
                    onChange={(e) => setDecision(e.target.value)}
                    disabled={isDeciding}
                  />
                  <div>
                    <strong>Reasignar Ambiente Temporal</strong>
                    <span>Traslada la ficha a un aula disponible mientras se repara.</span>
                  </div>
                </label>

                <label className={`decision-option ${decision === 'rechazar' ? 'selected-reject' : ''}`}>
                  <input
                    type="radio"
                    name="decision"
                    value="rechazar"
                    checked={decision === 'rechazar'}
                    onChange={(e) => setDecision(e.target.value)}
                    disabled={isDeciding}
                  />
                  <div>
                    <strong>Rechazar / Devolver Solicitud</strong>
                    <span>No procede reemplazo ni traslado; requiere revisión adicional.</span>
                  </div>
                </label>
              </div>

              {decision === 'reasignar' && (
                <div className="drawer-form-group">
                  <label className="group-label">Ambiente Disponible Destino</label>
                  <select
                    className="drawer-select"
                    value={ambienteDestino}
                    onChange={(e) => setAmbienteDestino(e.target.value)}
                    disabled={isDeciding}
                  >
                    <option value="Amb 202 - Telecomunicaciones">
                      Amb 202 - Telecomunicaciones (Disponible)
                    </option>
                    <option value="Amb 301 - Lab Software">
                      Amb 301 - Lab Software (Disponible)
                    </option>
                    <option value="Amb 305 - Lab TIDC I">
                      Amb 305 - Lab TIDC I (Disponible)
                    </option>
                  </select>
                </div>
              )}

              <div className="drawer-form-group">
                <label className="group-label">
                  Observación / Acta de Decisión <span className="req">*</span>
                </label>
                <textarea
                  className="drawer-textarea"
                  rows="3"
                  placeholder="Escriba la justificación oficial para el historial de decisiones..."
                  value={observacion}
                  onChange={(e) => setObservacion(e.target.value)}
                  required
                  disabled={isDeciding}
                />
              </div>

              <div className="drawer-footer">
                <Button variant="secondary" onClick={() => setSolicitudActiva(null)} disabled={isDeciding}>
                  Cancelar
                </Button>
                <Button variant="primary" type="submit" disabled={isDeciding || !observacion.trim()}>
                  {isDeciding ? 'Procesando...' : 'Confirmar Decisión'}
                </Button>
              </div>
            </form>
          </aside>
        </div>
      )}
    </div>
  );
};

export default Autorizaciones;
