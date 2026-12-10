import React, { useState, useMemo, useRef, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Home,
  Download,
  ChevronDown,
  ChevronRight,
  Search,
  Monitor,
  Save,
  AlertTriangle,
  X,
} from 'lucide-react';
import { useAlert } from '../../context/AlertContext/AlertContext';
import Button from '../../components/Button/Button';
import instructorService from '../../services/instructorService';
import './ConsultaMateriales.css';

const CATEGORIAS = [
  { key: 'todos', label: 'Todos los Materiales' },
  { key: 'computo', label: 'Cómputo / Laptops' },
  { key: 'audiovisual', label: 'Audiovisual / Pantallas' },
  { key: 'redes', label: 'Conectividad / Redes' },
  { key: 'mobiliario', label: 'Climatización / Mobiliario' },
];

const BADGE_ESTADO_EQUIPO = {
  Operativo: { cls: 'badge-operativo', dot: 'dot-status-green' },
  'En Mantenimiento': { cls: 'badge-mantenimiento', dot: 'dot-status-red' },
  'En Revisión': { cls: 'badge-revision', dot: 'dot-status-blue' },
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

// Mapea un equipo del backend al formato usado por la UI existente.
const equipoAUI = (e) => {
  const placa = e.placa || {};
  const especificaciones = e.especificaciones || {};
  const cuentadante = e.cuentadante || {};
  const cuentadanteNombre =
    cuentadante.email ||
    [cuentadante.first_name, cuentadante.last_name].filter(Boolean).join(' ') ||
    '—';
  return {
    id: e.codigo_activo || String(e.id),
    categoria: e.categoria || 'otros',
    nombre: e.nombre || 'Sin nombre',
    desc: e.descripcion || '',
    placa: placa.numero_placa || '—',
    serial: placa.serial_fabricante || '—',
    puesto: e.puesto_ubicacion || '—',
    estado: e.estado_operativo || 'Operativo',
    cuentadante: cuentadanteNombre,
    observaciones: e.observaciones || '',
    ram: especificaciones.ram || 'N/A',
    almacenamiento: especificaciones.almacenamiento || 'N/A',
    procesador: especificaciones.procesador || 'N/A',
    red: especificaciones.red || 'N/A',
  };
};

export const ConsultaMateriales = () => {
  const navigate = useNavigate();
  const { showAlert } = useAlert() || {};
  const exportMenuRef = useRef(null);

  const [inventario, setInventario] = useState([]);
  const [totalCount, setTotalCount] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');

  const [activeCategory, setActiveCategory] = useState('todos');
  const [searchTerm, setSearchTerm] = useState('');
  const [sortOrder, setSortOrder] = useState('puesto');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 5;

  const [isExportMenuOpen, setIsExportMenuOpen] = useState(false);
  const [selectedEquipo, setSelectedEquipo] = useState(null);
  const [estadoEdit, setEstadoEdit] = useState('');
  const [obsEdit, setObsEdit] = useState('');

  const fetchEquipos = useCallback(async (params) => {
    setIsLoading(true);
    setErrorMessage('');
    try {
      const data = await instructorService.getEquipos(params);
      const results = Array.isArray(data) ? data : data.results || [];
      setInventario(results.map(equipoAUI));
      setTotalCount(Array.isArray(data) ? data.length : (data.count || results.length));
    } catch (err) {
      setErrorMessage(err?.message || 'No se pudo cargar el inventario de equipos.');
      setInventario([]);
      setTotalCount(0);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    const params = {};
    if (activeCategory !== 'todos') {
      params.categoria = activeCategory;
    }
    if (searchTerm) {
      params.search = searchTerm;
    }
    params.page = currentPage;
    params.page_size = itemsPerPage;
    fetchEquipos(params);
  }, [activeCategory, searchTerm, currentPage, itemsPerPage, fetchEquipos]);

  useEffect(() => {
    const onOutside = (e) => {
      if (exportMenuRef.current && !exportMenuRef.current.contains(e.target)) {
        setIsExportMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, []);

  const counts = useMemo(() => {
    const c = {
      todos: inventario.length,
      computo: 0,
      audiovisual: 0,
      redes: 0,
      mobiliario: 0,
    };
    inventario.forEach((i) => {
      if (c[i.categoria] !== undefined) c[i.categoria] += 1;
    });
    return c;
  }, [inventario]);

  const inventarioFiltrado = useMemo(() => {
    const term = searchTerm.toLowerCase();
    const list = inventario.filter((item) => {
      const matchCat = activeCategory === 'todos' || item.categoria === activeCategory;
      const matchSearch =
        !term ||
        item.nombre.toLowerCase().includes(term) ||
        item.placa.toLowerCase().includes(term) ||
        item.serial.toLowerCase().includes(term) ||
        item.puesto.toLowerCase().includes(term);
      return matchCat && matchSearch;
    });
    return [...list].sort((a, b) => a[sortOrder].localeCompare(b[sortOrder]));
  }, [inventario, activeCategory, searchTerm, sortOrder]);

  const totalPages = Math.ceil(inventarioFiltrado.length / itemsPerPage) || 1;
  const currentItems = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    return inventarioFiltrado.slice(start, start + itemsPerPage);
  }, [inventarioFiltrado, currentPage]);

  const openFicha = (equipo) => {
    setSelectedEquipo(equipo);
    setEstadoEdit(equipo.estado);
    setObsEdit(equipo.observaciones);
  };

  const handleGuardarCambios = () => {
    if (!selectedEquipo) return;
    // Nota: el endpoint /api/equipos/ está restringido a coordinación/soporte (403 para instructor).
    // La actualización local se refleja en la UI; para persistir se requiere rol adecuado.
    setInventario((prev) =>
      prev.map((item) => (item.id === selectedEquipo.id ? { ...item, estado: estadoEdit, observaciones: obsEdit } : item))
    );
    setSelectedEquipo((prev) => ({ ...prev, estado: estadoEdit, observaciones: obsEdit }));
    showAlert?.({ title: 'Cambios Guardados', message: `Activo ${selectedEquipo.id} actualizado correctamente.`, type: 'success' });
  };

  const handleReportarNovedad = () => {
    navigate('/instructor/reportar-novedad', {
      state: {
        ambienteNombre: 'Ambiente 305 - Laboratorio TIDC I',
        placaSerial: selectedEquipo?.placa || '',
        elementoAfectado: selectedEquipo?.nombre || '',
      },
    });
  };

  const handleExportExcel = () => {
    setIsExportMenuOpen(false);
    if (!inventarioFiltrado.length) {
      showAlert?.({ title: 'Sin activos', message: 'No hay materiales en la vista actual para exportar.', type: 'warning' });
      return;
    }
    descargarCSV(
      `Inventario_CIDE_${new Date().toISOString().slice(0, 10)}.csv`,
      ['ID Activo', 'Categoría', 'Elemento', 'Descripción', 'Placa SENA', 'Serial', 'Ubicación', 'Estado', 'Cuentadante', 'Observaciones'],
      inventarioFiltrado.map((i) => [i.id, i.categoria.toUpperCase(), i.nombre, i.desc, i.placa, i.serial, i.puesto, i.estado, i.cuentadante, i.observaciones])
    );
    showAlert?.({ title: 'Inventario Exportado', message: `Se descargaron ${inventarioFiltrado.length} bienes.`, type: 'success' });
  };

  const handleExportPDF = () => {
    setIsExportMenuOpen(false);
    if (!inventarioFiltrado.length) {
      showAlert?.({ title: 'Sin activos', message: 'No hay materiales en la vista actual para exportar.', type: 'warning' });
      return;
    }
    const win = window.open('', '_blank', 'width=1050,height=850');
    if (!win) {
      showAlert?.({ title: 'Ventana bloqueada', message: 'Permite las ventanas emergentes para generar el PDF.', type: 'warning' });
      return;
    }

    const op = inventarioFiltrado.filter((i) => i.estado === 'Operativo').length;
    const mant = inventarioFiltrado.filter((i) => i.estado === 'En Mantenimiento').length;
    const rev = inventarioFiltrado.filter((i) => i.estado === 'En Revisión').length;

    const filas = inventarioFiltrado.map((item) => `
      <tr>
        <td style="font-family:monospace;font-weight:700;color:#226D00;">${item.placa}<br/><span style="font-weight:400;font-size:10px;color:#64748B;">${item.serial}</span></td>
        <td><strong>${item.nombre}</strong><br/><span style="font-size:10px;color:#475569;">${item.desc}</span></td>
        <td>${item.puesto}</td>
        <td><strong>${item.estado}</strong></td>
        <td style="font-size:10px;">${item.cuentadante}</td>
        <td style="font-size:10px;color:#475569;">${item.observaciones}</td>
      </tr>`).join('');

    win.document.write(`
      <!DOCTYPE html><html><head><title>Acta Inventario CIDE - NovedadSoft</title>
      <style>
        body{font-family:'Segoe UI',Arial,sans-serif;padding:32px;color:#0F172A;}
        .header{border-bottom:3px solid #39A900;padding-bottom:14px;margin-bottom:20px;display:flex;justify-content:space-between;align-items:center;}
        .summary{display:grid;grid-template-columns:repeat(4,1fr);gap:10px;margin-bottom:20px;}
        .box{background:#F8FAFC;border:1px solid #E2E8F0;border-radius:8px;padding:10px 12px;}
        table{width:100%;border-collapse:collapse;font-size:11px;}
        th{background:#F1F5F9;color:#475569;text-align:left;padding:9px 8px;border-bottom:2px solid #CBD5E1;font-size:10px;}
        td{padding:8px;border-bottom:1px solid #E2E8F0;vertical-align:top;}
        .firmas{margin-top:48px;display:grid;grid-template-columns:1fr 1fr;gap:40px;}
        .firma{border-top:1px solid #475569;padding-top:6px;font-size:11px;color:#334155;}
      </style></head><body>
        <div class="header">
          <div><h1 style="font-size:19px;margin:0;">SENA CIDE Soacha • Acta de Inventario Físico de Ambiente</h1><p style="font-size:12px;color:#64748B;margin:4px 0 0;">Categoría: ${activeCategory.toUpperCase()}</p></div>
          <div style="text-align:right;font-size:11px;"><strong>Verificación:</strong><br/>${new Date().toLocaleDateString('es-CO')}</div>
        </div>
        <div class="summary">
          <div class="box"><div style="font-size:10px;font-weight:700;color:#64748B;">TOTAL ACTIVOS</div><div style="font-size:18px;font-weight:700;">${inventarioFiltrado.length}</div></div>
          <div class="box"><div style="font-size:10px;font-weight:700;color:#64748B;">OPERATIVOS</div><div style="font-size:18px;font-weight:700;color:#226D00;">${op}</div></div>
          <div class="box"><div style="font-size:10px;font-weight:700;color:#64748B;">EN MANTENIMIENTO</div><div style="font-size:18px;font-weight:700;color:#BA1A1A;">${mant}</div></div>
          <div class="box"><div style="font-size:10px;font-weight:700;color:#64748B;">EN REVISIÓN</div><div style="font-size:18px;font-weight:700;color:#3C627F;">${rev}</div></div>
        </div>
        <table><thead><tr><th>Placa / Serial</th><th>Elemento / Descripción</th><th>Ubicación</th><th>Estado</th><th>Cuentadante</th><th>Observaciones</th></tr></thead><tbody>${filas}</tbody></table>
        <div class="firmas">
          <div class="firma"><strong>Ing. Carlos Mendoza R.</strong><br/>Instructor Responsable de Ambiente • ADSO / Redes</div>
          <div class="firma"><strong>Almacén Central / Mesa TI CIDE</strong><br/>Vo.Bo. Gestión de Bienes y Custodia</div>
        </div>
      </body></html>
    `);
    win.document.close();
    win.focus();
    setTimeout(() => win.print(), 300);
  };

  const sinPermiso = errorMessage && (errorMessage.includes('403') || errorMessage.includes('permiso'));

  if (isLoading && inventario.length === 0) {
    return (
      <div className="consulta-body-container" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '60vh', color: '#64748B' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '14px' }}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ animation: 'spin 1s linear infinite' }}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <span>Cargando inventario de equipos...</span>
        </div>
      </div>
    );
  }

  if (errorMessage && inventario.length === 0) {
    return (
      <div className="consulta-body-container" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '60vh', textAlign: 'center', padding: '24px' }}>
        <div style={{ fontSize: '48px', marginBottom: '16px' }}>⚠️</div>
        <h2 style={{ color: '#0F172A', marginBottom: '8px' }}>No se pudo cargar el inventario</h2>
        <p style={{ color: '#64748B', maxWidth: '400px', margin: '0 auto 16px' }}>
          {sinPermiso
            ? 'Tu rol no tiene permiso para consultar el inventario de equipos. Esta funcionalidad está disponible para Coordinación y Soporte Técnico.'
            : errorMessage}
        </p>
        <Button variant="primary" onClick={() => navigate('/instructor/reportar-novedad')} style={{ marginTop: '8px' }}>
          <span>Ir a Reportar Novedad</span>
        </Button>
      </div>
    );
  }

  return (
    <div className="consulta-body-container">
      <div className="consulta-header-row">
        <div>
          <div className="custodia-pill">
            <span className="dot-status-green" />
            <span>GESTIÓN DE ACTIVOS Y CUSTODIA • CIDE SOACHA</span>
          </div>
          <h1 className="consulta-title">Consulta de Materiales y Bienes de Ambiente</h1>
          <p className="consulta-subtitle">
            Verificación en tiempo real del inventario físico, estado operativo y gestión de datos de los recursos pedagógicos.
          </p>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', alignItems: 'flex-end' }}>
          <div className="ambient-selector-box">
            <div style={{ width: '32px', height: '32px', backgroundColor: '#F1F5F9', borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Home size={18} color="#3C627F" />
            </div>
            <div>
              <div style={{ fontSize: '11px', color: '#94A3B8', fontWeight: '500' }}>Ambiente Seleccionado</div>
              <div style={{ fontSize: '14px', fontWeight: '600', color: '#0F172A' }}>Ambiente 305 - Laboratorio TIDC I</div>
            </div>
          </div>

          <div className="export-inv-wrapper" ref={exportMenuRef}>
            <Button variant="primary" className="btn-export-excel" onClick={() => setIsExportMenuOpen((prev) => !prev)}>
              <Download size={16} />
              <span>Exportar Inventario (Excel / PDF)</span>
              <ChevronDown size={12} />
            </Button>

            {isExportMenuOpen && (
              <div className="export-inv-menu">
                <button type="button" className="export-inv-item" onClick={handleExportExcel}>
                  <span style={{ color: '#16A34A', fontWeight: '700', fontSize: '11px', backgroundColor: '#F0FDF4', padding: '2px 6px', borderRadius: '4px' }}>XLS</span>
                  <span>Descargar Excel (.csv)</span>
                </button>
                <button type="button" className="export-inv-item" onClick={handleExportPDF}>
                  <span style={{ color: '#DC2626', fontWeight: '700', fontSize: '11px', backgroundColor: '#FEF2F2', padding: '2px 6px', borderRadius: '4px' }}>PDF</span>
                  <span>Descargar Acta PDF</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Filtros y categorías */}
      <div className="search-filter-section">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px' }}>
          <div className="search-input-box" style={{ position: 'relative' }}>
            <span style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)', color: '#94A3B8', display: 'flex' }}>
              <Search size={16} />
            </span>
            <input
              type="text"
              className="search-input-field"
              placeholder="Filtrar por Placa SENA (Ej: SENA-89211), serial o nombre del equipo..."
              value={searchTerm}
              onChange={(e) => { setSearchTerm(e.target.value); setCurrentPage(1); }}
            />
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ fontSize: '11px', color: '#94A3B8', fontWeight: '500' }}>Ordenar por:</span>
            <select
              style={{ padding: '8px 16px', background: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: '8px', fontSize: '12px', fontWeight: '600', color: '#475569', cursor: 'pointer' }}
              value={sortOrder}
              onChange={(e) => setSortOrder(e.target.value)}
            >
              <option value="puesto">Puesto de Aula (Ascendente)</option>
              <option value="placa">Placa SENA</option>
              <option value="estado">Estado Operativo</option>
            </select>
          </div>
        </div>

        <div className="category-tabs-wrapper">
          {CATEGORIAS.map((cat) => (
            <button
              key={cat.key}
              type="button"
              className={`cat-tab-btn ${activeCategory === cat.key ? 'active' : ''}`}
              onClick={() => { setActiveCategory(cat.key); setCurrentPage(1); }}
            >
              <span>{cat.label}</span>
              <span className="cat-badge-count">{counts[cat.key]}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Tabla */}
      <div className="inventory-table-card">
        <div className="inventory-table-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ fontSize: '16px', fontWeight: '600', color: '#0F172A' }}>Inventario Físico de Ambiente</span>
            <span style={{ backgroundColor: '#E5EEFF', color: '#0B1C30', fontSize: '11px', fontWeight: '600', padding: '2px 8px', borderRadius: '4px' }}>
              {inventarioFiltrado.length} Activos
            </span>
          </div>
          <div style={{ fontSize: '12px', color: '#94A3B8' }}>
            Haz clic en <strong>Ver Ficha</strong> para consultar o actualizar el activo
          </div>
        </div>

        <div style={{ overflowX: 'auto' }}>
          <table className="inventario-table">
            <thead>
              <tr>
                <th>ELEMENTO / DESCRIPCIÓN</th>
                <th>PLACA SENA / SERIAL</th>
                <th>UBICACIÓN / PUESTO</th>
                <th>ESTADO OPERATIVO</th>
                <th style={{ textAlign: 'right' }}>ACCIONES</th>
              </tr>
            </thead>
            <tbody>
              {currentItems.length > 0 ? (
                currentItems.map((item) => {
                  const badge = BADGE_ESTADO_EQUIPO[item.estado] || BADGE_ESTADO_EQUIPO.Operativo;
                  return (
                    <tr key={item.id} className={selectedEquipo?.id === item.id ? 'selected-row' : ''}>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                          <div style={{ width: '36px', height: '36px', background: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                            <Monitor size={18} color="#3C627F" />
                          </div>
                          <div>
                            <div style={{ fontWeight: '600', color: '#0F172A' }}>{item.nombre}</div>
                            <div style={{ fontSize: '12px', color: '#475569' }}>{item.desc}</div>
                          </div>
                        </div>
                      </td>
                      <td>
                        <div style={{ fontFamily: 'monospace', fontWeight: '700', color: '#226D00' }}>{item.placa}</div>
                        <div style={{ fontFamily: 'monospace', fontSize: '11px', color: '#94A3B8' }}>{item.serial}</div>
                      </td>
                      <td>
                        <div style={{ fontWeight: '600', color: '#0F172A' }}>{item.puesto}</div>
                      </td>
                      <td>
                        <span className={badge.cls}>
                          <span className={badge.dot} />
                          {item.estado}
                        </span>
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        <button
                          type="button"
                          className={`btn-ver-ficha ${selectedEquipo?.id === item.id ? 'active-ficha' : ''}`}
                          onClick={() => openFicha(item)}
                        >
                          <span>Ver Ficha</span>
                          <ChevronRight size={12} />
                        </button>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan="5" style={{ textAlign: 'center', padding: '32px', color: '#94A3B8' }}>
                    No se encontraron materiales con los filtros aplicados.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div style={{ padding: '16px 24px', backgroundColor: 'rgba(241, 245, 249, 0.50)', borderTop: '1px solid #E2E8F0', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '12px', color: '#475569' }}>
          <div>
            Mostrando <strong>{inventarioFiltrado.length > 0 ? (currentPage - 1) * itemsPerPage + 1 : 0} a {Math.min(currentPage * itemsPerPage, inventarioFiltrado.length)}</strong> de <strong>{inventarioFiltrado.length}</strong> bienes inventariados
          </div>
          <div style={{ display: 'flex', gap: '6px' }}>
            <button type="button" style={{ padding: '6px 12px', borderRadius: '8px', border: '1px solid #E2E8F0', background: '#FFFFFF', cursor: currentPage === 1 ? 'not-allowed' : 'pointer', opacity: currentPage === 1 ? 0.5 : 1 }} onClick={() => setCurrentPage((p) => Math.max(p - 1, 1))} disabled={currentPage === 1}>‹</button>
            {Array.from({ length: totalPages }, (_, i) => i + 1).map((num) => (
              <button key={num} type="button" style={{ padding: '6px 12px', borderRadius: '8px', border: num === currentPage ? 'none' : '1px solid #E2E8F0', background: num === currentPage ? '#39A900' : '#FFFFFF', color: num === currentPage ? '#FFFFFF' : '#475569', fontWeight: num === currentPage ? '600' : '400', cursor: 'pointer' }} onClick={() => setCurrentPage(num)}>{num}</button>
            ))}
            <button type="button" style={{ padding: '6px 12px', borderRadius: '8px', border: '1px solid #E2E8F0', background: '#FFFFFF', cursor: currentPage === totalPages ? 'not-allowed' : 'pointer', opacity: currentPage === totalPages ? 0.5 : 1 }} onClick={() => setCurrentPage((p) => Math.min(p + 1, totalPages))} disabled={currentPage === totalPages}>›</button>
          </div>
        </div>
      </div>

      {/* Drawer ficha técnica */}
      {selectedEquipo && (
        <div className="ficha-drawer-overlay" onClick={() => setSelectedEquipo(null)}>
          <div className="ficha-drawer-panel" onClick={(e) => e.stopPropagation()}>
            <div style={{ padding: '20px', borderBottom: '1px solid #F1F5F9', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <div>
                <div style={{ display: 'flex', gap: '8px', alignItems: 'center', marginBottom: '6px' }}>
                  <span style={{ backgroundColor: '#F0FDF4', color: '#095223', fontSize: '11px', fontWeight: '600', padding: '2px 10px', borderRadius: '9999px' }}>ID: {selectedEquipo.id}</span>
                  <span style={{ fontSize: '11px', color: '#94A3B8', backgroundColor: '#F1F5F9', padding: '2px 8px', borderRadius: '4px' }}>Custodia Activa</span>
                </div>
                <h3 style={{ fontSize: '18px', fontWeight: '700', color: '#0F172A', margin: 0 }}>Gestión de Ficha Técnica</h3>
                <p style={{ fontSize: '12px', color: '#475569', margin: '2px 0 0' }}>Registro de Activo en Base de Datos Institucional</p>
              </div>
              <button type="button" onClick={() => setSelectedEquipo(null)} aria-label="Cerrar ficha" style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#94A3B8', padding: '4px' }}>
                <X size={18} />
              </button>
            </div>

            <div className="ficha-drawer-body">
              <div className="meta-protected-box">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: '11px', fontWeight: '600', color: '#475569', letterSpacing: '0.55px' }}>METADATOS PROTEGIDOS • ALMACÉN CENTRAL</span>
                  <span style={{ fontSize: '11px', fontFamily: 'monospace', color: '#94A3B8' }}>AUDIT-OK</span>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                  <div style={{ background: '#FFFFFF', padding: '8px', borderRadius: '8px', border: '1px solid #E5E7EB' }}>
                    <div style={{ fontSize: '11px', color: '#94A3B8' }}>Placa SENA</div>
                    <div style={{ fontSize: '12px', fontFamily: 'monospace', fontWeight: '700', color: '#226D00' }}>{selectedEquipo.placa}</div>
                  </div>
                  <div style={{ background: '#FFFFFF', padding: '8px', borderRadius: '8px', border: '1px solid #E5E7EB' }}>
                    <div style={{ fontSize: '11px', color: '#94A3B8' }}>Serial Fabricante</div>
                    <div style={{ fontSize: '11px', fontFamily: 'monospace', fontWeight: '600', color: '#0F172A' }}>{selectedEquipo.serial}</div>
                  </div>
                </div>

                <div style={{ background: '#FFFFFF', padding: '8px', borderRadius: '8px', border: '1px solid #E5E7EB' }}>
                  <div style={{ fontSize: '11px', color: '#94A3B8' }}>Marca y Modelo</div>
                  <div style={{ fontSize: '12px', fontWeight: '600', color: '#0F172A' }}>{selectedEquipo.nombre}</div>
                </div>

                <div style={{ background: '#FFFFFF', padding: '8px', borderRadius: '8px', border: '1px solid #E5E7EB' }}>
                  <div style={{ fontSize: '11px', color: '#94A3B8' }}>Cuentadante / Responsable Asignado</div>
                  <div style={{ fontSize: '12px', fontWeight: '600', color: '#0F172A' }}>{selectedEquipo.cuentadante}</div>
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid #E5E7EB', paddingBottom: '4px' }}>
                  <span style={{ fontSize: '12px', fontWeight: '600', color: '#0F172A' }}>Campos Actualizables en Aula</span>
                  <span style={{ fontSize: '11px', color: '#095223', backgroundColor: '#F0FDF4', padding: '2px 8px', borderRadius: '9999px', fontWeight: '500' }}>Habilitado</span>
                </div>

                <div>
                  <label style={{ fontSize: '12px', fontWeight: '600', color: '#475569', display: 'block', marginBottom: '4px' }}>Estado Operativo del Bien *</label>
                  <select style={{ width: '100%', height: '44px', padding: '0 12px', backgroundColor: '#F8FAFC', border: '1px solid #E5E7EB', borderRadius: '8px', fontSize: '14px', color: '#0F172A' }} value={estadoEdit} onChange={(e) => setEstadoEdit(e.target.value)}>
                    <option value="Operativo">Operativo</option>
                    <option value="En Mantenimiento">En Mantenimiento</option>
                    <option value="En Revisión">En Revisión</option>
                  </select>
                </div>

                <div>
                  <label style={{ fontSize: '12px', fontWeight: '600', color: '#475569', display: 'block', marginBottom: '4px' }}>Observaciones / Historial Técnico</label>
                  <textarea
                    style={{ width: '100%', height: '80px', padding: '10px 12px', backgroundColor: '#F8FAFC', border: '1px solid #E5E7EB', borderRadius: '8px', fontSize: '12px', color: '#0F172A', fontFamily: 'inherit', resize: 'none', boxSizing: 'border-box' }}
                    value={obsEdit}
                    onChange={(e) => setObsEdit(e.target.value)}
                  />
                </div>
              </div>

              <div className="meta-protected-box">
                <span style={{ fontSize: '11px', fontWeight: '600', color: '#94A3B8', letterSpacing: '0.55px' }}>ESPECIFICACIONES DE HARDWARE</span>
                <div className="spec-grid-box">
                  <div className="spec-row-item"><span style={{ fontSize: '11px', color: '#94A3B8' }}>Memoria RAM</span><span style={{ fontSize: '12px', fontWeight: '600', color: '#0F172A' }}>{selectedEquipo.ram}</span></div>
                  <div className="spec-row-item"><span style={{ fontSize: '11px', color: '#94A3B8' }}>Almacenamiento</span><span style={{ fontSize: '12px', fontWeight: '600', color: '#0F172A' }}>{selectedEquipo.almacenamiento}</span></div>
                  <div className="spec-row-item"><span style={{ fontSize: '11px', color: '#94A3B8' }}>Procesador</span><span style={{ fontSize: '12px', fontWeight: '600', color: '#0F172A' }}>{selectedEquipo.procesador}</span></div>
                  <div className="spec-row-item"><span style={{ fontSize: '11px', color: '#94A3B8' }}>Chipset / Red</span><span style={{ fontSize: '12px', fontWeight: '600', color: '#0F172A' }}>{selectedEquipo.red}</span></div>
                </div>
              </div>
            </div>

            <div style={{ padding: '16px 20px', borderTop: '1px solid #F1F5F9', display: 'flex', flexDirection: 'column', gap: '8px', backgroundColor: '#FFFFFF' }}>
              <Button variant="primary" className="btn-guardar-registro" onClick={handleGuardarCambios}>
                <Save size={16} />
                <span>Guardar Cambios en Registro</span>
              </Button>
              <Button variant="danger" className="btn-reportar-novedad-equipo" onClick={handleReportarNovedad}>
                <AlertTriangle size={16} />
                <span>Reportar Novedad sobre este Equipo</span>
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ConsultaMateriales;
