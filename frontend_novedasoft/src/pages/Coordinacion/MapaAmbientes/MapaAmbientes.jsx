import React, { useState, useRef, useCallback, useEffect } from 'react';
import { useAlert } from '../../../context/AlertContext/AlertContext';
import Button from '../../../components/Button/Button';
import {
  usePagination,
  useFilterAndSearch,
  useKeyboardShortcuts,
} from '../../../hooks';
import {
  PageHeader,
  SearchFilterBar,
  FilterPillsRow,
  StatusBadge,
  EmptyState,
  PaginationControls,
} from '../../../components/common';
import coordinacionService from '../../../services/coordinacionService';
import { api } from '../../../services/api';
import './MapaAmbientes.css';

const ITEMS_POR_PAGINA = 6;

const ESTADO_LABEL = {
  disponible: 'Disponible',
  ocupado: 'Ocupado',
  mantenimiento: 'En Mantenimiento',
};

const ESTADO_VARIANT = {
  disponible: 'success',
  ocupado: 'warning',
  mantenimiento: 'danger',
};

const TIPO_A_ESPECIALIDAD = {
  aula: 'Aula Formativa',
  laboratorio: 'Laboratorio',
  auditorio: 'Auditorio',
};

const caracteristicasPorDefecto = (ambiente) => {
  const specs = [];
  if (ambiente.aforo_maximo) {
    specs.push({ tipo: 'pc', texto: `${ambiente.aforo_maximo} Cupos` });
  }
  if (ambiente.bloque) {
    specs.push({ tipo: 'lan', texto: `Bloque ${ambiente.bloque}` });
  }
  if (ambiente.piso) {
    specs.push({ tipo: 'ac', texto: `Piso ${ambiente.piso}` });
  }
  specs.push({ tipo: 'tool', texto: `Tipo: ${TIPO_A_ESPECIALIDAD[ambiente.tipo] || ambiente.tipo}` });
  return specs;
};

