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
import facilitadorService from '../../services/facilitadorService';
import './GestionAsignacionHorarios.css';

const ITEMS_POR_PAGINA = 8;

const DIA_SEMANA_LABEL = {
  1: 'Lunes',
  2: 'Martes',
  3: 'Miércoles',
  4: 'Jueves',
  5: 'Viernes',
  6: 'Sábado',
  7: 'Domingo',
};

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

export const GestionAsignacionHorarios = () => {
  const { showAlert } = useAlert() || {};

  const [mallas, setMallas] = useState([]);
  const [ambientes, setAmbientes] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');

  const [busqueda, setBusqueda] = useState('');
  const [filtroAmbiente, setFiltroAmbiente] = useState('todos');
  const [filtroDia, setFiltroDia] = useState('todos');
  const [paginaActual, setPaginaActual] = useState(1);

  const searchInputRef = useRef(null);

  // Drawer de edición / reasignación
  const [mallaActiva, setMallaActiva] = useState(null);
  const [isUpdating, setIsUpdating] = useState(false);
  const [editForm, setEditForm] = useState(null);

  const cargarDatos = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage('');
    try {
      const [mallasData, ambData] = await Promise.all([
        facilitadorService.getMallasHorarias({ page_size: 100 }),
        facilitadorService.getAmbientes({ page_size: 100 }),
      ]);

      const mallasList = Array.isArray(mallasData) ? mallasData : mallasData.results || [];
      const ambList = Array.isArray(ambData) ? ambData : ambData.results || [];

      setMallas(mallasList);
      setAmbientes(ambList);
    } catch (err) {
      setErrorMessage(err?.message || 'No se pudo cargar la gestión de horarios.');
      setMallas([]);
      setAmbientes([]);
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
        setMallaActiva(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const mallasFiltradas = useMemo(() => {
    const q = busqueda.toLowerCase().trim();
    return mallas.filter((item) => {
      const coincideAmbiente =
        filtroAmbiente === 'todos' ||
        (typeof item.ambiente === 'object'
          ? String(item.ambiente.codigo ?? item.ambiente.nombre ?? '').toLowerCase().includes(filtroAmbiente.toLowerCase())
          : String(item.ambiente ?? '').toLowerCase().includes(filtroAmbiente.toLowerCase()));
      const coincideDia = filtroDia === 'todos' || String(item.dia_semana) === filtroDia;
      const coincideTexto =
        !q ||
        String(item.ficha ?? '').toLowerCase().includes(q) ||
        String(item.programa ?? '').toLowerCase().includes(q) ||
        String(item.instructor?.email ?? item.instructor ?? '').toLowerCase().includes(q);
      return coincideAmbiente && coincideDia && coincideTexto;
    });
  }, [mallas, filtroAmbiente, filtroDia, busqueda]);

  useEffect(() => {
    setPaginaActual(1);
  }, [filtroAmbiente, filtroDia, busqueda]);

  const totalPaginas = Math.max(1, Math.ceil(mallasFiltradas.length / ITEMS_POR_PAGINA));
  const indiceInicio = (paginaActual - 1) * ITEMS_POR_PAGINA;
  const indiceFin = indiceInicio + ITEMS_POR_PAGINA;
  const mallasPaginadas = mallasFiltradas.slice(indiceInicio, indiceFin);

  // KPIs de asignación
  const kpis = useMemo(() => {
    const total = mallas.length;
    const ambientesAsignados = new Set(mallas.map((m) => (typeof m.ambiente === 'object' ? m.ambiente.id : m.ambiente))).size;
    const ocupados = ambientes.filter((a) => a.estado === 'ocupado').length;
    const disponibles = ambientes.filter((a) => a.estado === 'disponible').length;
    return { total, ambientesAsignados, ocupados, disponibles };
  }, [mallas, ambientes]);

  const contadores = useMemo(() => {
    const counts = { todos: mallasFiltradas.length };
    const dias = new Set(mallasFiltradas.map((m) => String(m.dia_semana)));
    dias.forEach((dia) => {
      counts[dia] = mallasFiltradas.filter((m) => String(m.dia_semana) === dia).length;
    });
    return counts;
  }, [mallasFiltradas]);

  const resetFiltros = () => {
    setBusqueda('');
    setFiltroAmbiente('todos');
    setFiltroDia('todos');
  };

  const cerrarDrawer = () => {
    setMallaActiva(null);
    setEditForm(null);
  };

  const abrirEdicion = (malla) => {
    setMallaActiva(malla);
    setEditForm({
      id: malla.id,
      ambiente: typeof malla.ambiente === 'object' ? malla.ambiente.id : malla.ambiente,
      instructor: typeof malla.instructor === 'object' ? malla.instructor.email || malla.instructor : malla.instructor || '',
      ficha: malla.ficha || '',
      programa: malla.programa || '',
      competencia: malla.competencia || '',
      trimestre: malla.trimestre || '',
      jornada: malla.jornada || 'mañana',
      dia_semana: String(malla.dia_semana || '1'),
      hora_inicio: malla.hora_inicio || '',
      hora_fin: malla.hora_fin || '',
      aprendices_convocados: String(malla.aprendices_convocados || ''),
    });
  };

  const handleCambioEdit = (key, value) => {
    setEditForm((prev) => ({ ...prev, [key]: value }));
  };

  const handleActualizarAsignacion = async (e) => {
    e.preventDefault();
    if (!editForm) return;
    setIsUpdating(true);
    try {
      await facilitadorService.actualizarMallaHoraria(editForm.id, {
        ambiente: parseInt(editForm.ambiente, 10) || undefined,
        instructor: editForm.instructor.trim() || undefined,
        ficha: editForm.ficha.trim() || undefined,
        programa: editForm.programa.trim() || undefined,
        competencia: editForm.competencia.trim() || undefined,
        trimestre: editForm.trimestre.trim() || undefined,
        jornada: editForm.jornada,
        dia_semana: parseInt(editForm.dia_semana, 10),
        hora_inicio: editForm.hora_inicio,
        hora_fin: editForm.hora_fin,
        aprendices_convocados: parseInt(editForm.aprendices_convocados, 10) || 0,
      });
      showAlert?.({
        title: 'Asignación Actualizada',
        message: 'El horario se actualizó correctamente.',
        type: 'success',
      });
      cerrarDrawer();
      cargarDatos();
    } catch (err) {
      showAlert?.({
        title: 'Error al actualizar',
        message: err?.message || 'No se pudo actualizar la asignación.',
        type: 'error',
      });
    } finally {
      setIsUpdating(false);
    }
  };

  const handleEliminarAsignacion = async (id) => {
    if (!window.confirm('¿Está seguro de eliminar esta asignación de horario?')) return;
    try {
      await facilitadorService.eliminarMallaHoraria(id);
      showAlert?.({
        title: 'Asignación Eliminada',
        message: 'La asignación de horario se eliminó correctamente.',
        type: 'success',
      });
      cargarDatos();
    } catch (err) {
      showAlert?.({
        title: 'Error al eliminar',
        message: err?.message || 'No se pudo eliminar la asignación.',
        type: 'error',
      });
    }
  };

  if (isLoading && mallas.length === 0 && ambientes.length === 0) {
    return (
      <div className="asignacion-content" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '60vh', color: '#64748B' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '14px' }}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ animation: 'spin 1s linear infinite' }}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <span>Cargando asignación de horarios...</span>
        </div>
      </div>
    );
  }

  if (errorMessage && mallas.length === 0 && ambientes.length === 0) {
    return (
      <div className="asignacion-content" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '60vh', textAlign: 'center', padding: '24px' }}>
        <div style={{ fontSize: '48px', marginBottom: '16px' }}>⚠️</div>
        <h2 style={{ color: '#0F172A', marginBottom: '8px' }}>No se pudo cargar la asignación</h2>
        <p style={{ color: '#64748B', maxWidth: '400px', margin: '0 auto 16px' }}>{errorMessage}</p>
        <Button variant="secondary" onClick={cargarDatos}>Reintentar</Button>
      </div>
    );
  }

  return (
    <div className="asignacion-content">
      <PageHeader
        modulo="FACILITADOR • CIDE SOACHA"
        title="Gestión de Asignación de Horarios"
        subtitle="Modificación de horarios, reasignación de ambientes y control de disponibilidad de aulas."
      />

      {/* KPIs superiores */}
      <section className="kpis-row">
        <div className="kpi-card">
          <span className="kpi-label">Total Asignaciones</span>
          <span className="kpi-valor">{kpis.total}</span>
        </div>
        <div className="kpi-card kpi-ambientes">
          <span className="kpi-label">Ambientes Asignados</span>
          <span className="kpi-valor">{kpis.ambientesAsignados}</span>
        </div>
        <div className="kpi-card kpi-ocupados">
          <span className="kpi-label">Ambientes Ocupados</span>
          <span className="kpi-valor">{kpis.ocupados}</span>
        </div>
        <div className="kpi-card kpi-disponibles">
          <span className="kpi-label">Ambientes Disponibles</span>
          <span className="kpi-valor">{kpis.disponibles}</span>
        </div>
      </section>

      {/* Búsqueda */}
      <section className="asignacion-filters-section">
        <div className="filter-search-row">
          <SearchFilterBar
            value={busqueda}
            onChange={setBusqueda}
            onClear={resetFiltros}
            placeholder="Buscar por ambiente, ficha, programa o instructor..."
            inputRef={searchInputRef}
          />
        </div>
        <div className="filter-pills-container">
          <FilterPillsRow
            items={[
              { key: 'todos', label: 'Todos', count: contadores.todos },
              ...Object.entries(contadores)
                .filter(([k]) => k !== 'todos')
                .map(([dia, count]) => ({
                  key: dia,
                  label: DIA_SEMANA_LABEL[dia] || `Día ${dia}`,
                  count,
                })),
            ]}
            activeKey={filtroDia}
            onChange={setFiltroDia}
          />
          <FilterPillsRow
            items={[
              { key: 'todos', label: 'Todos Ambientes', count: contadores.todos },
              ...ambientes.map((amb) => ({
                key: String(amb.id),
                label: `${amb.codigo} - ${amb.nombre}`,
                count: mallasFiltradas.filter((m) => {
                  const ambId = typeof m.ambiente === 'object' ? m.ambiente.id : m.ambiente;
                  return ambId === amb.id;
                }).length,
                dotColor: amb.estado === 'disponible' ? '#39a900' : amb.estado === 'ocupado' ? '#ba1a1a' : '#3c627f',
              })),
            ]}
            activeKey={filtroAmbiente}
            onChange={setFiltroAmbiente}
            className="filter-pills-row-ambiente"
          />
        </div>
      </section>

      {/* Tabla de asignaciones */}
      <section className="asignacion-table-card">
        <div className="table-responsive">
          <table className="asignacion-table">
            <thead>
              <tr>
                <th>AMBIENTE / ESTADO</th>
                <th>DÍA / JORNADA</th>
                <th>FRANJA HORARIA</th>
                <th>FICHA / PROGRAMA</th>
                <th>INSTRUCTOR</th>
                <th>APRENDICES</th>
                <th className="text-right">ACCIONES</th>
              </tr>
            </thead>
            <tbody>
              {mallasPaginadas.length > 0 ? (
                mallasPaginadas.map((item) => {
                  const amb = typeof item.ambiente === 'object' ? item.ambiente : null;
                  const inst = typeof item.instructor === 'object' ? item.instructor : null;
                  const ambEstado = amb?.estado || 'disponible';
                  return (
                    <tr key={item.id}>
                      <td data-label="Ambiente / Estado">
                        <div className="ambiente-cell">
                          <span className="ambiente-codigo">{amb?.codigo || item.ambiente || '—'}</span>
                          <span className="ambiente-nombre">{amb?.nombre || ''}</span>
                          <StatusBadge
                            estado={ESTADO_LABEL[ambEstado] || ambEstado}
                            variant={ESTADO_VARIANT[ambEstado] || 'default'}
                            showDot
                          />
                        </div>
                      </td>

                      <td data-label="Día / Jornada">
                        <div className="dia-jornada-cell">
                          <span className="dia-label">{DIA_SEMANA_LABEL[item.dia_semana] || item.dia_semana}</span>
                          <span className="jornada-badge">{item.jornada || '—'}</span>
                        </div>
                      </td>

                      <td data-label="Franja Horaria">
                        <div className="franja-cell">
                          <span className="franja-hora">
                            {item.hora_inicio ? item.hora_inicio.slice(0, 5) : '—'} - {item.hora_fin ? item.hora_fin.slice(0, 5) : '—'}
                          </span>
                        </div>
                      </td>

                      <td data-label="Ficha / Programa">
                        <div className="ficha-cell">
                          <span className="ficha-valor">{item.ficha || '—'}</span>
                          <span className="programa-valor">{item.programa || '—'}</span>
                        </div>
                      </td>

                      <td data-label="Instructor">
                        <div className="instructor-cell">
                          <span className="instructor-valor">{inst?.email || inst?.username || item.instructor || '—'}</span>
                        </div>
                      </td>

                      <td data-label="Aprendices">
                        <div className="aprendices-cell">
                          <span className="aprendices-valor">{item.aprendices_convocados ?? '—'}</span>
                        </div>
                      </td>

                      <td data-label="Acciones" className="text-right actions-cell">
                        <div className="actions-group">
                          <Button variant="ghost" size="small" onClick={() => abrirEdicion(item)} title="Editar asignación">
                            <span className="btn-icon">✏️</span><span>Editar</span>
                          </Button>
                          <Button variant="danger" size="small" onClick={() => handleEliminarAsignacion(item.id)} title="Eliminar asignación">
                            <span className="btn-icon">🗑️</span><span>Eliminar</span>
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={7} className="empty-table-cell">
                    <EmptyState
                      message="No se encontraron asignaciones con los filtros actuales."
                      onReset={resetFiltros}
                      resetLabel="Mostrar todas las asignaciones"
                    />
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="table-footer">
          <div className="pagination-summary">
            Mostrando <strong>{mallasFiltradas.length === 0 ? 0 : indiceInicio + 1} - {Math.min(indiceFin, mallasFiltradas.length)}</strong> de <strong>{mallasFiltradas.length}</strong> asignaciones
          </div>
          <PaginationControls
            paginaActual={paginaActual}
            totalPaginas={totalPaginas}
            onPageChange={setPaginaActual}
            resumen=""
          />
        </div>
      </section>

      {/* DRAWER: Editar / Reasignar Asignación */}
      {mallaActiva && editForm && (
        <DetailDrawer
          isOpen
          onClose={cerrarDrawer}
          title="Editar Asignación de Horario"
          subtitle={`Ambiente: ${mallaActiva.ambiente?.codigo || mallaActiva.ambiente}`}
          footerActions={
            <div className="drawer-footer-actions">
              <Button variant="secondary" onClick={cerrarDrawer} disabled={isUpdating}>
                Cancelar
              </Button>
              <Button variant="primary" type="button" onClick={(e) => handleActualizarAsignacion(e)} disabled={isUpdating}>
                {isUpdating ? 'Actualizando...' : 'Guardar Cambios'}
              </Button>
            </div>
          }
        >
          <form className="drawer-form" onSubmit={handleActualizarAsignacion}>
            <div className="form-grid">
              <div className="form-group">
                <label className="form-label">Ambiente <span className="req">*</span></label>
                <select
                  className="form-select"
                  value={editForm.ambiente}
                  onChange={(e) => handleCambioEdit('ambiente', e.target.value)}
                  required
                >
                  <option value="">Seleccione un ambiente</option>
                  {ambientes.map((amb) => (
                    <option key={amb.id} value={amb.id}>
                      {amb.codigo} - {amb.nombre}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">Instructor <span className="req">*</span></label>
                <input
                  className="form-input"
                  type="text"
                  value={editForm.instructor}
                  onChange={(e) => handleCambioEdit('instructor', e.target.value)}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Ficha</label>
                <input
                  className="form-input"
                  type="text"
                  value={editForm.ficha}
                  onChange={(e) => handleCambioEdit('ficha', e.target.value)}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Programa</label>
                <input
                  className="form-input"
                  type="text"
                  value={editForm.programa}
                  onChange={(e) => handleCambioEdit('programa', e.target.value)}
                />
              </div>
            </div>

            <div className="form-grid">
              <div className="form-group">
                <label className="form-label">Jornada <span className="req">*</span></label>
                <select
                  className="form-select"
                  value={editForm.jornada}
                  onChange={(e) => handleCambioEdit('jornada', e.target.value)}
                  required
                >
                  <option value="mañana">Mañana</option>
                  <option value="tarde">Tarde</option>
                  <option value="noche">Noche</option>
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">Día de la Semana <span className="req">*</span></label>
                <select
                  className="form-select"
                  value={editForm.dia_semana}
                  onChange={(e) => handleCambioEdit('dia_semana', e.target.value)}
                  required
                >
                  <option value="1">Lunes</option>
                  <option value="2">Martes</option>
                  <option value="3">Miércoles</option>
                  <option value="4">Jueves</option>
                  <option value="5">Viernes</option>
                  <option value="6">Sábado</option>
                  <option value="7">Domingo</option>
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">Hora Inicio <span className="req">*</span></label>
                <input
                  className="form-input"
                  type="time"
                  value={editForm.hora_inicio}
                  onChange={(e) => handleCambioEdit('hora_inicio', e.target.value)}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Hora Fin <span className="req">*</span></label>
                <input
                  className="form-input"
                  type="time"
                  value={editForm.hora_fin}
                  onChange={(e) => handleCambioEdit('hora_fin', e.target.value)}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Aprendices Convocados</label>
                <input
                  className="form-input"
                  type="number"
                  min="0"
                  value={editForm.aprendices_convocados}
                  onChange={(e) => handleCambioEdit('aprendices_convocados', e.target.value)}
                />
              </div>
            </div>

            <div className="form-group meta-info">
              <label className="form-label">Información de la Asignación</label>
              <div className="meta-row">
                <span><strong>Ficha:</strong> {editForm.ficha || '—'}</span>
                <span><strong>Programa:</strong> {editForm.programa || '—'}</span>
              </div>
              <div className="meta-row">
                <span><strong>Jornada:</strong> {editForm.jornada}</span>
                <span><strong>Día:</strong> {DIA_SEMANA_LABEL[editForm.dia_semana] || editForm.dia_semana}</span>
              </div>
            </div>
          </form>
        </DetailDrawer>
      )}
    </div>
  );
};

export default GestionAsignacionHorarios;
