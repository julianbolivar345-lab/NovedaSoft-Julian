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
import './BitacoraMantenimientoExterno.css';

const ITEMS_POR_PAGINA = 8;

const TIPO_LABEL = {
  diagnostico: 'Diagnóstico Técnico',
  mantenimiento: 'Mantenimiento',
};

export const BitacoraMantenimientoExterno = () => {
  const { showAlert } = useAlert() || {};

  const [diagnosticos, setDiagnosticos] = useState([]);
  const [mantenimientos, setMantenimientos] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');

  const [busqueda, setBusqueda] = useState('');
  const [filtroTipo, setFiltroTipo] = useState('todos');
  const [paginaActual, setPaginaActual] = useState(1);

  const searchInputRef = useRef(null);

  // Drawer de detalle técnico
  const [detalleActivo, setDetalleActivo] = useState(null);

  // Registro de mantenimiento externo
  const [registroActivo, setRegistroActivo] = useState(null);
  const [isSaving, setIsSaving] = useState(false);
  const [tipoMant, setTipoMant] = useState('');
  const [accionRealizada, setAccionRealizada] = useState('');
  const [repuestos, setRepuestos] = useState('');
  const [fechaInicio, setFechaInicio] = useState('');
  const [fechaCierre, setFechaCierre] = useState('');

  const cargarDatos = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage('');
    try {
      const [diagData, manData] = await Promise.all([
        adminEdificioService.getDiagnosticos({ page_size: 100 }),
        adminEdificioService.getMantenimientos({ page_size: 100 }),
      ]);

      const diagList = Array.isArray(diagData) ? diagData : diagData.results || [];
      const manList = Array.isArray(manData) ? manData : manData.results || [];

      setDiagnosticos(diagList);
      setMantenimientos(manList);
    } catch (err) {
      setErrorMessage(err?.message || 'No se pudo cargar la bitácora de mantenimiento.');
      setDiagnosticos([]);
      setMantenimientos([]);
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
        setDetalleActivo(null);
        setRegistroActivo(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const registros = useMemo(() => {
    const diag = diagnosticos.map((d) => ({
      id: d.id,
      tipo: 'diagnostico',
      fecha: d.fecha_diagnostico,
      novedadId: d.novedad,
      radicado: d.novedad_radicado || `NOV-${d.novedad}`,
      tecnico: d.tecnico_nombre || d.tecnico_email || '—',
      descripcion: d.hallazgos || '',
      extra: d.sla_restante ? `SLA: ${d.sla_restante}` : '',
    }));
    const man = mantenimientos.map((m) => ({
      id: m.id,
      tipo: 'mantenimiento',
      fecha: m.fecha_inicio,
      novedadId: m.novedad,
      radicado: m.novedad_radicado || `NOV-${m.novedad}`,
      tecnico: m.responsable_nombre || m.responsable_email || '—',
      descripcion: m.accion_realizada || '',
      extra: m.tipo ? `Tipo: ${m.tipo}` : '',
    }));
    return [...diag, ...man].sort((a, b) => new Date(b.fecha) - new Date(a.fecha));
  }, [diagnosticos, mantenimientos]);

  const registrosFiltrados = useMemo(() => {
    const q = busqueda.toLowerCase().trim();
    return registros.filter((item) => {
      const coincideTipo = filtroTipo === 'todos' || item.tipo === filtroTipo;
      const coincideTexto =
        !q ||
        String(item.radicado ?? '').toLowerCase().includes(q) ||
        String(item.tecnico ?? '').toLowerCase().includes(q) ||
        String(item.descripcion ?? '').toLowerCase().includes(q) ||
        String(item.extra ?? '').toLowerCase().includes(q);
      return coincideTipo && coincideTexto;
    });
  }, [registros, filtroTipo, busqueda]);

  useEffect(() => {
    setPaginaActual(1);
  }, [filtroTipo, busqueda]);

  const totalPaginas = Math.max(1, Math.ceil(registrosFiltrados.length / ITEMS_POR_PAGINA));
  const indiceInicio = (paginaActual - 1) * ITEMS_POR_PAGINA;
  const indiceFin = indiceInicio + ITEMS_POR_PAGINA;
  const registrosPaginados = registrosFiltrados.slice(indiceInicio, indiceFin);

  // KPIs
  const kpis = useMemo(() => ({
    total: registros.length,
    diagnosticos: registros.filter((r) => r.tipo === 'diagnostico').length,
    mantenimientos: registros.filter((r) => r.tipo === 'mantenimiento').length,
  }), [registros]);

  const contadores = useMemo(() => ({
    todos: registrosFiltrados.length,
    diagnostico: registrosFiltrados.filter((r) => r.tipo === 'diagnostico').length,
    mantenimiento: registrosFiltrados.filter((r) => r.tipo === 'mantenimiento').length,
  }), [registrosFiltrados]);

  const resetFiltros = () => {
    setBusqueda('');
    setFiltroTipo('todos');
  };

  const cerrarDetalle = () => {
    setDetalleActivo(null);
  };

  const cerrarRegistro = () => {
    setRegistroActivo(null);
    setTipoMant('');
    setAccionRealizada('');
    setRepuestos('');
    setFechaInicio('');
    setFechaCierre('');
  };

  const abrirDetalle = (registro) => {
    setDetalleActivo(registro);
  };

  const abrirRegistro = (novedadId, radicado) => {
    setRegistroActivo({ novedadId, radicado });
    setTipoMant('');
    setAccionRealizada('');
    setRepuestos('');
    setFechaInicio('');
    setFechaCierre('');
  };

  const handleRegistrarMantenimiento = async (e) => {
    e.preventDefault();
    if (!registroActivo) return;
    if (!tipoMant.trim() || !accionRealizada.trim()) {
      showAlert?.({ title: 'Campos requeridos', message: 'Tipo y acción realizada son obligatorios.', type: 'warning' });
      return;
    }
    setIsSaving(true);
    try {
      await adminEdificioService.crearMantenimiento({
        novedad: registroActivo.novedadId,
        tipo: tipoMant.trim(),
        accion_realizada: accionRealizada.trim(),
        repuestos_utilizados: repuestos.trim(),
        fecha_inicio: fechaInicio || undefined,
        fecha_cierre: fechaCierre || undefined,
      });
      showAlert?.({
        title: 'Mantenimiento Registrado',
        message: `Mantenimiento externo registrado para ${registroActivo.radicado}.`,
        type: 'success',
      });
      cerrarRegistro();
      cargarDatos();
    } catch (err) {
      showAlert?.({
        title: 'Error al registrar mantenimiento',
        message: err?.message || 'No se pudo registrar el mantenimiento.',
        type: 'error',
      });
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading && diagnosticos.length === 0 && mantenimientos.length === 0) {
    return (
      <div className="bitacora-content" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '60vh', color: '#64748B' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '14px' }}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ animation: 'spin 1s linear infinite' }}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <span>Cargando bitácora de mantenimiento...</span>
        </div>
      </div>
    );
  }

  if (errorMessage && diagnosticos.length === 0 && mantenimientos.length === 0) {
    return (
      <div className="bitacora-content" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '60vh', textAlign: 'center', padding: '24px' }}>
        <div style={{ fontSize: '48px', marginBottom: '16px' }}>⚠️</div>
        <h2 style={{ color: '#0F172A', marginBottom: '8px' }}>No se pudo cargar la bitácora</h2>
        <p style={{ color: '#64748B', maxWidth: '400px', margin: '0 auto 16px' }}>{errorMessage}</p>
        <Button variant="secondary" onClick={cargarDatos}>Reintentar</Button>
      </div>
    );
  }

  return (
    <div className="bitacora-content">
      <PageHeader
        modulo="ADMINISTRADOR DE EDIFICIO • CIDE SOACHA"
        title="Bitácora de Mantenimiento Externo"
        subtitle="Registro y consulta de diagnósticos, mantenimientos e intervenciones externas sobre infraestructura y ambientes."
      />

      {/* KPIs superiores */}
      <section className="kpis-row">
        <div className="kpi-card">
          <span className="kpi-label">Total Registros</span>
          <span className="kpi-valor">{kpis.total}</span>
        </div>
        <div className="kpi-card kpi-diagnosticos">
          <span className="kpi-label">Diagnósticos</span>
          <span className="kpi-valor">{kpis.diagnosticos}</span>
        </div>
        <div className="kpi-card kpi-mantenimientos">
          <span className="kpi-label">Mantenimientos</span>
          <span className="kpi-valor">{kpis.mantenimientos}</span>
        </div>
      </section>

      {/* Acción rápida: Registrar mantenimiento externo */}
      <section className="accion-rapida-section">
        <div className="accion-rapida-card">
          <div className="accion-rapida-contenido">
            <span className="accion-rapida-titulo">Registrar Mantenimiento Externo</span>
            <span className="accion-rapida-desc">Ingrese el radicado de la novedad para registrar una intervención externa sobre infraestructura.</span>
          </div>
          <div className="accion-rapida-actions">
            <Button variant="primary" onClick={() => setRegistroActivo({ novedadId: null, radicado: '' })}>
              + Nuevo Registro
            </Button>
          </div>
        </div>
      </section>

      {/* Búsqueda y filtros */}
      <section className="bitacora-filters-section">
        <div className="filter-search-row">
          <SearchFilterBar
            value={busqueda}
            onChange={setBusqueda}
            onClear={resetFiltros}
            placeholder="Buscar por radicado, técnico, acción o repuestos..."
            inputRef={searchInputRef}
          />
        </div>
        <div className="filter-pills-container">
          <FilterPillsRow
            items={[
              { key: 'todos', label: 'Todos', count: contadores.todos },
              { key: 'diagnostico', label: 'Diagnósticos', count: contadores.diagnostico, dotColor: '#3c627f' },
              { key: 'mantenimiento', label: 'Mantenimientos', count: contadores.mantenimiento, dotColor: '#39a900' },
            ]}
            activeKey={filtroTipo}
            onChange={setFiltroTipo}
          />
        </div>
      </section>

      {/* Tabla de historial */}
      <section className="bitacora-table-card">
        <div className="table-responsive">
          <table className="bitacora-table">
            <thead>
              <tr>
                <th>TIPO / RADICADO</th>
                <th>FECHA</th>
                <th>TÉCNICO RESPONSABLE</th>
                <th>DETALLE TÉCNICO</th>
                <th className="text-right">ACCIONES</th>
              </tr>
            </thead>
            <tbody>
              {registrosPaginados.length > 0 ? (
                registrosPaginados.map((item) => (
                  <tr key={item.id}>
                    <td data-label="Tipo / Radicado">
                      <div>
                        <div className="tipo-badge">
                          {item.tipo === 'diagnostico' ? '🔍 Diagnóstico' : '🛠️ Mantenimiento'}
                        </div>
                        <div className="radicado-code">{item.radicado}</div>
                      </div>
                    </td>

                    <td data-label="Fecha">
                      <div className="fecha-row">
                        {item.fecha ? new Date(item.fecha).toLocaleString('es-CO', {
                          day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit',
                        }) : '—'}
                      </div>
                    </td>

                    <td data-label="Técnico Responsable">
                      <div className="tecnico-cell">
                        <span className="tecnico-label">{item.tecnico}</span>
                      </div>
                    </td>

                    <td data-label="Detalle Técnico">
                      <div className="detalle-cell">
                        <div className="detalle-titulo">{item.tipo === 'diagnostico' ? 'Diagnóstico Técnico' : 'Mantenimiento'}</div>
                        <p className="detalle-desc">{item.descripcion || 'Sin detalle registrado.'}</p>
                        {item.extra && <span className="detalle-extra">{item.extra}</span>}
                      </div>
                    </td>

                    <td data-label="Acciones" className="text-right actions-cell">
                      <div className="actions-group">
                        <Button variant="ghost" size="small" onClick={() => abrirDetalle(item)} title="Ver detalle técnico">
                          <span className="btn-icon">👁️</span><span>Detalle</span>
                        </Button>
                        {item.tipo !== 'diagnostico' && (
                          <Button variant="ghost" size="small" onClick={() => abrirRegistro(item.novedadId, item.radicado)} title="Registrar mantenimiento externo">
                            <span className="btn-icon">➕</span><span>Mant. Externo</span>
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={5} className="empty-table-cell">
                    <EmptyState
                      message="No se encontraron registros técnicos con los filtros actuales."
                      onReset={resetFiltros}
                      resetLabel="Mostrar todo el historial"
                    />
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="table-footer">
          <div className="pagination-summary">
            Mostrando <strong>{registrosFiltrados.length === 0 ? 0 : indiceInicio + 1} - {Math.min(indiceFin, registrosFiltrados.length)}</strong> de <strong>{registrosFiltrados.length}</strong> registros
          </div>
          <PaginationControls
            paginaActual={paginaActual}
            totalPaginas={totalPaginas}
            onPageChange={setPaginaActual}
            resumen=""
          />
        </div>
      </section>

      {/* DRAWER: Detalle técnico */}
      {detalleActivo && (
        <DetailDrawer
          isOpen
          onClose={cerrarDetalle}
          title={`Detalle Técnico - ${detalleActivo.tipo === 'diagnostico' ? 'Diagnóstico Técnico' : 'Mantenimiento'}`}
          subtitle={`Radicado: ${detalleActivo.radicado}`}
          radicado={detalleActivo.radicado}
          footerActions={
            <div className="drawer-footer-actions">
              <Button variant="secondary" onClick={cerrarDetalle}>Cerrar</Button>
            </div>
          }
        >
          <div className="drawer-detail">
            <div className="detail-grid">
              <div className="detail-field">
                <span className="detail-label">Tipo de Registro</span>
                <span className="detail-valor">
                  {detalleActivo.tipo === 'diagnostico' ? 'Diagnóstico Técnico' : 'Mantenimiento'}
                </span>
              </div>
              <div className="detail-field">
                <span className="detail-label">Radicado</span>
                <span className="detail-valor radicado-code">{detalleActivo.radicado}</span>
              </div>
              <div className="detail-field">
                <span className="detail-label">Técnico Responsable</span>
                <span className="detail-valor">{detalleActivo.tecnico}</span>
              </div>
              <div className="detail-field">
                <span className="detail-label">Fecha</span>
                <span className="detail-valor">
                  {detalleActivo.fecha ? new Date(detalleActivo.fecha).toLocaleString('es-CO', {
                    day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit',
                  }) : '—'}
                </span>
              </div>
            </div>

            <div className="detail-section">
              <span className="section-title">Observación / Acción Técnica</span>
              <div className="detail-contenido">{detalleActivo.descripcion || 'Sin detalle registrado.'}</div>
            </div>

            {detalleActivo.extra && (
              <div className="detail-section">
                <span className="section-title">Información Adicional</span>
                <div className="detail-contenido">{detalleActivo.extra}</div>
              </div>
            )}
          </div>
        </DetailDrawer>
      )}

      {/* DRAWER: Registrar Mantenimiento Externo */}
      {registroActivo && (
        <DetailDrawer
          isOpen
          onClose={cerrarRegistro}
          title="Registrar Mantenimiento Externo"
          subtitle={registroActivo.radicado ? `Radicado: ${registroActivo.radicado}` : 'Nuevo Registro'}
          radicado={registroActivo.radicado || '—'}
          footerActions={
            <div className="drawer-footer-actions">
              <Button variant="secondary" onClick={cerrarRegistro} disabled={isSaving}>
                Cancelar
              </Button>
              <Button variant="primary" type="button" onClick={(e) => handleRegistrarMantenimiento(e)} disabled={isSaving || !tipoMant.trim() || !accionRealizada.trim()}>
                {isSaving ? 'Guardando...' : 'Registrar Mantenimiento'}
              </Button>
            </div>
          }
        >
          <form className="drawer-form" onSubmit={handleRegistrarMantenimiento}>
            <div className="form-grid">
              <div className="form-group">
                <label className="form-label">Tipo de Mantenimiento <span className="req">*</span></label>
                <input
                  className="form-input"
                  type="text"
                  value={tipoMant}
                  onChange={(e) => setTipoMant(e.target.value)}
                  placeholder="Ej: Preventivo, Correctivo, Limpieza, Reparación..."
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Fecha de Inicio</label>
                <input
                  className="form-input"
                  type="datetime-local"
                  value={fechaInicio}
                  onChange={(e) => setFechaInicio(e.target.value)}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Fecha de Cierre</label>
                <input
                  className="form-input"
                  type="datetime-local"
                  value={fechaCierre}
                  onChange={(e) => setFechaCierre(e.target.value)}
                />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Acción Realizada <span className="req">*</span></label>
              <textarea
                className="form-textarea"
                rows="3"
                value={accionRealizada}
                onChange={(e) => setAccionRealizada(e.target.value)}
                placeholder="Describa la acción de mantenimiento ejecutada..."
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
                placeholder="Lista de repuestos y materiales utilizados (opcional)..."
              />
            </div>

            {registroActivo.novedadId && (
              <div className="form-group meta-info">
                <label className="form-label">Información de la Novedad</label>
                <div className="meta-row">
                  <span><strong>Radicado:</strong> {registroActivo.radicado}</span>
                </div>
              </div>
            )}
          </form>
        </DetailDrawer>
      )}
    </div>
  );
};

export default BitacoraMantenimientoExterno;
