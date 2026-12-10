import React, { useState, useCallback, useMemo, useEffect, useRef } from 'react';
import { Download } from 'lucide-react';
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
import cuentadanteService from '../../services/cuentadanteService';
import './HistorialBajasRecepciones.css';

const ITEMS_POR_PAGINA = 8;

const ACCION_LABEL = {
  creacion: 'Creación',
  actualizacion: 'Actualización',
  cambio_estado: 'Cambio de Estado',
  baja: 'Baja',
  recepcion: 'Recepción',
  reasignacion: 'Reasignación',
};

const ACCION_VARIANT = {
  creacion: 'success',
  actualizacion: 'revision',
  cambio_estado: 'revision',
  baja: 'bloqueante',
  recepcion: 'success',
  reasignacion: 'revision',
};

const descargarCSV = (filename, headers, rows) => {
  const esc = (v) => `"${String(v || '').replace(/"/g, '""')}"`;
  const lines = [headers.map(esc).join(';'), ...rows.map((r) => r.map(esc).join(';'))];
  const blob = new Blob(['\uFEFF' + lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
};

export const HistorialBajasRecepciones = () => {
  const { showAlert } = useAlert() || {};

  const [auditorias, setAuditorias] = useState([]);
  const [reportes, setReportes] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');

  const [busqueda, setBusqueda] = useState('');
  const [filtroTipo, setFiltroTipo] = useState('todos');
  const [paginaActual, setPaginaActual] = useState(1);

  const searchInputRef = useRef(null);

  // Drawer de detalle técnico
  const [registroActivo, setRegistroActivo] = useState(null);

  const cargarDatos = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage('');
    try {
      const [audData, repData] = await Promise.all([
        cuentadanteService.getAuditoria({ page_size: 100 }),
        cuentadanteService.getReportesNovedad({ page_size: 100 }),
      ]);

      const audList = Array.isArray(audData) ? audData : audData.results || [];
      const repList = Array.isArray(repData) ? repData : repData.results || [];

      setAuditorias(audList);
      setReportes(repList);
    } catch (err) {
      setErrorMessage(err?.message || 'No se pudo cargar el historial de trazabilidad.');
      setAuditorias([]);
      setReportes([]);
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
        setRegistroActivo(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const registros = useMemo(() => {
    const aud = auditorias.map((a) => ({
      id: a.id,
      tipo: 'auditoria',
      fecha: a.creado_en,
      modulo: a.modulo || 'Sistema',
      accion: a.accion || 'Acción',
      detalle: a.detalle || '',
      usuario: typeof a.usuario === 'object' ? a.usuario?.email || a.usuario?.username : a.usuario || 'Sistema',
      referencia: `${a.modulo} - ${a.accion}`,
    }));
    const rep = reportes.map((r) => ({
      id: r.id,
      tipo: 'reporte',
      fecha: r.fecha_reporte,
      modulo: 'Novedades',
      accion: 'Reporte de Novedad',
      detalle: r.descripcion || '',
      usuario: typeof r.instructor === 'object' ? r.instructor?.email || r.instructor?.username : r.instructor || '—',
      referencia: r.radicado || `NOV-${r.id}`,
    }));
    return [...aud, ...rep].sort((a, b) => new Date(b.fecha) - new Date(a.fecha));
  }, [auditorias, reportes]);

  const registrosFiltrados = useMemo(() => {
    const q = busqueda.toLowerCase().trim();
    return registros.filter((item) => {
      const coincideTipo =
        filtroTipo === 'todos' || item.tipo === filtroTipo;
      const coincideTexto =
        !q ||
        String(item.referencia ?? '').toLowerCase().includes(q) ||
        String(item.usuario ?? '').toLowerCase().includes(q) ||
        String(item.detalle ?? '').toLowerCase().includes(q) ||
        String(item.modulo ?? '').toLowerCase().includes(q) ||
        String(item.accion ?? '').toLowerCase().includes(q);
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
    auditorias: registros.filter((r) => r.tipo === 'auditoria').length,
    reportes: registros.filter((r) => r.tipo === 'reporte').length,
  }), [registros]);

  const contadores = useMemo(() => ({
    todos: registrosFiltrados.length,
    auditoria: registrosFiltrados.filter((r) => r.tipo === 'auditoria').length,
    reporte: registrosFiltrados.filter((r) => r.tipo === 'reporte').length,
  }), [registrosFiltrados]);

  const resetFiltros = () => {
    setBusqueda('');
    setFiltroTipo('todos');
  };

  const cerrarDetalle = () => {
    setRegistroActivo(null);
  };

  const abrirDetalle = (registro) => {
    setRegistroActivo(registro);
  };

  const handleExportarCSV = () => {
    if (!registrosFiltrados.length) {
      showAlert?.({ title: 'Sin registros', message: 'No hay registros en la vista actual para exportar.', type: 'warning' });
      return;
    }
    descargarCSV(
      `Historial_Bajas_Recepciones_CIDE_${new Date().toISOString().slice(0, 10)}.csv`,
      ['Tipo', 'Módulo', 'Acción', 'Referencia', 'Usuario', 'Fecha', 'Detalle'],
      registrosFiltrados.map((r) => [
        r.tipo === 'auditoria' ? 'Auditoría' : 'Reporte de Novedad',
        r.modulo,
        r.accion,
        r.referencia,
        r.usuario,
        r.fecha ? new Date(r.fecha).toLocaleString('es-CO') : '—',
        r.detalle,
      ])
    );
    showAlert?.({ title: 'Historial Exportado', message: `Se descargaron ${registrosFiltrados.length} registros.`, type: 'success' });
  };

  if (isLoading && auditorias.length === 0 && reportes.length === 0) {
    return (
      <div className="historial-content" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '60vh', color: '#64748B' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '14px' }}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ animation: 'spin 1s linear infinite' }}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <span>Cargando historial de trazabilidad...</span>
        </div>
      </div>
    );
  }

  if (errorMessage && auditorias.length === 0 && reportes.length === 0) {
    return (
      <div className="historial-content" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '60vh', textAlign: 'center', padding: '24px' }}>
        <div style={{ fontSize: '48px', marginBottom: '16px' }}>⚠️</div>
        <h2 style={{ color: '#0F172A', marginBottom: '8px' }}>No se pudo cargar el historial</h2>
        <p style={{ color: '#64748B', maxWidth: '400px', margin: '0 auto 16px' }}>{errorMessage}</p>
        <Button variant="secondary" onClick={cargarDatos}>Reintentar</Button>
      </div>
    );
  }

  return (
    <div className="historial-content">
      <PageHeader
        modulo="CUENTADANTE • CIDE SOACHA"
        title="Historial de Bajas y Recepciones"
        subtitle="Trazabilidad de recepciones, reasignaciones, bajas y cambios de estado de materiales y equipos bajo su custodia."
      />

      {/* KPIs superiores */}
      <section className="kpis-row">
        <div className="kpi-card">
          <span className="kpi-label">Total Registros</span>
          <span className="kpi-valor">{kpis.total}</span>
        </div>
        <div className="kpi-card kpi-auditorias">
          <span className="kpi-label">Auditorías</span>
          <span className="kpi-valor">{kpis.auditorias}</span>
        </div>
        <div className="kpi-card kpi-reportes">
          <span className="kpi-label">Reportes de Novedad</span>
          <span className="kpi-valor">{kpis.reportes}</span>
        </div>
      </section>

      {/* Acción rápida: exportar */}
      <section className="accion-rapida-section">
        <div className="accion-rapida-card">
          <div className="accion-rapida-contenido">
            <span className="accion-rapida-titulo">Exportar Historial</span>
            <span className="accion-rapida-desc">Descargue el historial filtrado en formato CSV para respaldo o auditoría interna.</span>
          </div>
          <div className="accion-rapida-actions">
            <Button variant="primary" onClick={handleExportarCSV}>
              <Download size={16} />
              <span>Exportar CSV</span>
            </Button>
          </div>
        </div>
      </section>

      {/* Búsqueda y filtros */}
      <section className="historial-filters-section">
        <div className="filter-search-row">
          <SearchFilterBar
            value={busqueda}
            onChange={setBusqueda}
            onClear={resetFiltros}
            placeholder="Buscar por módulo, acción, usuario, referencia o detalle..."
            inputRef={searchInputRef}
          />
        </div>
        <div className="filter-pills-container">
          <FilterPillsRow
            items={[
              { key: 'todos', label: 'Todos', count: contadores.todos },
              { key: 'auditoria', label: 'Auditorías', count: contadores.auditoria, dotColor: '#3c627f' },
              { key: 'reporte', label: 'Reportes', count: contadores.reporte, dotColor: '#39a900' },
            ]}
            activeKey={filtroTipo}
            onChange={setFiltroTipo}
          />
        </div>
      </section>

      {/* Tabla de historial */}
      <section className="historial-table-card">
        <div className="table-responsive">
          <table className="historial-table">
            <thead>
              <tr>
                <th>TIPO / MÓDULO</th>
                <th>ACCIÓN</th>
                <th>REFERENCIA</th>
                <th>USUARIO</th>
                <th>FECHA</th>
                <th className="text-right">ACCIONES</th>
              </tr>
            </thead>
            <tbody>
              {registrosPaginados.length > 0 ? (
                registrosPaginados.map((item) => (
                  <tr key={item.id}>
                    <td data-label="Tipo / Módulo">
                      <div>
                        <div className="tipo-badge">
                          {item.tipo === 'auditoria' ? '📋 Auditoría' : '📄 Reporte'}
                        </div>
                        <div className="modulo-valor">{item.modulo}</div>
                      </div>
                    </td>

                    <td data-label="Acción">
                      <div className="accion-cell">
                        <span className="accion-label">{item.accion}</span>
                        <span className={`accion-tag accion-${item.accion.toLowerCase().replace(' ', '_')}`}>
                          {ACCION_LABEL[item.accion.toLowerCase()] || item.accion}
                        </span>
                      </div>
                    </td>

                    <td data-label="Referencia">
                      <div className="referencia-cell">
                        <span className="referencia-codigo">{item.referencia}</span>
                      </div>
                    </td>

                    <td data-label="Usuario">
                      <div className="usuario-cell">
                        <span className="usuario-nombre">{item.usuario}</span>
                      </div>
                    </td>

                    <td data-label="Fecha">
                      <div className="fecha-cell">
                        {item.fecha ? new Date(item.fecha).toLocaleString('es-CO', {
                          day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit',
                        }) : '—'}
                      </div>
                    </td>

                    <td data-label="Acciones" className="text-right actions-cell">
                      <Button variant="ghost" size="small" onClick={() => abrirDetalle(item)} title="Ver detalle">
                        <span className="btn-icon">👁️</span><span>Detalle</span>
                      </Button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={6} className="empty-table-cell">
                    <EmptyState
                      message="No se encontraron registros con los filtros actuales."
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

      {/* DRAWER: Detalle del registro */}
      {registroActivo && (
        <DetailDrawer
          isOpen
          onClose={cerrarDetalle}
          title={`Detalle - ${registroActivo.tipo === 'auditoria' ? 'Auditoría' : 'Reporte de Novedad'}`}
          subtitle={`Referencia: ${registroActivo.referencia}`}
          radicado={registroActivo.referencia}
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
                  {registroActivo.tipo === 'auditoria' ? 'Registro de Auditoría' : 'Reporte de Novedad'}
                </span>
              </div>
              <div className="detail-field">
                <span className="detail-label">Módulo</span>
                <span className="detail-valor">{registroActivo.modulo}</span>
              </div>
              <div className="detail-field">
                <span className="detail-label">Acción</span>
                <span className="detail-valor">{registroActivo.accion}</span>
              </div>
              <div className="detail-field">
                <span className="detail-label">Referencia</span>
                <span className="detail-valor radicado-code">{registroActivo.referencia}</span>
              </div>
              <div className="detail-field">
                <span className="detail-label">Usuario</span>
                <span className="detail-valor">{registroActivo.usuario}</span>
              </div>
              <div className="detail-field">
                <span className="detail-label">Fecha</span>
                <span className="detail-valor">
                  {registroActivo.fecha ? new Date(registroActivo.fecha).toLocaleString('es-CO', {
                    day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit',
                  }) : '—'}
                </span>
              </div>
            </div>

            <div className="detail-section">
              <span className="section-title">Detalle / Observación</span>
              <div className="detail-contenido">{registroActivo.detalle || 'Sin detalle registrado.'}</div>
            </div>
          </div>
        </DetailDrawer>
      )}
    </div>
  );
};

export default HistorialBajasRecepciones;