export const MapaAmbientes = () => {
  const { showAlert } = useAlert() || {};
  const [ambientes, setAmbientes] = useState([]);
  const [ambienteDetalle, setAmbienteDetalle] = useState(null);
  const [fichaAsignar, setFichaAsignar] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');
  const searchInputRef = useRef(null);

  const cargarAmbientes = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage('');
    try {
      const [ambData, userData] = await Promise.all([
        coordinacionService.getAmbientes(),
        api.get('/usuarios/'),
      ]);
      const ambientesList = Array.isArray(ambData) ? ambData : ambData.results || [];
      const usuariosList = Array.isArray(userData) ? userData : userData.results || [];
      const usuariosMap = {};
      usuariosList.forEach((u) => { usuariosMap[u.id] = u; });

      const mapeados = ambientesList.map((a) => {
        const responsable = usuariosMap[a.responsable] || {};
        const cuentadante = responsable.email || responsable.username || 'Sin asignar';
        const torre = [a.bloque, a.piso].filter(Boolean).join(' • ');
        return {
          id: a.id,
          codigo: a.codigo,
          nombre: a.nombre,
          especialidad: TIPO_A_ESPECIALIDAD[a.tipo] || a.tipo,
          torre: torre || 'Sin torre asignada',
          estado: a.estado || 'disponible',
          disponibilidadTexto:
            a.estado === 'disponible' ? 'Libre para asignación' :
              a.estado === 'mantenimiento' ? 'En mantenimiento' : 'Ocupado',
          fichaActual: null,
          capacidadResumen: a.aforo_maximo ? `${a.aforo_maximo} cupos` : '—',
          cuentadante,
          caracteristicas: caracteristicasPorDefecto(a),
        };
      });

      setAmbientes(mapeados);
    } catch (err) {
      setErrorMessage(err?.message || 'No se pudo cargar el mapa de ambientes.');
      setAmbientes([]);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    cargarAmbientes();
  }, [cargarAmbientes]);

  const {
    busqueda,
    setBusqueda,
    filtroActivo,
    setFiltroActivo,
    contadores,
    datosFiltrados,
    limpiarFiltros,
  } = useFilterAndSearch({
    data: ambientes,
    searchFields: ['codigo', 'nombre', 'especialidad', 'fichaActual'],
    filterKey: 'estado',
    filterValue: 'todos',
  });

  const {
    paginaActual,
    totalPaginas,
    itemsPaginados,
    irAPagina,
  } = usePagination({
    data: datosFiltrados,
    itemsPerPage: ITEMS_POR_PAGINA,
    resetDeps: [filtroActivo, busqueda],
  });

  useKeyboardShortcuts({
    onFocusSearch: () => searchInputRef.current?.focus(),
    onClose: () => setAmbienteDetalle(null),
  });

  const cerrarModal = () => {
    setAmbienteDetalle(null);
    setFichaAsignar('');
  };

  const handleAsignarAmbiente = async (e) => {
    e.preventDefault();
    if (!ambienteDetalle || !fichaAsignar.trim()) return;

    try {
      await coordinacionService.actualizarAmbiente(ambienteDetalle.id, {
        estado: 'ocupado',
      });

      setAmbientes((prev) =>
        prev.map((amb) =>
          amb.id === ambienteDetalle.id
            ? {
                ...amb,
                estado: 'ocupado',
                disponibilidadTexto: 'Ocupado por reasignación activa',
                fichaActual: `${fichaAsignar.trim()} (Reasignación Coord.)`,
              }
            : amb
        )
      );

      showAlert?.({
        title: 'Ambiente Asignado',
        message: `${ambienteDetalle.codigo} asignado temporalmente a la ficha ${fichaAsignar.trim()}.`,
        type: 'success',
      });

      cerrarModal();
    } catch (err) {
      showAlert?.({
        title: 'Error al asignar',
        message: err?.message || 'No se pudo asignar el ambiente. Intente nuevamente.',
        type: 'error',
      });
    }
  };

  const renderSpecIcon = (tipo) => {
    switch (tipo) {
      case 'pc':
        return (
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#94A3B8" strokeWidth="2">
            <rect x="2" y="3" width="20" height="14" rx="2" />
            <line x1="8" y1="21" x2="16" y2="21" />
            <line x1="12" y1="17" x2="12" y2="21" />
          </svg>
        );
      case 'lan':
      case 'wifi':
        return (
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#94A3B8" strokeWidth="2">
            <path d="M5 12.55a11 11 0 0 1 14.08 0" />
            <path d="M1.42 9a16 16 0 0 1 21.16 0" />
            <path d="M8.53 16.11a6 6 0 0 1 6.95 0" />
            <line x1="12" y1="20" x2="12.01" y2="20" />
          </svg>
        );
      case 'ac':
        return (
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#94A3B8" strokeWidth="2">
            <path d="M12 2v20M2 12h20M4.93 4.93l14.14 14.14M19.07 4.93L4.93 19.07" />
          </svg>
        );
      default:
        return (
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#94A3B8" strokeWidth="2">
            <polyline points="20 6 9 17 4 12" />
          </svg>
        );
    }
  };

  const renderBadgeEstado = (estado) => {
    const variantMap = {
      disponible: 'success',
      ocupado: 'warning',
      mantenimiento: 'danger',
    };
    const labelMap = {
      disponible: 'Disponible',
      ocupado: 'Ocupado',
      mantenimiento: 'En Mantenimiento',
    };
    return (
      <StatusBadge
        estado={labelMap[estado] || estado}
        variant={variantMap[estado] || 'default'}
        showDot
      />
    );
  };

  const tituloBloque =
    itemsPaginados.length > 0 &&
    itemsPaginados.every((a) => a.torre === itemsPaginados[0].torre)
      ? itemsPaginados[0].torre
      : 'Todos los Bloques y Torres';

  const indiceInicio = datosFiltrados.length === 0 ? 0 : (paginaActual - 1) * ITEMS_POR_PAGINA + 1;
  const indiceFin = Math.min(paginaActual * ITEMS_POR_PAGINA, datosFiltrados.length);
  const resumenTexto = datosFiltrados.length === 0
    ? '0 de 0 ambientes auditados'
    : `Mostrando ${indiceInicio} - ${indiceFin} de ${datosFiltrados.length} ambientes auditados`;

  const filterItems = [
    { key: 'todos', label: 'Todos', count: contadores.todos },
    { key: 'disponible', label: 'Disponibles', count: contadores.disponible, dotColor: '#39a900' },
    { key: 'ocupado', label: 'Ocupados', count: contadores.ocupado, dotColor: '#3c627f' },
    { key: 'mantenimiento', label: 'En Mantenimiento', count: contadores.mantenimiento, dotColor: '#ba1a1a' },
  ];

  if (isLoading && ambientes.length === 0) {
    return (
      <div className="coord-content" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '60vh', color: '#64748B' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '14px' }}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ animation: 'spin 1s linear infinite' }}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <span>Cargando mapa de ambientes...</span>
        </div>
      </div>
    );
  }

  if (errorMessage && ambientes.length === 0) {
    return (
      <div className="coord-content" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '60vh', textAlign: 'center', padding: '24px' }}>
        <div style={{ fontSize: '48px', marginBottom: '16px' }}>⚠️</div>
        <h2 style={{ color: '#0F172A', marginBottom: '8px' }}>No se pudo cargar el mapa de ambientes</h2>
        <p style={{ color: '#64748B', maxWidth: '400px', margin: '0 auto 16px' }}>{errorMessage}</p>
      </div>
    );
  }

  return (
    <div className="coord-content">
      <PageHeader
        modulo="COORDINACIÓN ACADÉMICA • CIDE SOACHA"
        title="Mapa de Ambientes"
        subtitle="Consulta la disponibilidad y encuentra un ambiente para continuar la formación."
      />

      {/* Tarjeta de Búsqueda y Filtros */}
      <section className="mapa-filter-card">
        <SearchFilterBar
          value={busqueda}
          onChange={setBusqueda}
          onClear={limpiarFiltros}
          placeholder="Buscar por aula (#Amb-...), tipo o especialidad..."
          inputRef={searchInputRef}
        />

        <FilterPillsRow
          items={filterItems}
          activeKey={filtroActivo}
          onChange={setFiltroActivo}
        />
      </section>

      {/* Encabezado de Bloque */}
      <div className="mapa-tower-bar">
        <div className="tower-left">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#3C627F" strokeWidth="2.2">
            <rect x="4" y="2" width="16" height="20" rx="2" />
            <line x1="9" y1="22" x2="9" y2="2" />
            <line x1="15" y1="22" x2="15" y2="2" />
          </svg>
          <h2>{tituloBloque}</h2>
        </div>

        <span className="tower-badge-right">
          Total {itemsPaginados.length} Ambientes mostrados
        </span>
      </div>

      {/* Grid de Tarjetas */}
      {itemsPaginados.length > 0 ? (
        <div className="mapa-cards-grid">
          {itemsPaginados.map((amb) => (
            <article key={amb.id} className="mapa-env-card">
              <div className="env-card-body">
                <div className="env-card-top">
                  <div className="env-identity">
                    <div className={`env-icon-box ${amb.estado}`}>
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <rect x="2" y="3" width="20" height="14" rx="2" />
                        <line x1="8" y1="21" x2="16" y2="21" />
                        <line x1="12" y1="17" x2="12" y2="21" />
                      </svg>
                    </div>
                    <div>
                      <h3 className="env-title">
                        {amb.codigo} - {amb.nombre}
                      </h3>
                      <p className="env-spec">Especialidad: {amb.especialidad}</p>
                    </div>
                  </div>
                  {renderBadgeEstado(amb.estado)}
                </div>

                <hr className="env-divider" />

                {amb.estado === 'ocupado' || amb.estado === 'mantenimiento' ? (
                  <div className="env-specs-occupied">
                    <div className="occupied-row">
                      <span className="occ-label">Ficha actual:</span>
                      <span className="occ-val-bold">{amb.fichaActual || '—'}</span>
                    </div>
                    <div className="occupied-row">
                      <span className="occ-label">Capacidad:</span>
                      <span className="occ-val">{amb.capacidadResumen}</span>
                    </div>
                  </div>
                ) : (
                  <div className="env-specs-list">
                    {amb.caracteristicas.map((spec, idx) => (
                      <div key={idx} className="spec-line">
                        {renderSpecIcon(spec.tipo)}
                        <span>{spec.texto}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="env-card-footer">
                <div className={`env-time-status ${amb.estado}`}>
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                    <circle cx="12" cy="12" r="10" />
                    <polyline points="12 6 12 12 16 14" />
                  </svg>
                  <span>{amb.disponibilidadTexto}</span>
                </div>

                <Button
                  variant={amb.estado === 'disponible' ? 'primary' : 'secondary'}
                  onClick={() => setAmbienteDetalle(amb)}
                >
                  <span>Ver detalle</span>
                  <span>›</span>
                </Button>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="mapa-empty-box">
          <EmptyState
            message={`No se encontraron ambientes que coincidan con "${busqueda}".`}
            onReset={limpiarFiltros}
            resetLabel="Restablecer filtros"
          />
        </div>
      )}

      {/* Paginación Inferior */}
      <footer className="mapa-pagination-bar">
        <PaginationControls
          paginaActual={paginaActual}
          totalPaginas={totalPaginas}
          onPageChange={irAPagina}
          resumen={resumenTexto}
        />
      </footer>

      {/* MODAL DETALLE Y ASIGNACIÓN DE AMBIENTE */}
      {ambienteDetalle && (
        <div className="mapa-modal-backdrop" onClick={cerrarModal}>
          <div className="mapa-modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="mapa-modal-header">
              <div>
                <span className="modal-tower-tag">{ambienteDetalle.torre}</span>
                <h3>
                  {ambienteDetalle.codigo} - {ambienteDetalle.nombre}
                </h3>
              </div>
              <button type="button" className="modal-close-x" onClick={cerrarModal}>
                ✕
              </button>
            </div>

            <div className="mapa-modal-body">
              <div className="modal-meta-grid">
                <div>
                  <label>ESTADO ACTUAL</label>
                  <div>{renderBadgeEstado(ambienteDetalle.estado)}</div>
                </div>
                <div>
                  <label>ESPECIALIDAD</label>
                  <p>{ambienteDetalle.especialidad}</p>
                </div>
                <div>
                  <label>CUENTADANTE RESPONSABLE</label>
                  <p>{ambienteDetalle.cuentadante}</p>
                </div>
                <div>
                  <label>DISPONIBILIDAD</label>
                  <p>{ambienteDetalle.disponibilidadTexto}</p>
                </div>
              </div>

              {ambienteDetalle.fichaActual && (
                <div className="modal-occupied-banner">
                  <strong>Ocupación actual:</strong> {ambienteDetalle.fichaActual}
                </div>
              )}

              <div className="modal-specs-section">
                <label>INFRAESTRUCTURA Y DOTACIÓN</label>
                <ul>
                  {ambienteDetalle.caracteristicas.map((c, idx) => (
                    <li key={idx}>{c.texto}</li>
                  ))}
                </ul>
              </div>

              {ambienteDetalle.estado === 'disponible' && (
                <form className="modal-assign-form" onSubmit={handleAsignarAmbiente}>
                  <label htmlFor="fichaInput">
                    Asignación rápida por contingencia (N° de Ficha)
                  </label>
                  <div className="assign-input-row">
                    <input
                      id="fichaInput"
                      type="text"
                      placeholder="Ej: 2694115 - ADSO"
                      value={fichaAsignar}
                      onChange={(e) => setFichaAsignar(e.target.value)}
                      required
                    />
                    <Button variant="primary" type="submit">
                      Asignar Aula
                    </Button>
                  </div>
                </form>
              )}
            </div>

            <div className="mapa-modal-footer">
              <Button variant="secondary" onClick={cerrarModal}>
                Cerrar
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default MapaAmbientes;
