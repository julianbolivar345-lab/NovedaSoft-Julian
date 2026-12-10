import React, { useState, useCallback, useMemo, useEffect, useRef } from 'react';
import { useAlert } from '../../context/AlertContext/AlertContext';
import {
  PageHeader,
  SearchFilterBar,
  FilterPillsRow,
  StatusBadge,
  EmptyState,
  PaginationControls,
  DetailDrawer,
} from '../../components/common';
import Button from '../../components/Button/Button';
import adminEdificioService from '../../services/adminEdificioService';
import './PanelAdminEdificio.css';

const ITEMS_POR_PAGINA = 8;

const ESTADO_LABEL = {
  reportado: 'Reportado',
  en_proceso: 'En Proceso',
  resuelto: 'Resuelto',
  cerrado: 'Cerrado',
};

const ESTADO_VARIANT = {
  reportado: 'bloqueante',
  en_proceso: 'revision',
  resuelto: 'success',
  cerrado: 'default',
};

const NIVEL_LABEL = {
  bajo: 'Bajo',
  medio: 'Medio',
  alto: 'Alto',
  critico: 'Crítico',
};

export const PanelAdminEdificio = () => {
  const { showAlert } = useAlert() || {};

  const [reportes, setReportes] = useState([]);
  const [notificaciones, setNotificaciones] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');

  const [busqueda, setBusqueda] = useState('');
  const [filtroEstado, setFiltroEstado] = useState('todos');
  const [paginaActual, setPaginaActual] = useState(1);

  const searchInputRef = useRef(null);

  // Drawer de acción sobre reporte
  const [reporteActivo, setReporteActivo] = useState(null);
  const [accionActiva, setAccionActiva] = useState(null); // 'solucion' | 'estado'
  const [isSaving, setIsSaving] = useState(false);

  const [resolucionTexto, setResolucionTexto] = useState('');
  const [nuevoEstado, setNuevoEstado] = useState('');

  const cargarDatos = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage('');
    try {
      const [repData, notData] = await Promise.all([
        adminEdificioService.getReportesNovedad({ page_size: 100 }),
        adminEdificioService.getNotificaciones({ leida: 'false', page_size: 100 }),
      ]);

      const reportesList = Array.isArray(repData) ? repData : repData.results || [];
      const notificacionesList = Array.isArray(notData) ? notData : notData.results || [];

      setReportes(reportesList);
      setNotificaciones(notificacionesList);
    } catch (err) {
      setErrorMessage(err?.message || 'No se pudo cargar el panel de administración.');
      setReportes([]);
      setNotificaciones([]);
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
      if (e.key === 'Escape') {
        setReporteActivo(null);
        setAccionActiva(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const reportesFiltrados = useMemo(() => {
    const q = busqueda.toLowerCase().trim();
    return reportes.filter((item) => {
      const coincideEstado =
        filtroEstado === 'todos' || item.estado === filtroEstado;
      const coincideTexto =
        !q ||
        String(item.radicado ?? '').toLowerCase().includes(q) ||
        String(item.instructor?.email ?? item.instructor ?? '').toLowerCase().includes(q) ||
        String(item.ambiente?.codigo ?? item.ambiente ?? '').toLowerCase().includes(q) ||
        String(item.categoria ?? '').toLowerCase().includes(q) ||
        String(item.placa_serial ?? '').toLowerCase().includes(q) ||
        String(item.elemento_afectado ?? '').toLowerCase().includes(q) ||
        String(item.descripcion ?? '').toLowerCase().includes(q);
      return coincideEstado && coincideTexto;
    });
  }, [reportes, filtroEstado, busqueda]);

  useEffect(() => {
    setPaginaActual(1);
  }, [filtroEstado, busqueda]);

  const totalPaginas = Math.max(1, Math.ceil(reportesFiltrados.length / ITEMS_POR_PAGINA));
  const indiceInicio = (paginaActual - 1) * ITEMS_POR_PAGINA;
  const indiceFin = indiceInicio + ITEMS_POR_PAGINA;
  const reportesPaginados = reportesFiltrados.slice(indiceInicio, indiceFin);

  // KPIs del centro
  const kpis = useMemo(() => {
    const total = reportes.length;
    const pendientes = reportes.filter((r) => r.estado === 'reportado').length;
    const enProceso = reportes.filter((r) => r.estado === 'en_proceso').length;
    const resueltos = reportes.filter((r) => r.estado === 'resuelto').length;
    const notificacionesNoLeidas = notificaciones.filter((n) => !n.leida).length;
    return { total, pendientes, enProceso, resueltos, notificacionesNoLeidas };
  }, [reportes, notificaciones]);

  const contadores = useMemo(() => ({
    todos: reportesFiltrados.length,
    reportado: reportesFiltrados.filter((r) => r.estado === 'reportado').length,
    en_proceso: reportesFiltrados.filter((r) => r.estado === 'en_proceso').length,
    resuelto: reportesFiltrados.filter((r) => r.estado === 'resuelto').length,
    cerrado: reportesFiltrados.filter((r) => r.estado === 'cerrado').length,
  }), [reportesFiltrados]);

  const resetFiltros = () => {
    setBusqueda('');
    setFiltroEstado('todos');
  };

  const cerrarDrawer = () => {
    setReporteActivo(null);
    setAccionActiva(null);
    setResolucionTexto('');
    setNuevoEstado('');
  };

  const marcarLeida = async (id) => {
    try {
      await adminEdificioService.actualizarNotificacion(id, { leida: true });
      setNotificaciones((prev) =>
        prev.map((n) => (n.id === id ? { ...n, leida: true } : n))
      );
      showAlert?.({ title: 'Notificación leída', message: 'La notificación se marcó como atendida.', type: 'success' });
    } catch (err) {
      showAlert?.({ title: 'Error', message: err?.message || 'No se pudo marcar la notificación como leída.', type: 'error' });
    }
  };

  const abrirSolucion = (reporte) => {
    setReporteActivo(reporte);
    setAccionActiva('solucion');
    setResolucionTexto(reporte.resolucion_texto || '');
  };

  const abrirEstado = (reporte) => {
    setReporteActivo(reporte);
    setAccionActiva('estado');
    setNuevoEstado(reporte.estado);
  };

  const handleGuardarSolucion = async (e) => {
    e.preventDefault();
    if (!reporteActivo) return;
    if (!resolucionTexto.trim()) {
      showAlert?.({ title: 'Campo requerido', message: 'La solución es obligatoria.', type: 'warning' });
      return;
    }
    setIsSaving(true);
    try {
      await adminEdificioService.actualizarReporteNovedad(reporteActivo.id, {
        resolucion_texto: resolucionTexto.trim(),
      });
      showAlert?.({
        title: 'Solución Registrada',
        message: `Solución registrada para ${reporteActivo.radicado}.`,
        type: 'success',
      });
      cerrarDrawer();
      cargarDatos();
    } catch (err) {
      showAlert?.({
        title: 'Error al registrar solución',
        message: err?.message || 'No se pudo registrar la solución.',
        type: 'error',
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleCambiarEstado = async (e) => {
    e.preventDefault();
    if (!reporteActivo) return;
    setIsSaving(true);
    try {
      await adminEdificioService.actualizarReporteNovedad(reporteActivo.id, {
        estado: nuevoEstado,
        resolucion_texto: resolucionTexto.trim() || undefined,
      });
      showAlert?.({
        title: 'Estado Actualizado',
        message: `${reporteActivo.radicado} pasó a estado ${ESTADO_LABEL[nuevoEstado] || nuevoEstado}.`,
        type: 'success',
      });
      cerrarDrawer();
      cargarDatos();
    } catch (err) {
      showAlert?.({
        title: 'Error al actualizar estado',
        message: err?.message || 'No se pudo cambiar el estado de la novedad.',
        type: 'error',
      });
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading && reportes.length === 0 && notificaciones.length === 0) {
    return (
      <div className="panel-content" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '60vh', color: '#64748B' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '14px' }}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ animation: 'spin 1s linear infinite' }}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <span>Cargando panel de administración...</span>
        </div>
      </div>
    );
  }

  if (errorMessage && reportes.length === 0 && notificaciones.length === 0) {
    return (
      <div className="panel-content" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '60vh', textAlign: 'center', padding: '24px' }}>
        <div style={{ fontSize: '48px', marginBottom: '16px' }}>⚠️</div>
        <h2 style={{ color: '#0F172A', marginBottom: '8px' }}>No se pudo cargar el panel</h2>
        <p style={{ color: '#64748B', maxWidth: '400px', margin: '0 auto 16px' }}>{errorMessage}</p>
        <Button variant="secondary" onClick={cargarDatos}>Reintentar</Button>
      </div>
    );
  }

  const notificacionesNoLeidas = notificaciones.filter((n) => !n.leida);

  return (
    <div className="panel-content">
      <PageHeader
        modulo="ADMINISTRADOR DE EDIFICIO • CIDE SOACHA"
        title="Panel de Administración"
        subtitle="Resumen ejecutivo del centro, notificaciones activas y gestión de soluciones de novedades."
      />

      {/* KPIs superiores */}
      <section className="kpis-row">
        <div className="kpi-card">
          <span className="kpi-label">Total Reportes</span>
          <span className="kpi-valor">{kpis.total}</span>
        </div>
        <div className="kpi-card kpi-pendientes">
          <span className="kpi-label">Pendientes</span>
          <span className="kpi-valor">{kpis.pendientes}</span>
        </div>
        <div className="kpi-card kpi-enproceso">
          <span className="kpi-label">En Proceso</span>
          <span className="kpi-valor">{kpis.enProceso}</span>
        </div>
        <div className="kpi-card kpi-resueltos">
          <span className="kpi-label">Resueltos</span>
          <span className="kpi-valor">{kpis.resueltos}</span>
        </div>
        <div className="kpi-card kpi-notificaciones">
          <span className="kpi-label">Notificaciones No Leídas</span>
          <span className="kpi-valor">{kpis.notificacionesNoLeidas}</span>
        </div>
      </section>

      {/* Bandeja de Notificaciones */}
      <section className="notificaciones-section">
        <div className="section-header">
          <h2 className="section-title">Notificaciones y Alertas Activas</h2>
          <p className="section-subtitle">
            Gestione las notificaciones del centro. Marque como leída cada alerta atendida.
          </p>
        </div>

        <div className="notificaciones-lista">
          {notificacionesNoLeidas.length > 0 ? (
            notificacionesNoLeidas.map((notif) => (
              <div key={notif.id} className="notificacion-card">
                <div className="notificacion-contenido">
                  <div className="notificacion-titulo">{notif.titulo}</div>
                  <div className="notificacion-mensaje">{notif.mensaje}</div>
                  <div className="notificacion-fecha">
                    {notif.creado_en ? new Date(notif.creado_en).toLocaleString('es-CO', {
                      day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit',
                    }) : '—'}
                  </div>
                </div>
                <div className="notificacion-acciones">
                  <StatusBadge
                    estado={notif.leida ? 'Leída' : 'Pendiente'}
                    variant={notif.leida ? 'success' : 'bloqueante'}
                    showDot
                  />
                  <Button
                    variant="ghost"
                    size="small"
                    onClick={() => marcarLeida(notif.id)}
                    disabled={notif.leida}
                  >
                    Marcar leída
                  </Button>
                </div>
              </div>
            ))
          ) : (
            <EmptyState message="No hay notificaciones pendientes." resetLabel="Ver todas las notificaciones" onReset={() => setFiltroEstado('todos')} />
          )}
        </div>
      </section>

      {/* Búsqueda y filtros de reportes */}
      <section className="panel-filters-section">
        <div className="filter-search-row">
          <SearchFilterBar
            value={busqueda}
            onChange={setBusqueda}
            onClear={resetFiltros}
            placeholder="Buscar por radicado, ambiente, categoría o descripción..."
            inputRef={searchInputRef}
          />
        </div>
        <div className="filter-pills-container">
          <FilterPillsRow
            items={[
              { key: 'todos', label: 'Todos', count: contadores.todos },
              { key: 'reportado', label: 'Reportado', count: contadores.reportado, dotColor: '#ba1a1a' },
              { key: 'en_proceso', label: 'En Proceso', count: contadores.en_proceso, dotColor: '#3c627f' },
              { key: 'resuelto', label: 'Resuelto', count: contadores.resuelto, dotColor: '#39a900' },
              { key: 'cerrado', label: 'Cerrado', count: contadores.cerrado },
            ]}
            activeKey={filtroEstado}
            onChange={setFiltroEstado}
          />
        </div>
      </section>

      {/* Tabla de reportes del centro */}
      <section className="panel-table-card">
        <div className="table-responsive">
          <table className="panel-table">
            <thead>
              <tr>
                <th>RADICADO / FECHA</th>
                <th>AMBIENTE / FICHA</th>
                <th>CATEGORÍA / IMPACTO</th>
                <th>ESTADO</th>
                <th className="text-right">ACCIONES</th>
              </tr>
            </thead>
            <tbody>
              {reportesPaginados.length > 0 ? (
                reportesPaginados.map((item) => (
                  <tr key={item.id}>
                    <td data-label="Radicado / Fecha">
                      <div>
                        <div className="radicado-code">{item.radicado}</div>
                        <div className="fecha-row">
                          <span>
                            {item.fecha_reporte ? new Date(item.fecha_reporte).toLocaleString('es-CO', {
                              day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit',
                            }) : '—'}
                          </span>
                        </div>
                      </div>
                    </td>

                    <td data-label="Ambiente / Ficha">
                      <div>
                        <div className="cell-title">
                          {typeof item.ambiente === 'object' ? item.ambiente?.codigo || item.ambiente?.nombre || '—' : item.ambiente || '—'}
                        </div>
                        <div className="cell-sub">Ficha: {item.ficha || '—'}</div>
                      </div>
                    </td>

                    <td data-label="Categoría / Impacto">
                      <div>
                        <div className="motivo-title">{item.categoria || 'General'}</div>
                        <span className={`impact-tag impact-${item.nivel_impacto || 'medio'}`}>
                          {NIVEL_LABEL[item.nivel_impacto || 'medio']}
                        </span>
                      </div>
                    </td>

                    <td data-label="Estado">
                      <StatusBadge
                        estado={ESTADO_LABEL[item.estado] || item.estado}
                        variant={ESTADO_VARIANT[item.estado] || 'default'}
                        showDot
                      />
                    </td>

                    <td data-label="Acciones" className="text-right actions-cell">
                      <div className="actions-group">
                        <Button variant="ghost" size="small" onClick={() => abrirSolucion(item)} title="Dar solución">
                          <span className="btn-icon">✅</span><span>Solución</span>
                        </Button>
                        <Button variant="primary" size="small" onClick={() => abrirEstado(item)} title="Actualizar Estado">
                          <span>Estado</span>
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={5} className="empty-table-cell">
                    <EmptyState
                      message="No se encontraron reportes con los filtros actuales."
                      onReset={resetFiltros}
                      resetLabel="Mostrar todos los reportes"
                    />
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="table-footer">
          <div className="pagination-summary">
            Mostrando <strong>{reportesFiltrados.length === 0 ? 0 : indiceInicio + 1} - {Math.min(indiceFin, reportesFiltrados.length)}</strong> de <strong>{reportesFiltrados.length}</strong> reportes
          </div>
          <PaginationControls
            paginaActual={paginaActual}
            totalPaginas={totalPaginas}
            onPageChange={setPaginaActual}
            resumen=""
          />
        </div>
      </section>

      {/* DRAWER: Dar Solución */}
      {reporteActivo && accionActiva === 'solucion' && (
        <DetailDrawer
          isOpen
          onClose={cerrarDrawer}
          title="Registrar Solución de Novedad"
          subtitle={`Radicado: ${reporteActivo.radicado}`}
          radicado={reporteActivo.radicado}
          footerActions={
            <div className="drawer-footer-actions">
              <Button variant="secondary" onClick={cerrarDrawer} disabled={isSaving}>
                Cancelar
              </Button>
              <Button variant="primary" type="button" onClick={(e) => handleGuardarSolucion(e)} disabled={isSaving || !resolucionTexto.trim()}>
                {isSaving ? 'Guardando...' : 'Registrar Solución'}
              </Button>
            </div>
          }
        >
          <form className="drawer-form" onSubmit={handleGuardarSolucion}>
            <div className="form-group">
              <label className="form-label">Descripción de la Solución <span className="req">*</span></label>
              <textarea
                className="form-textarea"
                rows="5"
                value={resolucionTexto}
                onChange={(e) => setResolucionTexto(e.target.value)}
                placeholder="Describa la solución aplicada a la novedad..."
                required
              />
            </div>

            <div className="form-group meta-info">
              <label className="form-label">Información de la Novedad</label>
              <div className="meta-row">
                <span><strong>Radicado:</strong> {reporteActivo.radicado}</span>
                <span><strong>Estado actual:</strong> <StatusBadge estado={ESTADO_LABEL[reporteActivo.estado]} variant={ESTADO_VARIANT[reporteActivo.estado]} /></span>
              </div>
              <div className="meta-row">
                <span><strong>Categoría:</strong> {reporteActivo.categoria || 'General'}</span>
                <span><strong>Nivel Impacto:</strong> {NIVEL_LABEL[reporteActivo.nivel_impacto]}</span>
              </div>
            </div>
          </form>
        </DetailDrawer>
      )}

      {/* DRAWER: Cambiar Estado */}
      {reporteActivo && accionActiva === 'estado' && (
        <DetailDrawer
          isOpen
          onClose={cerrarDrawer}
          title="Actualizar Estado de la Novedad"
          subtitle={`Radicado: ${reporteActivo.radicado}`}
          radicado={reporteActivo.radicado}
          footerActions={
            <div className="drawer-footer-actions">
              <Button variant="secondary" onClick={cerrarDrawer} disabled={isSaving}>
                Cancelar
              </Button>
              <Button variant="primary" type="button" onClick={(e) => handleCambiarEstado(e)} disabled={isSaving}>
                {isSaving ? 'Actualizando...' : 'Cambiar Estado'}
              </Button>
            </div>
          }
        >
          <form className="drawer-form" onSubmit={handleCambiarEstado}>
            <div className="form-group">
              <label className="form-label">Estado Nuevo <span className="req">*</span></label>
              <select
                className="form-select"
                value={nuevoEstado}
                onChange={(e) => setNuevoEstado(e.target.value)}
                required
              >
                <option value="en_proceso">En Proceso</option>
                <option value="resuelto">Resuelto</option>
                <option value="cerrado">Cerrado</option>
              </select>
            </div>

            {(nuevoEstado === 'resuelto' || nuevoEstado === 'cerrado') && (
              <div className="form-group">
                <label className="form-label">Texto de Resolución <span className="req">*</span></label>
                <textarea
                  className="form-textarea"
                  rows="3"
                  value={resolucionTexto}
                  onChange={(e) => setResolucionTexto(e.target.value)}
                  placeholder="Describa la resolución aplicada..."
                  required
                />
              </div>
            )}

            <div className="form-group meta-info">
              <label className="form-label">Información Actual</label>
              <div className="meta-row">
                <span><strong>Radicado:</strong> {reporteActivo.radicado}</span>
                <span><strong>Estado actual:</strong> <StatusBadge estado={ESTADO_LABEL[reporteActivo.estado]} variant={ESTADO_VARIANT[reporteActivo.estado]} /></span>
              </div>
            </div>
          </form>
        </DetailDrawer>
      )}
    </div>
  );
};

export default PanelAdminEdificio;
