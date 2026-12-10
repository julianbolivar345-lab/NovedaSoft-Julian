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
import cuentadanteService from '../../services/cuentadanteService';
import './ActasEntregaDevolucion.css';

const ITEMS_POR_PAGINA = 8;

const ESTADO_LABEL = {
  pendiente: 'Pendiente',
  firmada: 'Firmada',
};

const ESTADO_VARIANT = {
  pendiente: 'revision',
  firmada: 'success',
};

export const ActasEntregaDevolucion = () => {
  const { showAlert } = useAlert() || {};

  const [actas, setActas] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');
  const [sinPermiso, setSinPermiso] = useState(false);

  const [busqueda, setBusqueda] = useState('');
  const [filtroEstado, setFiltroEstado] = useState('todos');
  const [paginaActual, setPaginaActual] = useState(1);

  const searchInputRef = useRef(null);

  // Drawer de validación de acta
  const [actaActiva, setActaActiva] = useState(null);
  const [isSaving, setIsSaving] = useState(false);
  const [decision, setDecision] = useState('aprobar');
  const [observacion, setObservacion] = useState('');

  const cargarActas = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage('');
    setSinPermiso(false);
    try {
      const data = await cuentadanteService.getActas({ page_size: 100 });
      const list = Array.isArray(data) ? data : data.results || [];
      setActas(list);
    } catch (err) {
      const es403 = String(err?.message || '').includes('403');
      setSinPermiso(es403);
      setErrorMessage(
        es403
          ? 'No tienes permiso para consultar las actas de corresponsabilidad. Esta función está disponible para Coordinación.'
          : err?.message || 'No se pudo cargar la bandeja de actas.'
      );
      setActas([]);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    cargarActas();
  }, [cargarActas]);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
      if (e.key === 'Escape') {
        setActaActiva(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const actasFiltradas = useMemo(() => {
    const q = busqueda.toLowerCase().trim();
    return actas.filter((item) => {
      const coincideEstado =
        filtroEstado === 'todos' || item.firmada === (filtroEstado === 'firmada');
      const coincideTexto =
        !q ||
        String(item.numero_acta ?? '').toLowerCase().includes(q) ||
        String(item.observaciones ?? '').toLowerCase().includes(q) ||
        String(item.ambiente?.codigo ?? item.ambiente ?? '').toLowerCase().includes(q) ||
        String(item.responsable_entrega?.email ?? item.responsable_entrega ?? '').toLowerCase().includes(q) ||
        String(item.responsable_recibe?.email ?? item.responsable_recibe ?? '').toLowerCase().includes(q);
      return coincideEstado && coincideTexto;
    });
  }, [actas, filtroEstado, busqueda]);

  useEffect(() => {
    setPaginaActual(1);
  }, [filtroEstado, busqueda]);

  const totalPaginas = Math.max(1, Math.ceil(actasFiltradas.length / ITEMS_POR_PAGINA));
  const indiceInicio = (paginaActual - 1) * ITEMS_POR_PAGINA;
  const indiceFin = indiceInicio + ITEMS_POR_PAGINA;
  const actasPaginadas = actasFiltradas.slice(indiceInicio, indiceFin);

  // KPIs de actas
  const kpis = useMemo(() => {
    const total = actas.length;
    const pendientes = actas.filter((a) => !a.firmada).length;
    const firmadas = actas.filter((a) => a.firmada).length;
    return { total, pendientes, firmadas };
  }, [actas]);

  const contadores = useMemo(() => ({
    todos: actasFiltradas.length,
    pendiente: actasFiltradas.filter((a) => !a.firmada).length,
    firmada: actasFiltradas.filter((a) => a.firmada).length,
  }), [actasFiltradas]);

  const resetFiltros = () => {
    setBusqueda('');
    setFiltroEstado('todos');
  };

  const cerrarDrawer = () => {
    setActaActiva(null);
    setDecision('aprobar');
    setObservacion('');
  };

  const abrirValidacion = (acta) => {
    setActaActiva(acta);
    setDecision(acta.firmada ? 'rechazar' : 'aprobar');
    setObservacion('');
  };

  const handleValidarActa = async (e) => {
    e.preventDefault();
    if (!actaActiva) return;
    setIsSaving(true);
    try {
      await cuentadanteService.actualizarActa(actaActiva.id, {
        firmada: decision === 'aprobar',
        observaciones: observacion.trim() || undefined,
      });
      showAlert?.({
        title: 'Acta Validada',
        message: `La acta ${actaActiva.numero_acta} se marcó como ${decision === 'aprobar' ? 'firmada' : 'rechazada'}.`,
        type: 'success',
      });
      cerrarDrawer();
      cargarActas();
    } catch (err) {
      showAlert?.({
        title: 'Error al validar acta',
        message: err?.message || 'No se pudo validar la acta.',
        type: 'error',
      });
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading && actas.length === 0) {
    return (
      <div className="actas-content" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '60vh', color: '#64748B' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '14px' }}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ animation: 'spin 1s linear infinite' }}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <span>Cargando bandeja de actas...</span>
        </div>
      </div>
    );
  }

  if ((errorMessage || sinPermiso) && actas.length === 0) {
    return (
      <div className="actas-content" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '60vh', textAlign: 'center', padding: '24px' }}>
        <div style={{ fontSize: '48px', marginBottom: '16px' }}>⚠️</div>
        <h2 style={{ color: '#0F172A', marginBottom: '8px' }}>
          {sinPermiso ? 'Sin permiso para consultar actas' : 'No se pudieron cargar las actas'}
        </h2>
        <p style={{ color: '#64748B', maxWidth: '400px', margin: '0 auto 16px' }}>{errorMessage}</p>
        {sinPermiso && (
          <Button variant="secondary" onClick={() => showAlert?.({ title: 'Permiso', message: 'Contacte al administrador del centro.', type: 'warning' })}>
            Entendido
          </Button>
        )}
      </div>
    );
  }

  return (
    <div className="actas-content">
      <PageHeader
        modulo="CUENTADANTE • CIDE SOACHA"
        title="Actas de Entrega y Devolución"
        subtitle="Validación de actas de corresponsabilidad sobre bienes bajo su custodia. Apruebe, rechace o deje observaciones."
      />

      {/* KPIs superiores */}
      <section className="kpis-row">
        <div className="kpi-card">
          <span className="kpi-label">Total Actas</span>
          <span className="kpi-valor">{kpis.total}</span>
        </div>
        <div className="kpi-card kpi-pendientes">
          <span className="kpi-label">Pendientes de Firma</span>
          <span className="kpi-valor">{kpis.pendientes}</span>
        </div>
        <div className="kpi-card kpi-firmadas">
          <span className="kpi-label">Firmadas</span>
          <span className="kpi-valor">{kpis.firmadas}</span>
        </div>
      </section>

      {/* Búsqueda y filtros */}
      <section className="actas-filters-section">
        <div className="filter-search-row">
          <SearchFilterBar
            value={busqueda}
            onChange={setBusqueda}
            onClear={resetFiltros}
            placeholder="Buscar por número de acta, ambiente, responsable u observaciones..."
            inputRef={searchInputRef}
          />
        </div>
        <div className="filter-pills-container">
          <FilterPillsRow
            items={[
              { key: 'todos', label: 'Todas', count: contadores.todos },
              { key: 'pendiente', label: 'Pendientes', count: contadores.pendiente, dotColor: '#3c627f' },
              { key: 'firmada', label: 'Firmadas', count: contadores.firmada, dotColor: '#39a900' },
            ]}
            activeKey={filtroEstado}
            onChange={setFiltroEstado}
          />
        </div>
      </section>

      {/* Mensaje de permiso vacío */}
      {sinPermiso && (
        <EmptyState
          message="No tienes permiso para consultar las actas de corresponsabilidad. Esta función está disponible para Coordinación."
          resetLabel="Entendido"
          onReset={() => showAlert?.({ title: 'Permiso', message: 'Contacte al administrador del centro.', type: 'warning' })}
          className="empty-permiso"
        />
      )}

      {/* Tabla de actas */}
      <section className="actas-table-card">
        <div className="table-responsive">
          <table className="actas-table">
            <thead>
              <tr>
                <th>NÚMERO DE ACTA</th>
                <th>AMBIENTE</th>
                <th>ENTREGA / RECEPCIÓN</th>
                <th>FECHA</th>
                <th>ESTADO</th>
                <th className="text-right">ACCIONES</th>
              </tr>
            </thead>
            <tbody>
              {actasPaginadas.length > 0 ? (
                actasPaginadas.map((item) => (
                  <tr key={item.id}>
                    <td data-label="Número de Acta">
                      <div className="numero-acta">{item.numero_acta}</div>
                    </td>

                    <td data-label="Ambiente">
                      <div className="ambiente-cell">
                        <span className="ambiente-codigo">
                          {typeof item.ambiente === 'object' ? item.ambiente?.codigo || item.ambiente?.nombre : item.ambiente || '—'}
                        </span>
                      </div>
                    </td>

                    <td data-label="Entrega / Recepción">
                      <div className="responsables-cell">
                        <div>
                          <span className="rol-label">Entrega:</span>
                          <span className="responsable-valor">
                            {typeof item.responsable_entrega === 'object'
                              ? item.responsable_entrega?.email || item.responsable_entrega?.username
                              : item.responsable_entrega || '—'}
                          </span>
                        </div>
                        <div>
                          <span className="rol-label">Recepción:</span>
                          <span className="responsable-valor">
                            {typeof item.responsable_recibe === 'object'
                              ? item.responsable_recibe?.email || item.responsable_recibe?.username
                              : item.responsable_recibe || '—'}
                          </span>
                        </div>
                      </div>
                    </td>

                    <td data-label="Fecha">
                      <div className="fecha-cell">
                        {item.fecha_acta ? new Date(item.fecha_acta).toLocaleDateString('es-CO', {
                          day: '2-digit', month: '2-digit', year: 'numeric',
                        }) : '—'}
                      </div>
                    </td>

                    <td data-label="Estado">
                      <StatusBadge
                        estado={item.firmada ? ESTADO_LABEL.firmada : ESTADO_LABEL.pendiente}
                        variant={item.firmada ? ESTADO_VARIANT.firmada : ESTADO_VARIANT.pendiente}
                        showDot
                      />
                    </td>

                    <td data-label="Acciones" className="text-right actions-cell">
                      <Button variant="ghost" size="small" onClick={() => abrirValidacion(item)} title="Validar acta">
                        <span className="btn-icon">✅</span><span>Validar</span>
                      </Button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={6} className="empty-table-cell">
                    <EmptyState
                      message="No se encontraron actas con los filtros actuales."
                      onReset={resetFiltros}
                      resetLabel="Mostrar todas las actas"
                    />
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="table-footer">
          <div className="pagination-summary">
            Mostrando <strong>{actasFiltradas.length === 0 ? 0 : indiceInicio + 1} - {Math.min(indiceFin, actasFiltradas.length)}</strong> de <strong>{actasFiltradas.length}</strong> actas
          </div>
          <PaginationControls
            paginaActual={paginaActual}
            totalPaginas={totalPaginas}
            onPageChange={setPaginaActual}
            resumen=""
          />
        </div>
      </section>

      {/* DRAWER: Validar Acta */}
      {actaActiva && (
        <DetailDrawer
          isOpen
          onClose={cerrarDrawer}
          title="Validar Acta de Correspondencia"
          subtitle={`Acta: ${actaActiva.numero_acta}`}
          radicado={actaActiva.numero_acta}
          footerActions={
            <div className="drawer-footer-actions">
              <Button variant="secondary" onClick={cerrarDrawer} disabled={isSaving}>
                Cancelar
              </Button>
              <Button variant="primary" type="button" onClick={(e) => handleValidarActa(e)} disabled={isSaving}>
                {isSaving ? 'Procesando...' : 'Validar Acta'}
              </Button>
            </div>
          }
        >
          <form className="drawer-form" onSubmit={handleValidarActa}>
            <div className="form-group">
              <label className="form-label">Decisión de Validación <span className="req">*</span></label>
              <div style={{ display: 'flex', gap: 12 }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer', fontSize: '13px', fontWeight: '600', color: decision === 'aprobar' ? '#226d00' : '#475569' }}>
                  <input
                    type="radio"
                    name="decision"
                    value="aprobar"
                    checked={decision === 'aprobar'}
                    onChange={(e) => setDecision(e.target.value)}
                  />
                  <span>Aprobar y Firmar</span>
                </label>
                <label style={{ display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer', fontSize: '13px', fontWeight: '600', color: decision === 'rechazar' ? '#ba1a1a' : '#475569' }}>
                  <input
                    type="radio"
                    name="decision"
                    value="rechazar"
                    checked={decision === 'rechazar'}
                    onChange={(e) => setDecision(e.target.value)}
                  />
                  <span>Rechazar / Devolver</span>
                </label>
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Observación de Validación</label>
              <textarea
                className="form-textarea"
                rows="3"
                value={observacion}
                onChange={(e) => setObservacion(e.target.value)}
                placeholder="Deje una observación sobre la validación de esta acta..."
              />
            </div>

            <div className="form-group meta-info">
              <label className="form-label">Información de la Acta</label>
              <div className="meta-row">
                <span><strong>Número de Acta:</strong> {actaActiva.numero_acta}</span>
                <span><strong>Estado actual:</strong> <StatusBadge estado={actaActiva.firmada ? 'Firmada' : 'Pendiente'} variant={actaActiva.firmada ? 'success' : 'revision'} /></span>
              </div>
              <div className="meta-row">
                <span><strong>Ambiente:</strong> {typeof actaActiva.ambiente === 'object' ? actaActiva.ambiente?.codigo || actaActiva.ambiente?.nombre : actaActiva.ambiente || '—'}</span>
              </div>
              <div className="meta-row">
                <span><strong>Responsable Entrega:</strong> {typeof actaActiva.responsable_entrega === 'object' ? actaActiva.responsable_entrega?.email || actaActiva.responsable_entrega?.username : actaActiva.responsable_entrega || '—'}</span>
                <span><strong>Responsable Recepción:</strong> {typeof actaActiva.responsable_recibe === 'object' ? actaActiva.responsable_recibe?.email || actaActiva.responsable_recibe?.username : actaActiva.responsable_recibe || '—'}</span>
              </div>
              <div className="meta-row">
                <span><strong>Fecha:</strong> {actaActiva.fecha_acta ? new Date(actaActiva.fecha_acta).toLocaleDateString('es-CO') : '—'}</span>
              </div>
              {actaActiva.observaciones && (
                <div className="meta-row">
                  <span><strong>Observaciones previas:</strong> {actaActiva.observaciones}</span>
                </div>
              )}
            </div>
          </form>
        </DetailDrawer>
      )}
    </div>
  );
};

export default ActasEntregaDevolucion;
