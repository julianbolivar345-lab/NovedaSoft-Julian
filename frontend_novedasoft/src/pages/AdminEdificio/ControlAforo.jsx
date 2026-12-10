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
import './ControlAforo.css';

const ITEMS_POR_PAGINA = 10;

const ESTADO_LABEL = {
  disponible: 'Disponible',
  ocupado: 'Ocupado',
  mantenimiento: 'Mantenimiento',
};

const ESTADO_VARIANT = {
  disponible: 'success',
  ocupado: 'bloqueante',
  mantenimiento: 'revision',
};

const TIPO_LABEL = {
  aula: 'Aula',
  auditorio: 'Auditorio',
  laboratorio: 'Laboratorio',
};

export const ControlAforo = () => {
  const { showAlert } = useAlert() || {};

  const [ambientes, setAmbientes] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');

  const [busqueda, setBusqueda] = useState('');
  const [filtroEstado, setFiltroEstado] = useState('todos');
  const [filtroBloque, setFiltroBloque] = useState('todos');
  const [paginaActual, setPaginaActual] = useState(1);

  const searchInputRef = useRef(null);

  // Drawer de actualización de ambiente
  const [ambienteActivo, setAmbienteActivo] = useState(null);
  const [isSaving, setIsSaving] = useState(false);
  const [nuevoEstado, setNuevoEstado] = useState('');
  const [nuevoResponsable, setNuevoResponsable] = useState('');

  const cargarAmbientes = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage('');
    try {
      const data = await adminEdificioService.getAmbientes({ page_size: 100 });
      const list = Array.isArray(data) ? data : data.results || [];
      setAmbientes(list);
    } catch (err) {
      setErrorMessage(err?.message || 'No se pudo cargar el control de aforo.');
      setAmbientes([]);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    cargarAmbientes();
  }, [cargarAmbientes]);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
      if (e.key === 'Escape') {
        setAmbienteActivo(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Bloques únicos para filtro
  const bloques = useMemo(() => {
    const set = new Set(ambientes.map((a) => a.bloque).filter(Boolean));
    return Array.from(set).sort();
  }, [ambientes]);

  const ambientesFiltrados = useMemo(() => {
    const q = busqueda.toLowerCase().trim();
    return ambientes.filter((item) => {
      const coincideEstado = filtroEstado === 'todos' || item.estado === filtroEstado;
      const coincideBloque = filtroBloque === 'todos' || item.bloque === filtroBloque;
      const coincideTexto =
        !q ||
        String(item.codigo ?? '').toLowerCase().includes(q) ||
        String(item.nombre ?? '').toLowerCase().includes(q) ||
        String(item.tipo ?? '').toLowerCase().includes(q) ||
        String(item.bloque ?? '').toLowerCase().includes(q) ||
        String(item.piso ?? '').toLowerCase().includes(q);
      return coincideEstado && coincideBloque && coincideTexto;
    });
  }, [ambientes, filtroEstado, filtroBloque, busqueda]);

  useEffect(() => {
    setPaginaActual(1);
  }, [filtroEstado, filtroBloque, busqueda]);

  const totalPaginas = Math.max(1, Math.ceil(ambientesFiltrados.length / ITEMS_POR_PAGINA));
  const indiceInicio = (paginaActual - 1) * ITEMS_POR_PAGINA;
  const indiceFin = indiceInicio + ITEMS_POR_PAGINA;
  const ambientesPaginados = ambientesFiltrados.slice(indiceInicio, indiceFin);

  // KPIs de aforo
  const kpis = useMemo(() => {
    const total = ambientes.length;
    const disponibles = ambientes.filter((a) => a.estado === 'disponible').length;
    const ocupados = ambientes.filter((a) => a.estado === 'ocupado').length;
    const mantenimiento = ambientes.filter((a) => a.estado === 'mantenimiento').length;
    const aforoTotal = ambientes.reduce((sum, a) => sum + (a.aforo_maximo || 0), 0);
    return { total, disponibles, ocupados, mantenimiento, aforoTotal };
  }, [ambientes]);

  const contadores = useMemo(() => ({
    todos: ambientesFiltrados.length,
    disponible: ambientesFiltrados.filter((a) => a.estado === 'disponible').length,
    ocupado: ambientesFiltrados.filter((a) => a.estado === 'ocupado').length,
    mantenimiento: ambientesFiltrados.filter((a) => a.estado === 'mantenimiento').length,
  }), [ambientesFiltrados]);

  const resetFiltros = () => {
    setBusqueda('');
    setFiltroEstado('todos');
    setFiltroBloque('todos');
  };

  const cerrarDrawer = () => {
    setAmbienteActivo(null);
    setNuevoEstado('');
    setNuevoResponsable('');
  };

  const abrirActualizacion = (ambiente) => {
    setAmbienteActivo(ambiente);
    setNuevoEstado(ambiente.estado);
    setNuevoResponsable(ambiente.responsable?.email || ambiente.responsable || '');
  };

  const handleActualizarAmbiente = async (e) => {
    e.preventDefault();
    if (!ambienteActivo) return;
    setIsSaving(true);
    try {
      await adminEdificioService.actualizarAmbiente(ambienteActivo.id, {
        estado: nuevoEstado,
        responsable: nuevoResponsable.trim() || undefined,
      });
      showAlert?.({
        title: 'Ambiente Actualizado',
        message: `${ambienteActivo.codigo} ahora está ${ESTADO_LABEL[nuevoEstado] || nuevoEstado}.`,
        type: 'success',
      });
      cerrarDrawer();
      cargarAmbientes();
    } catch (err) {
      showAlert?.({
        title: 'Error al actualizar ambiente',
        message: err?.message || 'No se pudo actualizar el ambiente.',
        type: 'error',
      });
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading && ambientes.length === 0) {
    return (
      <div className="aforo-content" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '60vh', color: '#64748B' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '14px' }}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ animation: 'spin 1s linear infinite' }}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <span>Cargando control de aforo...</span>
        </div>
      </div>
    );
  }

  if (errorMessage && ambientes.length === 0) {
    return (
      <div className="aforo-content" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '60vh', textAlign: 'center', padding: '24px' }}>
        <div style={{ fontSize: '48px', marginBottom: '16px' }}>⚠️</div>
        <h2 style={{ color: '#0F172A', marginBottom: '8px' }}>No se pudo cargar el aforo</h2>
        <p style={{ color: '#64748B', maxWidth: '400px', margin: '0 auto 16px' }}>{errorMessage}</p>
        <Button variant="secondary" onClick={cargarAmbientes}>Reintentar</Button>
      </div>
    );
  }

  return (
    <div className="aforo-content">
      <PageHeader
        modulo="ADMINISTRADOR DE EDIFICIO • CIDE SOACHA"
        title="Control de Aforo"
        subtitle="Estado operativo, capacidad y disponibilidad de los ambientes por bloque y piso."
      />

      {/* KPIs superiores */}
      <section className="kpis-row">
        <div className="kpi-card">
          <span className="kpi-label">Total Ambientes</span>
          <span className="kpi-valor">{kpis.total}</span>
        </div>
        <div className="kpi-card kpi-disponibles">
          <span className="kpi-label">Disponibles</span>
          <span className="kpi-valor">{kpis.disponibles}</span>
        </div>
        <div className="kpi-card kpi-ocupados">
          <span className="kpi-label">Ocupados</span>
          <span className="kpi-valor">{kpis.ocupados}</span>
        </div>
        <div className="kpi-card kpi-mantenimiento">
          <span className="kpi-label">En Mantenimiento</span>
          <span className="kpi-valor">{kpis.mantenimiento}</span>
        </div>
        <div className="kpi-card kpi-aforo">
          <span className="kpi-label">Aforo Total</span>
          <span className="kpi-valor">{kpis.aforoTotal}</span>
        </div>
      </section>

      {/* Búsqueda y filtros */}
      <section className="aforo-filters-section">
        <div className="filter-search-row">
          <SearchFilterBar
            value={busqueda}
            onChange={setBusqueda}
            onClear={resetFiltros}
            placeholder="Buscar por código, nombre, bloque o piso..."
            inputRef={searchInputRef}
          />
        </div>
        <div className="filter-pills-container">
          <FilterPillsRow
            items={[
              { key: 'todos', label: 'Todos', count: contadores.todos },
              { key: 'disponible', label: 'Disponible', count: contadores.disponible, dotColor: '#39a900' },
              { key: 'ocupado', label: 'Ocupado', count: contadores.ocupado, dotColor: '#ba1a1a' },
              { key: 'mantenimiento', label: 'Mantenimiento', count: contadores.mantenimiento, dotColor: '#3c627f' },
            ]}
            activeKey={filtroEstado}
            onChange={setFiltroEstado}
          />
          <FilterPillsRow
            items={[
              { key: 'todos', label: 'Todos los Bloques', count: contadores.todos },
              ...bloques.map((bloque) => ({
                key: bloque,
                label: bloque,
                count: ambientesFiltrados.filter((a) => a.bloque === bloque).length,
              })),
            ]}
            activeKey={filtroBloque}
            onChange={setFiltroBloque}
            className="filter-pills-row-bloque"
          />
        </div>
      </section>

      {/* Tabla de ambientes */}
      <section className="aforo-table-card">
        <div className="table-responsive">
          <table className="aforo-table">
            <thead>
              <tr>
                <th>CÓDIGO / NOMBRE</th>
                <th>TIPO</th>
                <th>BLOQUE / PISO</th>
                <th>AFORO MÁX.</th>
                <th>ESTADO</th>
                <th className="text-right">ACCIONES</th>
              </tr>
            </thead>
            <tbody>
              {ambientesPaginados.length > 0 ? (
                ambientesPaginados.map((item) => (
                  <tr key={item.id}>
                    <td data-label="Código / Nombre">
                      <div>
                        <div className="codigo-ambiente">{item.codigo}</div>
                        <div className="nombre-ambiente">{item.nombre}</div>
                      </div>
                    </td>

                    <td data-label="Tipo">
                      <div className="tipo-cell">
                        <span className="tipo-badge">{TIPO_LABEL[item.tipo] || item.tipo}</span>
                      </div>
                    </td>

                    <td data-label="Bloque / Piso">
                      <div className="ubicacion-cell">
                        <span className="ubicacion-label">{item.bloque || '—'}</span>
                        <span className="ubicacion-sep">/</span>
                        <span className="ubicacion-label">{item.piso || '—'}</span>
                      </div>
                    </td>

                    <td data-label="Aforo Máx.">
                      <div className="aforo-cell">
                        <span className="aforo-valor">{item.aforo_maximo ?? 0}</span>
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
                      <Button variant="primary" size="small" onClick={() => abrirActualizacion(item)} title="Actualizar Estado">
                        <span>Actualizar</span>
                      </Button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={6} className="empty-table-cell">
                    <EmptyState
                      message="No se encontraron ambientes con los filtros actuales."
                      onReset={resetFiltros}
                      resetLabel="Mostrar todos los ambientes"
                    />
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="table-footer">
          <div className="pagination-summary">
            Mostrando <strong>{ambientesFiltrados.length === 0 ? 0 : indiceInicio + 1} - {Math.min(indiceFin, ambientesFiltrados.length)}</strong> de <strong>{ambientesFiltrados.length}</strong> ambientes
          </div>
          <PaginationControls
            paginaActual={paginaActual}
            totalPaginas={totalPaginas}
            onPageChange={setPaginaActual}
            resumen=""
          />
        </div>
      </section>

      {/* DRAWER: Actualizar Estado del Ambiente */}
      {ambienteActivo && (
        <DetailDrawer
          isOpen
          onClose={cerrarDrawer}
          title="Actualizar Estado de Ambiente"
          subtitle={`Ambiente: ${ambienteActivo.codigo} - ${ambienteActivo.nombre}`}
          radicado={ambienteActivo.codigo}
          footerActions={
            <div className="drawer-footer-actions">
              <Button variant="secondary" onClick={cerrarDrawer} disabled={isSaving}>
                Cancelar
              </Button>
              <Button variant="primary" type="button" onClick={(e) => handleActualizarAmbiente(e)} disabled={isSaving}>
                {isSaving ? 'Guardando...' : 'Actualizar Ambiente'}
              </Button>
            </div>
          }
        >
          <form className="drawer-form" onSubmit={handleActualizarAmbiente}>
            <div className="form-group">
              <label className="form-label">Estado Operativo <span className="req">*</span></label>
              <select
                className="form-select"
                value={nuevoEstado}
                onChange={(e) => setNuevoEstado(e.target.value)}
                required
              >
                <option value="disponible">Disponible</option>
                <option value="ocupado">Ocupado</option>
                <option value="mantenimiento">En Mantenimiento</option>
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">Responsable (correo)</label>
              <input
                className="form-input"
                type="email"
                value={nuevoResponsable}
                onChange={(e) => setNuevoResponsable(e.target.value)}
                placeholder="responsable@sena.edu.co"
              />
            </div>

            <div className="form-group meta-info">
              <label className="form-label">Información del Ambiente</label>
              <div className="meta-row">
                <span><strong>Código:</strong> {ambienteActivo.codigo}</span>
                <span><strong>Tipo:</strong> {TIPO_LABEL[ambienteActivo.tipo] || ambienteActivo.tipo}</span>
              </div>
              <div className="meta-row">
                <span><strong>Bloque / Piso:</strong> {ambienteActivo.bloque || '—'} / {ambienteActivo.piso || '—'}</span>
                <span><strong>Aforo Máximo:</strong> {ambienteActivo.aforo_maximo ?? 0}</span>
              </div>
              <div className="meta-row">
                <span><strong>Estado actual:</strong> <StatusBadge estado={ESTADO_LABEL[ambienteActivo.estado]} variant={ESTADO_VARIANT[ambienteActivo.estado]} /></span>
              </div>
            </div>
          </form>
        </DetailDrawer>
      )}
    </div>
  );
};

export default ControlAforo;
