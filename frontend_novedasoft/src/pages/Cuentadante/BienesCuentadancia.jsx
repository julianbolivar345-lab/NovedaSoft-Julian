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
import './BienesCuentadancia.css';

const ITEMS_POR_PAGINA = 8;

const ESTADO_LABEL = {
  Operativo: 'Operativo',
  'En Mantenimiento': 'En Mantenimiento',
  'En Revisión': 'En Revisión',
  'Fuera de Servicio': 'Fuera de Servicio',
};

const ESTADO_VARIANT = {
  Operativo: 'success',
  'En Mantenimiento': 'revision',
  'En Revisión': 'revision',
  'Fuera de Servicio': 'bloqueante',
};

export const BienesCuentadancia = () => {
  const { showAlert } = useAlert() || {};

  const [equipos, setEquipos] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');
  const [sinPermiso, setSinPermiso] = useState(false);

  const [busqueda, setBusqueda] = useState('');
  const [filtroEstado, setFiltroEstado] = useState('todos');
  const [filtroCategoria, setFiltroCategoria] = useState('todos');
  const [paginaActual, setPaginaActual] = useState(1);

  const searchInputRef = useRef(null);

  // Drawer de ficha técnica / actualización
  const [equipoActivo, setEquipoActivo] = useState(null);
  const [isSaving, setIsSaving] = useState(false);
  const [nuevoEstado, setNuevoEstado] = useState('');
  const [nuevasObservaciones, setNuevasObservaciones] = useState('');

  const cargarEquipos = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage('');
    setSinPermiso(false);
    try {
      const data = await cuentadanteService.getEquipos({ page_size: 100 });
      const list = Array.isArray(data) ? data : data.results || [];
      setEquipos(list);
    } catch (err) {
      const es403 = String(err?.message || '').includes('403');
      setSinPermiso(es403);
      setErrorMessage(
        es403
          ? 'No tienes permiso para consultar el inventario de equipos. Esta función está disponible para Coordinación y Soporte Técnico.'
          : err?.message || 'No se pudo cargar la lista de bienes.'
      );
      setEquipos([]);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    cargarEquipos();
  }, [cargarEquipos]);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
      if (e.key === 'Escape') {
        setEquipoActivo(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const equiposFiltrados = useMemo(() => {
    const q = busqueda.toLowerCase().trim();
    return equipos.filter((item) => {
      const coincideEstado =
        filtroEstado === 'todos' || item.estado_operativo === filtroEstado;
      const coincideCategoria =
        filtroCategoria === 'todos' || item.categoria === filtroCategoria;
      const coincideTexto =
        !q ||
        String(item.codigo_activo ?? '').toLowerCase().includes(q) ||
        String(item.nombre ?? '').toLowerCase().includes(q) ||
        String(item.descripcion ?? '').toLowerCase().includes(q) ||
        String(item.placa?.numero_placa ?? item.placa ?? '').toLowerCase().includes(q) ||
        String(item.placa?.serial_fabricante ?? '').toLowerCase().includes(q) ||
        String(item.puesto_ubicacion ?? '').toLowerCase().includes(q);
      return coincideEstado && coincideCategoria && coincideTexto;
    });
  }, [equipos, filtroEstado, filtroCategoria, busqueda]);

  useEffect(() => {
    setPaginaActual(1);
  }, [filtroEstado, filtroCategoria, busqueda]);

  const totalPaginas = Math.max(1, Math.ceil(equiposFiltrados.length / ITEMS_POR_PAGINA));
  const indiceInicio = (paginaActual - 1) * ITEMS_POR_PAGINA;
  const indiceFin = indiceInicio + ITEMS_POR_PAGINA;
  const equiposPaginados = equiposFiltrados.slice(indiceInicio, indiceFin);

  // KPIs de bienes
  const kpis = useMemo(() => {
    const total = equipos.length;
    const operativos = equipos.filter((e) => e.estado_operativo === 'Operativo').length;
    const mantenimiento = equipos.filter((e) => e.estado_operativo === 'En Mantenimiento').length;
    const revision = equipos.filter((e) => e.estado_operativo === 'En Revisión').length;
    return { total, operativos, mantenimiento, revision };
  }, [equipos]);

  const contadores = useMemo(() => {
    const counts = { todos: equiposFiltrados.length };
    const estados = new Set(equiposFiltrados.map((e) => e.estado_operativo));
    estados.forEach((est) => {
      counts[est] = equiposFiltrados.filter((e) => e.estado_operativo === est).length;
    });
    const cats = new Set(equiposFiltrados.map((e) => e.categoria));
    cats.forEach((cat) => {
      counts[cat] = equiposFiltrados.filter((e) => e.categoria === cat).length;
    });
    return counts;
  }, [equiposFiltrados]);

  const resetFiltros = () => {
    setBusqueda('');
    setFiltroEstado('todos');
    setFiltroCategoria('todos');
  };

  const cerrarDrawer = () => {
    setEquipoActivo(null);
    setNuevoEstado('');
    setNuevasObservaciones('');
  };

  const abrirFicha = (equipo) => {
    setEquipoActivo(equipo);
    setNuevoEstado(equipo.estado_operativo);
    setNuevasObservaciones(equipo.observaciones || '');
  };

  const handleActualizarEquipo = async (e) => {
    e.preventDefault();
    if (!equipoActivo) return;
    setIsSaving(true);
    try {
      await cuentadanteService.actualizarEquipo(equipoActivo.id, {
        estado_operativo: nuevoEstado,
        observaciones: nuevasObservaciones.trim() || undefined,
      });
      showAlert?.({
        title: 'Bien Actualizado',
        message: `El bien ${equipoActivo.codigo_activo} se actualizó correctamente.`,
        type: 'success',
      });
      cerrarDrawer();
      cargarEquipos();
    } catch (err) {
      showAlert?.({
        title: 'Error al actualizar',
        message: err?.message || 'No se pudo actualizar el bien.',
        type: 'error',
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleReportarNovedad = (e) => {
    e.preventDefault();
    if (!equipoActivo) return;
    cerrarDrawer();
    showAlert?.({
      title: 'Reportar Novedad',
      message: `Se abrirá el formulario para reportar una novedad del bien ${equipoActivo.codigo_activo}.`,
      type: 'info',
    });
  };

  if (isLoading && equipos.length === 0) {
    return (
      <div className="bienes-content" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '60vh', color: '#64748B' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '14px' }}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ animation: 'spin 1s linear infinite' }}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <span>Cargando bienes de cuentadancia...</span>
        </div>
      </div>
    );
  }

  if ((errorMessage || sinPermiso) && equipos.length === 0) {
    return (
      <div className="bienes-content" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '60vh', textAlign: 'center', padding: '24px' }}>
        <div style={{ fontSize: '48px', marginBottom: '16px' }}>⚠️</div>
        <h2 style={{ color: '#0F172A', marginBottom: '8px' }}>
          {sinPermiso ? 'Sin permiso para consultar bienes' : 'No se pudieron cargar los bienes'}
        </h2>
        <p style={{ color: '#64748B', maxWidth: '400px', margin: '0 auto 16px' }}>{errorMessage}</p>
        {sinPermiso && (
          <Button variant="secondary" onClick={() => showAlert?.({ title: 'Permiso requerido', message: 'Consulte con el administrador del centro para habilitar el acceso al inventario.', type: 'warning' })}>
            Entendido
          </Button>
        )}
      </div>
    );
  }

  return (
    <div className="bienes-content">
      <PageHeader
        modulo="CUENTADANTE • CIDE SOACHA"
        title="Bienes de Cuentadancia"
        subtitle="Listado y gestión de equipos y materiales bajo su custodia. Puede actualizar estado operativo y observar incidencias."
      />

      {/* KPIs superiores */}
      <section className="kpis-row">
        <div className="kpi-card">
          <span className="kpi-label">Total Bienes</span>
          <span className="kpi-valor">{kpis.total}</span>
        </div>
        <div className="kpi-card kpi-operativos">
          <span className="kpi-label">Operativos</span>
          <span className="kpi-valor">{kpis.operativos}</span>
        </div>
        <div className="kpi-card kpi-mantenimiento">
          <span className="kpi-label">En Mantenimiento</span>
          <span className="kpi-valor">{kpis.mantenimiento}</span>
        </div>
        <div className="kpi-card kpi-revision">
          <span className="kpi-label">En Revisión</span>
          <span className="kpi-valor">{kpis.revision}</span>
        </div>
      </section>

      {/* Búsqueda y filtros */}
      <section className="bienes-filters-section">
        <div className="filter-search-row">
          <SearchFilterBar
            value={busqueda}
            onChange={setBusqueda}
            onClear={resetFiltros}
            placeholder="Buscar por código, placa, serial, nombre o ubicación..."
            inputRef={searchInputRef}
          />
        </div>
        <div className="filter-pills-container">
          <FilterPillsRow
            items={[
              { key: 'todos', label: 'Todos', count: contadores.todos },
              { key: 'Operativo', label: 'Operativo', count: contadores.Operativo || 0, dotColor: '#39a900' },
              { key: 'En Mantenimiento', label: 'Mantenimiento', count: contadores['En Mantenimiento'] || 0, dotColor: '#3c627f' },
              { key: 'En Revisión', label: 'Revisión', count: contadores['En Revisión'] || 0, dotColor: '#3c627f' },
              { key: 'Fuera de Servicio', label: 'Fuera de Servicio', count: contadores['Fuera de Servicio'] || 0, dotColor: '#ba1a1a' },
            ]}
            activeKey={filtroEstado}
            onChange={setFiltroEstado}
          />
          <FilterPillsRow
            items={[
              { key: 'todos', label: 'Todas Categorías', count: contadores.todos },
              ...Object.entries(contadores)
                .filter(([k]) => !['todos', 'Operativo', 'En Mantenimiento', 'En Revisión', 'Fuera de Servicio'].includes(k))
                .map(([cat, count]) => ({ key: cat, label: cat, count })),
            ]}
            activeKey={filtroCategoria}
            onChange={setFiltroCategoria}
            className="filter-pills-row-categoria"
          />
        </div>
      </section>

      {/* Mensaje de permiso vacío */}
      {sinPermiso && (
        <EmptyState
          message="No tienes permiso para consultar el inventario de equipos. Esta funcionalidad está disponible para Coordinación y Soporte Técnico."
          resetLabel="Entendido"
          onReset={() => showAlert?.({ title: 'Permiso', message: 'Contacte al administrador del centro.', type: 'warning' })}
          className="empty-permiso"
        />
      )}

      {/* Tabla de bienes */}
      <section className="bienes-table-card">
        <div className="table-responsive">
          <table className="bienes-table">
            <thead>
              <tr>
                <th>CÓDIGO / NOMBRE</th>
                <th>PLACA / SERIAL</th>
                <th>CATEGORÍA</th>
                <th>UBICACIÓN</th>
                <th>ESTADO</th>
                <th className="text-right">ACCIONES</th>
              </tr>
            </thead>
            <tbody>
              {equiposPaginados.length > 0 ? (
                equiposPaginados.map((item) => {
                  const placa = item.placa || {};
                  return (
                    <tr key={item.id}>
                      <td data-label="Código / Nombre">
                        <div>
                          <div className="codigo-activo">{item.codigo_activo}</div>
                          <div className="nombre-bien">{item.nombre || 'Sin nombre'}</div>
                          {item.descripcion && <div className="desc-bien">{item.descripcion}</div>}
                        </div>
                      </td>

                      <td data-label="Placa / Serial">
                        <div className="placa-serial">
                          <span className="placa-numero">{placa.numero_placa || '—'}</span>
                          <span className="serial-fab">{placa.serial_fabricante || '—'}</span>
                        </div>
                      </td>

                      <td data-label="Categoría">
                        <div className="categoria-cell">
                          <span className="categoria-badge">{item.categoria || 'General'}</span>
                        </div>
                      </td>

                      <td data-label="Ubicación">
                        <div className="ubicacion-cell">
                          <span className="ubicacion-label">{item.puesto_ubicacion || '—'}</span>
                          {item.ambiente && <span className="ambiente-cell">• {typeof item.ambiente === 'object' ? item.ambiente?.codigo || item.ambiente?.nombre : item.ambiente}</span>}
                        </div>
                      </td>

                      <td data-label="Estado">
                        <StatusBadge
                          estado={ESTADO_LABEL[item.estado_operativo] || item.estado_operativo}
                          variant={ESTADO_VARIANT[item.estado_operativo] || 'default'}
                          showDot
                        />
                      </td>

                      <td data-label="Acciones" className="text-right actions-cell">
                        <div className="actions-group">
                          <Button variant="ghost" size="small" onClick={() => abrirFicha(item)} title="Ver ficha técnica">
                            <span className="btn-icon">📋</span><span>Ficha</span>
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={6} className="empty-table-cell">
                    <EmptyState
                      message="No se encontraron bienes con los filtros actuales."
                      onReset={resetFiltros}
                      resetLabel="Mostrar todos los bienes"
                    />
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="table-footer">
          <div className="pagination-summary">
            Mostrando <strong>{equiposFiltrados.length === 0 ? 0 : indiceInicio + 1} - {Math.min(indiceFin, equiposFiltrados.length)}</strong> de <strong>{equiposFiltrados.length}</strong> bienes
          </div>
          <PaginationControls
            paginaActual={paginaActual}
            totalPaginas={totalPaginas}
            onPageChange={setPaginaActual}
            resumen=""
          />
        </div>
      </section>

      {/* DRAWER: Ficha técnica y actualización de bien */}
      {equipoActivo && (
        <DetailDrawer
          isOpen
          onClose={cerrarDrawer}
          title="Ficha Técnica del Bien"
          subtitle={`Código: ${equipoActivo.codigo_activo}`}
          radicado={equipoActivo.codigo_activo}
          footerActions={
            <div className="drawer-footer-actions">
              <Button variant="secondary" onClick={cerrarDrawer} disabled={isSaving}>
                Cancelar
              </Button>
              <Button variant="primary" type="button" onClick={(e) => handleActualizarEquipo(e)} disabled={isSaving}>
                {isSaving ? 'Guardando...' : 'Guardar Cambios'}
              </Button>
            </div>
          }
        >
          <form className="drawer-form" onSubmit={handleActualizarEquipo}>
            <div className="form-group">
              <label className="form-label">Estado Operativo <span className="req">*</span></label>
              <select
                className="form-select"
                value={nuevoEstado}
                onChange={(e) => setNuevoEstado(e.target.value)}
                required
              >
                <option value="Operativo">Operativo</option>
                <option value="En Mantenimiento">En Mantenimiento</option>
                <option value="En Revisión">En Revisión</option>
                <option value="Fuera de Servicio">Fuera de Servicio</option>
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">Observaciones / Historial Técnico</label>
              <textarea
                className="form-textarea"
                rows="3"
                value={nuevasObservaciones}
                onChange={(e) => setNuevasObservaciones(e.target.value)}
                placeholder="Observaciones sobre el estado del bien..."
              />
            </div>

            <div className="form-group meta-info">
              <label className="form-label">Información del Bien</label>
              <div className="meta-row">
                <span><strong>Código Activo:</strong> {equipoActivo.codigo_activo}</span>
                <span><strong>Nombre:</strong> {equipoActivo.nombre || 'Sin nombre'}</span>
              </div>
              <div className="meta-row">
                <span><strong>Placa:</strong> {equipoActivo.placa?.numero_placa || '—'}</span>
                <span><strong>Serial:</strong> {equipoActivo.placa?.serial_fabricante || '—'}</span>
              </div>
              <div className="meta-row">
                <span><strong>Categoría:</strong> {equipoActivo.categoria || 'General'}</span>
                <span><strong>Ubicación:</strong> {equipoActivo.puesto_ubicacion || '—'}</span>
              </div>
              <div className="meta-row">
                <span><strong>Cuentadante asignado:</strong> {typeof equipoActivo.cuentadante === 'object' ? equipoActivo.cuentadante?.email || equipoActivo.cuentadante?.username : equipoActivo.cuentadante || '—'}</span>
              </div>
            </div>

            <div className="drawer-actions-bottom">
              <Button variant="danger" type="button" onClick={handleReportarNovedad} disabled={isSaving}>
                ⚠️ Reportar Novedad sobre este Bien
              </Button>
            </div>
          </form>
        </DetailDrawer>
      )}
    </div>
  );
};

export default BienesCuentadancia;
