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
import './CargaMallaHoraria.css';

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

const JORNADA_LABEL = {
  mañana: 'Mañana',
  tarde: 'Tarde',
  noche: 'Noche',
};

export const CargaMallaHoraria = () => {
  const { showAlert } = useAlert() || {};

  const [mallas, setMallas] = useState([]);
  const [ambientes, setAmbientes] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');

  const [busqueda, setBusqueda] = useState('');
  const [filtroAmbiente, setFiltroAmbiente] = useState('todos');
  const [filtroJornada, setFiltroJornada] = useState('todos');
  const [paginaActual, setPaginaActual] = useState(1);

  const searchInputRef = useRef(null);

  // Formulario de creación de malla
  const [formularioAbierto, setFormularioAbierto] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const [mallaForm, setMallaForm] = useState({
    ambiente: '',
    instructor: '',
    ficha: '',
    programa: '',
    competencia: '',
    trimestre: '',
    jornada: 'mañana',
    dia_semana: '1',
    hora_inicio: '',
    hora_fin: '',
    aprendices_convocados: '',
  });

  // Drawer de edición/eliminación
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
      setErrorMessage(err?.message || 'No se pudo cargar la malla horaria.');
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
      const coincideJornada = filtroJornada === 'todos' || item.jornada === filtroJornada;
      const coincideTexto =
        !q ||
        String(item.ficha ?? '').toLowerCase().includes(q) ||
        String(item.programa ?? '').toLowerCase().includes(q) ||
        String(item.competencia ?? '').toLowerCase().includes(q) ||
        String(item.instructor?.email ?? item.instructor ?? '').toLowerCase().includes(q);
      return coincideAmbiente && coincideJornada && coincideTexto;
    });
  }, [mallas, filtroAmbiente, filtroJornada, busqueda]);

  useEffect(() => {
    setPaginaActual(1);
  }, [filtroAmbiente, filtroJornada, busqueda]);

  const totalPaginas = Math.max(1, Math.ceil(mallasFiltradas.length / ITEMS_POR_PAGINA));
  const indiceInicio = (paginaActual - 1) * ITEMS_POR_PAGINA;
  const indiceFin = indiceInicio + ITEMS_POR_PAGINA;
  const mallasPaginadas = mallasFiltradas.slice(indiceInicio, indiceFin);

  // KPIs
  const kpis = useMemo(() => {
    const total = mallas.length;
    const porAmbiente = new Set(mallas.map((m) => (typeof m.ambiente === 'object' ? m.ambiente.codigo : m.ambiente))).size;
    return { total, ambientes: porAmbiente };
  }, [mallas]);

  const contadores = useMemo(() => ({
    todos: mallasFiltradas.length,
    mañana: mallasFiltradas.filter((m) => m.jornada === 'mañana').length,
    tarde: mallasFiltradas.filter((m) => m.jornada === 'tarde').length,
    noche: mallasFiltradas.filter((m) => m.jornada === 'noche').length,
  }), [mallasFiltradas]);

  const resetFiltros = () => {
    setBusqueda('');
    setFiltroAmbiente('todos');
    setFiltroJornada('todos');
  };

  const resetFormulario = () => {
    setMallaForm({
      ambiente: '',
      instructor: '',
      ficha: '',
      programa: '',
      competencia: '',
      trimestre: '',
      jornada: 'mañana',
      dia_semana: '1',
      hora_inicio: '',
      hora_fin: '',
      aprendices_convocados: '',
    });
  };

  const abrirFormulario = () => {
    resetFormulario();
    setFormularioAbierto(true);
  };

  const cerrarFormulario = () => {
    setFormularioAbierto(false);
    resetFormulario();
  };

  const handleCambioForm = (key, value) => {
    setMallaForm((prev) => ({ ...prev, [key]: value }));
  };

  const handleCrearMalla = async (e) => {
    e.preventDefault();
    setIsCreating(true);
    try {
      await facilitadorService.crearMallaHoraria({
        ambiente: parseInt(mallaForm.ambiente, 10) || undefined,
        instructor: mallaForm.instructor.trim() || undefined,
        ficha: mallaForm.ficha.trim() || undefined,
        programa: mallaForm.programa.trim() || undefined,
        competencia: mallaForm.competencia.trim() || undefined,
        trimestre: mallaForm.trimestre.trim() || undefined,
        jornada: mallaForm.jornada,
        dia_semana: parseInt(mallaForm.dia_semana, 10),
        hora_inicio: mallaForm.hora_inicio,
        hora_fin: mallaForm.hora_fin,
        aprendices_convocados: parseInt(mallaForm.aprendices_convocados, 10) || 0,
      });
      showAlert?.({
        title: 'Malla Creada',
        message: 'La malla horaria se registró correctamente.',
        type: 'success',
      });
      cerrarFormulario();
      cargarDatos();
    } catch (err) {
      showAlert?.({
        title: 'Error al crear malla',
        message: err?.message || 'No se pudo crear la malla horaria.',
        type: 'error',
      });
    } finally {
      setIsCreating(false);
    }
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

  const cerrarEdicion = () => {
    setMallaActiva(null);
    setEditForm(null);
  };

  const handleCambioEdit = (key, value) => {
    setEditForm((prev) => ({ ...prev, [key]: value }));
  };

  const handleActualizarMalla = async (e) => {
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
        title: 'Malla Actualizada',
        message: 'La malla horaria se actualizó correctamente.',
        type: 'success',
      });
      cerrarEdicion();
      cargarDatos();
    } catch (err) {
      showAlert?.({
        title: 'Error al actualizar',
        message: err?.message || 'No se pudo actualizar la malla horaria.',
        type: 'error',
      });
    } finally {
      setIsUpdating(false);
    }
  };

  const handleEliminarMalla = async (id) => {
    if (!window.confirm('¿Está seguro de eliminar esta malla horaria?')) return;
    try {
      await facilitadorService.eliminarMallaHoraria(id);
      showAlert?.({
        title: 'Malla Eliminada',
        message: 'La malla horaria se eliminó correctamente.',
        type: 'success',
      });
      cargarDatos();
    } catch (err) {
      showAlert?.({
        title: 'Error al eliminar',
        message: err?.message || 'No se pudo eliminar la malla horaria.',
        type: 'error',
      });
    }
  };

  if (isLoading && mallas.length === 0 && ambientes.length === 0) {
    return (
      <div className="carga-content" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '60vh', color: '#64748B' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '14px' }}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ animation: 'spin 1s linear infinite' }}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <span>Cargando malla horaria...</span>
        </div>
      </div>
    );
  }

  if (errorMessage && mallas.length === 0 && ambientes.length === 0) {
    return (
      <div className="carga-content" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '60vh', textAlign: 'center', padding: '24px' }}>
        <div style={{ fontSize: '48px', marginBottom: '16px' }}>⚠️</div>
        <h2 style={{ color: '#0F172A', marginBottom: '8px' }}>No se pudo cargar la malla horaria</h2>
        <p style={{ color: '#64748B', maxWidth: '400px', margin: '0 auto 16px' }}>{errorMessage}</p>
        <Button variant="secondary" onClick={cargarDatos}>Reintentar</Button>
      </div>
    );
  }

  return (
    <div className="carga-content">
      <PageHeader
        modulo="FACILITADOR • CIDE SOACHA"
        title="Carga de Malla Horaria"
        subtitle="Registro y administración de mallas horarias: asignación de ambientes, instructores, jornadas y franjas horarias."
      />

      {/* KPIs superiores */}
      <section className="kpis-row">
        <div className="kpi-card">
          <span className="kpi-label">Total Mallas</span>
          <span className="kpi-valor">{kpis.total}</span>
        </div>
        <div className="kpi-card kpi-ambientes">
          <span className="kpi-label">Ambientes Asignados</span>
          <span className="kpi-valor">{kpis.ambientes}</span>
        </div>
        <div className="kpi-card kpi-registros">
          <span className="kpi-label">Registros Filtrados</span>
          <span className="kpi-valor">{mallasFiltradas.length}</span>
        </div>
      </section>

      {/* Botón nueva malla + búsqueda */}
      <section className="carga-header-actions">
        <div className="filter-search-row">
          <SearchFilterBar
            value={busqueda}
            onChange={setBusqueda}
            onClear={resetFiltros}
            placeholder="Buscar por ficha, programa, instructor o competencia..."
            inputRef={searchInputRef}
          />
        </div>
        <div className="nueva-malla-btn">
          <Button variant="primary" onClick={abrirFormulario}>
            <span>+ Nueva Malla Horaria</span>
          </Button>
        </div>
      </section>

      {/* Filtros tipo pill */}
      <section className="carga-filters-section">
        <div className="filter-pills-container">
          <FilterPillsRow
            items={[
              { key: 'todos', label: 'Todos', count: contadores.todos },
              { key: 'mañana', label: 'Mañana', count: contadores.mañana, dotColor: '#39a900' },
              { key: 'tarde', label: 'Tarde', count: contadores.tarde, dotColor: '#3c627f' },
              { key: 'noche', label: 'Noche', count: contadores.noche, dotColor: '#ba1a1a' },
            ]}
            activeKey={filtroJornada}
            onChange={setFiltroJornada}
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
              })),
            ]}
            activeKey={filtroAmbiente}
            onChange={setFiltroAmbiente}
            className="filter-pills-row-ambiente"
          />
        </div>
      </section>

      {/* Tabla de mallas */}
      <section className="carga-table-card">
        <div className="table-responsive">
          <table className="carga-table">
            <thead>
              <tr>
                <th>AMBIENTE</th>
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
                  return (
                    <tr key={item.id}>
                      <td data-label="Ambiente">
                        <div className="ambiente-cell">
                          <span className="ambiente-codigo">{amb?.codigo || item.ambiente || '—'}</span>
                          <span className="ambiente-nombre">{amb?.nombre || ''}</span>
                        </div>
                      </td>

                      <td data-label="Día / Jornada">
                        <div className="dia-jornada-cell">
                          <span className="dia-label">{DIA_SEMANA_LABEL[item.dia_semana] || item.dia_semana}</span>
                          <span className="jornada-badge">{JORNADA_LABEL[item.jornada] || item.jornada}</span>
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
                          <Button variant="ghost" size="small" onClick={() => abrirEdicion(item)} title="Editar malla">
                            <span className="btn-icon">✏️</span><span>Editar</span>
                          </Button>
                          <Button variant="danger" size="small" onClick={() => handleEliminarMalla(item.id)} title="Eliminar malla">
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
                      message="No se encontraron mallas horarias con los filtros actuales."
                      onReset={resetFiltros}
                      resetLabel="Mostrar todas las mallas"
                    />
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="table-footer">
          <div className="pagination-summary">
            Mostrando <strong>{mallasFiltradas.length === 0 ? 0 : indiceInicio + 1} - {Math.min(indiceFin, mallasFiltradas.length)}</strong> de <strong>{mallasFiltradas.length}</strong> mallas
          </div>
          <PaginationControls
            paginaActual={paginaActual}
            totalPaginas={totalPaginas}
            onPageChange={setPaginaActual}
            resumen=""
          />
        </div>
      </section>

      {/* FORMULARIO: Nueva Malla Horaria */}
      {formularioAbierto && (
        <DetailDrawer
          isOpen
          onClose={cerrarFormulario}
          title="Registrar Nueva Malla Horaria"
          subtitle="Asigne ambiente, instructor y franja horaria"
          footerActions={
            <div className="drawer-footer-actions">
              <Button variant="secondary" onClick={cerrarFormulario} disabled={isCreating}>
                Cancelar
              </Button>
              <Button variant="primary" type="button" onClick={(e) => handleCrearMalla(e)} disabled={isCreating}>
                {isCreating ? 'Guardando...' : 'Registrar Malla'}
              </Button>
            </div>
          }
        >
          <form className="drawer-form" onSubmit={handleCrearMalla}>
            <div className="form-grid">
              <div className="form-group">
                <label className="form-label">Ambiente <span className="req">*</span></label>
                <select
                  className="form-select"
                  value={mallaForm.ambiente}
                  onChange={(e) => handleCambioForm('ambiente', e.target.value)}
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
                  value={mallaForm.instructor}
                  onChange={(e) => handleCambioForm('instructor', e.target.value)}
                  placeholder="Email o nombre del instructor"
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Ficha</label>
                <input
                  className="form-input"
                  type="text"
                  value={mallaForm.ficha}
                  onChange={(e) => handleCambioForm('ficha', e.target.value)}
                  placeholder="Ej: 2545220"
                />
              </div>

              <div className="form-group">
                <label className="form-label">Programa</label>
                <input
                  className="form-input"
                  type="text"
                  value={mallaForm.programa}
                  onChange={(e) => handleCambioForm('programa', e.target.value)}
                  placeholder="Ej: ADSO / Redes"
                />
              </div>

              <div className="form-group">
                <label className="form-label">Competencia</label>
                <input
                  className="form-input"
                  type="text"
                  value={mallaForm.competencia}
                  onChange={(e) => handleCambioForm('competencia', e.target.value)}
                  placeholder="Ej: Desarrollo de software"
                />
              </div>

              <div className="form-group">
                <label className="form-label">Trimestre</label>
                <input
                  className="form-input"
                  type="text"
                  value={mallaForm.trimestre}
                  onChange={(e) => handleCambioForm('trimestre', e.target.value)}
                  placeholder="Ej: 2026-2"
                />
              </div>
            </div>

            <div className="form-grid">
              <div className="form-group">
                <label className="form-label">Jornada <span className="req">*</span></label>
                <select
                  className="form-select"
                  value={mallaForm.jornada}
                  onChange={(e) => handleCambioForm('jornada', e.target.value)}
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
                  value={mallaForm.dia_semana}
                  onChange={(e) => handleCambioForm('dia_semana', e.target.value)}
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
                  value={mallaForm.hora_inicio}
                  onChange={(e) => handleCambioForm('hora_inicio', e.target.value)}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Hora Fin <span className="req">*</span></label>
                <input
                  className="form-input"
                  type="time"
                  value={mallaForm.hora_fin}
                  onChange={(e) => handleCambioForm('hora_fin', e.target.value)}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Aprendices Convocados</label>
                <input
                  className="form-input"
                  type="number"
                  min="0"
                  value={mallaForm.aprendices_convocados}
                  onChange={(e) => handleCambioForm('aprendices_convocados', e.target.value)}
                  placeholder="0"
                />
              </div>
            </div>
          </form>
        </DetailDrawer>
      )}

      {/* DRAWER: Editar Malla Horaria */}
      {mallaActiva && editForm && (
        <DetailDrawer
          isOpen
          onClose={cerrarEdicion}
          title="Editar Malla Horaria"
          subtitle={`Ambiente: ${mallaActiva.ambiente?.codigo || mallaActiva.ambiente}`}
          footerActions={
            <div className="drawer-footer-actions">
              <Button variant="secondary" onClick={cerrarEdicion} disabled={isUpdating}>
                Cancelar
              </Button>
              <Button variant="primary" type="button" onClick={(e) => handleActualizarMalla(e)} disabled={isUpdating}>
                {isUpdating ? 'Actualizando...' : 'Guardar Cambios'}
              </Button>
            </div>
          }
        >
          <form className="drawer-form" onSubmit={handleActualizarMalla}>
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
          </form>
        </DetailDrawer>
      )}
    </div>
  );
};

export default CargaMallaHoraria;
