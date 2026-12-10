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
import './GestionInfraestructura.css';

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

export const GestionInfraestructura = () => {
  const { showAlert } = useAlert() || {};

  const [reportes, setReportes] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');

  const [busqueda, setBusqueda] = useState('');
  const [filtroEstado, setFiltroEstado] = useState('todos');
  const [filtroNivel, setFiltroNivel] = useState('todos');
  const [paginaActual, setPaginaActual] = useState(1);

  const searchInputRef = useRef(null);

  // Drawer de intervención
  const [reporteActivo, setReporteActivo] = useState(null);
  const [accionActiva, setAccionActiva] = useState(null); // 'solucion' | 'intervencion' | 'estado'
  const [isSaving, setIsSaving] = useState(false);

  const [resolucionTexto, setResolucionTexto] = useState('');
  const [nuevoEstado, setNuevoEstado] = useState('');
  const [tipoIntervencion, setTipoIntervencion] = useState('');
  const [accionRealizada, setAccionRealizada] = useState('');
  const [repuestos, setRepuestos] = useState('');

  const cargarReportes = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage('');
    try {
      const data = await adminEdificioService.getReportesNovedad({ page_size: 100 });
      const list = Array.isArray(data) ? data : data.results || [];
      setReportes(list);
    } catch (err) {
      setErrorMessage(err?.message || 'No se pudo cargar la bandeja de infraestructura.');
      setReportes([]);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    cargarReportes();
  }, [cargarReportes]);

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
      const coincideEstado = filtroEstado === 'todos' || item.estado === filtroEstado;
      const coincideNivel = filtroNivel === 'todos' || item.nivel_impacto === filtroNivel;
      const coincideTexto =
        !q ||
        String(item.radicado ?? '').toLowerCase().includes(q) ||
        String(item.instructor?.email ?? item.instructor ?? '').toLowerCase().includes(q) ||
        String(item.ambiente?.codigo ?? item.ambiente ?? '').toLowerCase().includes(q) ||
        String(item.categoria ?? '').toLowerCase().includes(q) ||
        String(item.placa_serial ?? '').toLowerCase().includes(q) ||
        String(item.elemento_afectado ?? '').toLowerCase().includes(q) ||
        String(item.descripcion ?? '').toLowerCase().includes(q);
      return coincideEstado && coincideNivel && coincideTexto;
    });
  }, [reportes, filtroEstado, filtroNivel, busqueda]);

  useEffect(() => {
    setPaginaActual(1);
  }, [filtroEstado, filtroNivel, busqueda]);

  const totalPaginas = Math.max(1, Math.ceil(reportesFiltrados.length / ITEMS_POR_PAGINA));
  const indiceInicio = (paginaActual - 1) * ITEMS_POR_PAGINA;
  const indiceFin = indiceInicio + ITEMS_POR_PAGINA;
  const reportesPaginados = reportesFiltrados.slice(indiceInicio, indiceFin);

  // KPIs
  const kpis = useMemo(() => ({
    total: reportes.length,
    pendientes: reportes.filter((r) => r.estado === 'reportado').length,
    enProceso: reportes.filter((r) => r.estado === 'en_proceso').length,
    resueltos: reportes.filter((r) => r.estado === 'resuelto').length,
  }), [reportes]);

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
    setFiltroNivel('todos');
  };

  const cerrarDrawer = () => {
    setReporteActivo(null);
    setAccionActiva(null);
    setResolucionTexto('');
    setNuevoEstado('');
    setTipoIntervencion('');
    setAccionRealizada('');
    setRepuestos('');
  };

  const abrirSolucion = (reporte) => {
    setReporteActivo(reporte);
    setAccionActiva('solucion');
    setResolucionTexto(reporte.resolucion_texto || '');
  };

  const abrirIntervencion = (reporte) => {
    setReporteActivo(reporte);
    setAccionActiva('intervencion');
    setTipoIntervencion('');
    setAccionRealizada('');
    setRepuestos('');
  };

  const abrirEstado = (reporte) => {
    setReporteActivo(reporte);
    setAccionActiva('estado');
    setNuevoEstado(reporte.estado);
    setResolucionTexto(reporte.resolucion_texto || '');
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
      cargarReportes();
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

  const handleRegistrarIntervencion = async (e) => {
    e.preventDefault();
    if (!reporteActivo) return;
    if (!tipoIntervencion.trim() || !accionRealizada.trim()) {
      showAlert?.({ title: 'Campos requeridos', message: 'Tipo de intervención y acción realizada son obligatorios.', type: 'warning' });
      return;
    }
    setIsSaving(true);
    try {
      await adminEdificioService.crearMantenimiento({
        novedad: reporteActivo.id,
        tipo: tipoIntervencion.trim(),
        accion_realizada: accionRealizada.trim(),
        repuestos_utilizados: repuestos.trim(),
      });
      showAlert?.({
        title: 'Intervención Registrada',
        message: `Intervención registrada para ${reporteActivo.radicado}.`,
        type: 'success',
      });
      cerrarDrawer();
      cargarReportes();
    } catch (err) {
      showAlert?.({
        title: 'Error al registrar intervención',
        message: err?.message || 'No se pudo registrar la intervención.',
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
      cargarReportes();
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

  if (isLoading && reportes.length === 0) {
    return (
      <div className="infra-content" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '60vh', color: '#64748B' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '14px' }}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ animation: 'spin 1s linear infinite' }}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <span>Cargando gestión de infraestructura...</span>
        </div>
      </div>
    );
  }

  if (errorMessage && reportes.length === 0) {
    return (
      <div className="infra-content" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '60vh', textAlign: 'center', padding: '24px' }}>
        <div style={{ fontSize: '48px', marginBottom: '16px' }}>⚠️</div>
        <h2 style={{ color: '#0F172A', marginBottom: '8px' }}>No se pudo cargar la gestión</h2>
        <p style={{ color: '#64748B', maxWidth: '400px', margin: '0 auto 16px' }}>{errorMessage}</p>
        <Button variant="secondary" onClick={cargarReportes}>Reintentar</Button>
      </div>
    );
  }

  return (
    <div className="infra-content">
      <PageHeader
        modulo="ADMINISTRADOR DE EDIFICIO • CIDE SOACHA"
        title="Gestión de Infraestructura"
        subtitle="Bandeja de reportes locativos, infraestructura y servicios del centro con solución e intervención."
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
      </section>

      {/* Búsqueda y filtros */}
      <section className="infra-filters-section">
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
          <FilterPillsRow
            items={[
              { key: 'todos', label: 'Todos', count: contadores.todos },
              { key: 'bajo', label: 'Bajo', count: reportesFiltrados.filter((r) => r.nivel_impacto === 'bajo').length, dotColor: '#d97706' },
              { key: 'medio', label: 'Medio', count: reportesFiltrados.filter((r) => r.nivel_impacto === 'medio').length, dotColor: '#3c627f' },
              { key: 'alto', label: 'Alto', count: reportesFiltrados.filter((r) => r.nivel_impacto === 'alto').length, dotColor: '#ba1a1a' },
              { key: 'critico', label: 'Crítico', count: reportesFiltrados.filter((r) => r.nivel_impacto === 'critico').length, dotColor: '#ba1a1a' },
            ]}
            activeKey={filtroNivel}
            onChange={setFiltroNivel}
            className="filter-pills-row-nivel"
          />
        </div>
      </section>

      {/* Tabla de reportes */}
      <section className="infra-table-card">
        <div className="table-responsive">
          <table className="infra-table">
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
                        {item.estado !== 'cerrado' && (
                          <Button variant="ghost" size="small" onClick={() => abrirSolucion(item)} title="Dar solución">
                            <span className="btn-icon">✅</span><span>Solución</span>
                          </Button>
                        )}
                        {item.estado !== 'cerrado' && (
                          <Button variant="ghost" size="small" onClick={() => abrirIntervencion(item)} title="Registrar intervención">
                            <span className="btn-icon">🛠️</span><span>Intervención</span>
                          </Button>
                        )}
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

      {/* DRAWER: Registrar Intervención */}
      {reporteActivo && accionActiva === 'intervencion' && (
        <DetailDrawer
          isOpen
          onClose={cerrarDrawer}
          title="Registrar Intervención de Infraestructura"
          subtitle={`Radicado: ${reporteActivo.radicado}`}
          radicado={reporteActivo.radicado}
          footerActions={
            <div className="drawer-footer-actions">
              <Button variant="secondary" onClick={cerrarDrawer} disabled={isSaving}>
                Cancelar
              </Button>
              <Button variant="primary" type="button" onClick={(e) => handleRegistrarIntervencion(e)} disabled={isSaving || !tipoIntervencion.trim() || !accionRealizada.trim()}>
                {isSaving ? 'Guardando...' : 'Registrar Intervención'}
              </Button>
            </div>
          }
        >
          <form className="drawer-form" onSubmit={handleRegistrarIntervencion}>
            <div className="form-group">
              <label className="form-label">Tipo de Intervención <span className="req">*</span></label>
              <input
                className="form-input"
                type="text"
                value={tipoIntervencion}
                onChange={(e) => setTipoIntervencion(e.target.value)}
                placeholder="Ej: Reparación eléctrica, pintura, carpintería..."
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label">Acción Realizada <span className="req">*</span></label>
              <textarea
                className="form-textarea"
                rows="3"
                value={accionRealizada}
                onChange={(e) => setAccionRealizada(e.target.value)}
                placeholder="Describa la acción de intervención ejecutada..."
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label">Repuestos Utilizados</label>
              <textarea
                className="form-textarea"
                rows="2"
                value={repuestos}
                onChange={(e) => setRepuestos(e.target.value)}
                placeholder="Lista de repuestos y materiales (opcional)..."
              />
            </div>

            <div className="form-group meta-info">
              <label className="form-label">Información de la Novedad</label>
              <div className="meta-row">
                <span><strong>Radicado:</strong> {reporteActivo.radicado}</span>
                <span><strong>Estado:</strong> {ESTADO_LABEL[reporteActivo.estado]}</span>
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

export default GestionInfraestructura;
