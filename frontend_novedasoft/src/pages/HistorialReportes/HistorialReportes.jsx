import React, { useState, useMemo, useRef, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Download,
  ChevronDown,
  ChevronRight,
  Plus,
  FileText,
  Clock,
  CheckCircle,
  Search,
  Check,
  Circle,
  Edit3,
  X,
} from 'lucide-react';
import { useAlert } from '../../context/AlertContext/AlertContext';
import Button from '../../components/Button/Button';
import instructorService from '../../services/instructorService';
import './HistorialReportes.css';

const ESTADO_BACKEND_A_UI = {
  reportado: 'REGISTRADA',
  en_proceso: 'EN_EVALUACION',
  resuelto: 'RESUELTO',
  cerrado: 'RESUELTO',
};

const ESTADO_UI_A_BACKEND = {
  REGISTRADA: 'reportado',
  EN_EVALUACION: 'en_proceso',
  EN_REPARACION: 'en_proceso',
  RESUELTO: 'resuelto',
};

const IMPACTO_BACKEND_A_UI = {
  alto: 'Bloqueante',
  critico: 'Bloqueante',
  medio: 'Parcial',
  bajo: 'Menor',
};

const ESTADO_CLASE = {
  REGISTRADA: 'status-registrada',
  EN_EVALUACION: 'status-evaluacion',
  EN_REPARACION: 'status-reparacion',
  RESUELTO: 'status-resuelto',
};

const fechaLegible = (iso) => {
  if (!iso) return '—';
  try {
    return new Date(iso).toLocaleString('es-CO', {
      day: '2-digit', month: '2-digit', year: 'numeric',
      hour: '2-digit', minute: '2-digit',
    });
  } catch {
    return iso;
  }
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

export const HistorialReportes = () => {
  const navigate = useNavigate();
  const { showAlert } = useAlert() || {};
  const exportMenuRef = useRef(null);

  const [reportes, setReportes] = useState([]);
  const [totalCount, setTotalCount] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');

  const [activeTab, setActiveTab] = useState('TODOS');
  const [searchTerm, setSearchTerm] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 5;

  const [selectedNovedad, setSelectedNovedad] = useState(null);
  const [isExportMenuOpen, setIsExportMenuOpen] = useState(false);
  const [isAddingNote, setIsAddingNote] = useState(false);
  const [noteText, setNoteText] = useState('');
  const [notasPorRadicado, setNotasPorRadicado] = useState({});

  const fetchReportes = useCallback(async (params) => {
    setIsLoading(true);
    setErrorMessage('');
    try {
      const data = await instructorService.getReportesNovedad(params);
      const results = Array.isArray(data) ? data : data.results || [];
      setReportes(results);
      setTotalCount(Array.isArray(data) ? data.length : (data.count || results.length));
    } catch (err) {
      const es403 = String(err?.message || '').includes('403');
      setErrorMessage(es403
        ? 'No tienes permiso para consultar el historial de reportes. Esta función está disponible para tu rol de instructor y para Coordinación/Soporte.'
        : err?.message || 'No se pudo cargar el historial de reportes.');
      setReportes([]);
      setTotalCount(0);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    const params = {};
    if (activeTab !== 'TODOS') {
      params.estado = ESTADO_UI_A_BACKEND[activeTab];
    }
    if (searchTerm) {
      params.search = searchTerm;
    }
    params.page = currentPage;
    params.page_size = itemsPerPage;
    fetchReportes(params);
  }, [activeTab, searchTerm, currentPage, itemsPerPage, fetchReportes]);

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
      TODOS: reportes.length,
      REGISTRADA: 0,
      EN_EVALUACION: 0,
      EN_REPARACION: 0,
      RESUELTO: 0,
    };
    reportes.forEach((r) => {
      const uiEstado = ESTADO_BACKEND_A_UI[r.estado] || 'REGISTRADA';
      if (c[uiEstado] !== undefined) c[uiEstado] += 1;
    });
    return c;
  }, [reportes]);

  const reportesFiltrados = useMemo(() => {
    const term = searchTerm.toLowerCase();
    return reportes.filter((item) => {
      const uiEstado = ESTADO_BACKEND_A_UI[item.estado] || 'REGISTRADA';
      const matchTab = activeTab === 'TODOS' || uiEstado === activeTab;
      const matchSearch =
        !term ||
        item.radicado?.toLowerCase().includes(term) ||
        item.elemento_afectado?.toLowerCase().includes(term) ||
        item.placa_serial?.toLowerCase().includes(term) ||
        String(item.ambiente).toLowerCase().includes(term);
      return matchTab && matchSearch;
    });
  }, [activeTab, searchTerm, reportes]);

  const totalPages = Math.ceil(reportesFiltrados.length / itemsPerPage) || 1;
  const currentReportes = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    return reportesFiltrados.slice(start, start + itemsPerPage);
  }, [reportesFiltrados, currentPage]);

  const closeDrawer = () => {
    setSelectedNovedad(null);
    setIsAddingNote(false);
    setNoteText('');
  };

  const handleExportExcel = () => {
    setIsExportMenuOpen(false);
    if (!reportesFiltrados.length) {
      showAlert?.({ title: 'Sin registros', message: 'No hay reportes en la tabla actual para exportar.', type: 'warning' });
      return;
    }
    descargarCSV(
      `Historial_Novedades_CIDE_${new Date().toISOString().slice(0, 10)}.csv`,
      ['Radicado', 'Fecha y Hora', 'Ambiente', 'Ficha', 'Elemento / Activo', 'Placa SENA', 'Falla Reportada', 'Impacto', 'Estado Actual', 'Técnico Responsable', 'Diagnóstico'],
      reportesFiltrados.map((i) => [
        i.radicado,
        fechaLegible(i.fecha_reporte),
        `Amb ${i.ambiente}`,
        i.ficha || '—',
        i.elemento_afectado || '—',
        i.placa_serial || '—',
        i.descripcion || '—',
        IMPACTO_BACKEND_A_UI[i.nivel_impacto] || i.nivel_impacto,
        ESTADO_BACKEND_A_UI[i.estado] || i.estado,
        'Instructor',
        i.resolucion_texto || '—',
      ])
    );
    showAlert?.({ title: 'Excel Generado', message: `Se descargaron ${reportesFiltrados.length} registros.`, type: 'success' });
  };

  const handleExportPDF = () => {
    setIsExportMenuOpen(false);
    if (!reportesFiltrados.length) {
      showAlert?.({ title: 'Sin registros', message: 'No hay reportes en la tabla actual para exportar.', type: 'warning' });
      return;
    }
    const win = window.open('', '_blank', 'width=1050,height=850');
    if (!win) {
      showAlert?.({ title: 'Ventana bloqueada', message: 'Permite las ventanas emergentes para generar el PDF.', type: 'warning' });
      return;
    }

    const filas = reportesFiltrados.map((item) => `
      <tr>
        <td style="font-family:monospace;font-weight:700;">${item.radicado}<br/><span style="font-family:sans-serif;font-weight:400;font-size:10px;color:#64748B;">${fechaLegible(item.fecha_reporte)}</span></td>
        <td><strong>Amb ${item.ambiente}</strong><br/><span style="font-size:10px;color:#64748B;">Ficha ${item.ficha || '—'}</span></td>
        <td><strong>${item.elemento_afectado || '—'}</strong><br/><span style="font-family:monospace;font-size:10px;color:#3C627F;">${item.placa_serial || '—'}</span></td>
        <td>${item.descripcion || '—'}<br/><span style="font-size:10px;font-weight:600;color:${item.nivel_impacto === 'alto' || item.nivel_impacto === 'critico' ? '#DC2626' : '#3B617E'};">${IMPACTO_BACKEND_A_UI[item.nivel_impacto] || item.nivel_impacto}</span></td>
        <td><strong>${ESTADO_BACKEND_A_UI[item.estado] || item.estado}</strong></td>
        <td style="font-size:11px;">Instructor</td>
      </tr>`).join('');

    win.document.write(`
      <!DOCTYPE html><html><head><title>Historial Novedades - NovedadSoft</title>
      <style>
        body{font-family:'Segoe UI',Arial,sans-serif;padding:32px;color:#0F172A;}
        .header{border-bottom:3px solid #39A900;padding-bottom:14px;margin-bottom:20px;display:flex;justify-content:space-between;align-items:center;}
        .kpis{display:grid;grid-template-columns:repeat(3,1fr);gap:12px;margin-bottom:20px;}
        .kpi{background:#F8FAFC;border:1px solid #E2E8F0;border-radius:8px;padding:12px;}
        table{width:100%;border-collapse:collapse;font-size:11px;}
        th{background:#F1F5F9;color:#475569;text-align:left;padding:9px 8px;border-bottom:2px solid #CBD5E1;font-size:10px;}
        td{padding:9px 8px;border-bottom:1px solid #E2E8F0;vertical-align:top;}
      </style></head><body>
        <div class="header">
          <div><h1 style="font-size:19px;margin:0;">SENA CIDE Soacha • Reporte Consolidado de Novedades</h1><p style="font-size:12px;color:#64748B;margin:4px 0 0;">Instructor: Ing. Carlos Mendoza R. • Filtro: ${activeTab} (${reportesFiltrados.length} registros)</p></div>
          <div style="text-align:right;font-size:11px;"><strong>Emisión:</strong><br/>${new Date().toLocaleDateString('es-CO')}</div>
        </div>
        <div class="kpis">
          <div class="kpi"><div style="font-size:10px;font-weight:700;color:#64748B;">TOTAL REPORTADOS</div><div style="font-size:20px;font-weight:700;">${counts.TODOS}</div></div>
          <div class="kpi"><div style="font-size:10px;font-weight:700;color:#64748B;">EN ATENCIÓN ACTIVA</div><div style="font-size:20px;font-weight:700;">${counts.EN_EVALUACION + counts.EN_REPARACION + counts.REGISTRADA}</div></div>
          <div class="kpi"><div style="font-size:10px;font-weight:700;color:#64748B;">CASOS RESUELTOS</div><div style="font-size:20px;font-weight:700;color:#226D00;">${counts.RESUELTO}</div></div>
        </div>
        <table><thead><tr><th>Radicado / Fecha</th><th>Ambiente / Ficha</th><th>Elemento / Placa</th><th>Falla / Impacto</th><th>Estado</th><th>Técnico</th></tr></thead><tbody>${filas}</tbody></table>
      </body></html>
    `);
    win.document.close();
    win.focus();
    setTimeout(() => win.print(), 300);
  };

  const handleSaveNote = (e) => {
    e.preventDefault();
    if (!noteText.trim() || !selectedNovedad) {
      showAlert?.({ title: 'Campo vacío', message: 'Escribe una observación antes de guardar la nota.', type: 'warning' });
      return;
    }
    const id = selectedNovedad.radicado;
    const nueva = {
      id: Date.now(),
      autor: 'Ing. Carlos Mendoza R.',
      fecha: new Date().toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit' }),
      texto: noteText.trim(),
    };
    setNotasPorRadicado((prev) => ({ ...prev, [id]: [...(prev[id] || []), nueva] }));
    setNoteText('');
    setIsAddingNote(false);
    showAlert?.({ title: 'Nota Registrada', message: `Observación añadida a ${id}.`, type: 'success' });
  };

  const handleExportFichaPDF = () => {
    if (!selectedNovedad) return;
    const win = window.open('', '_blank', 'width=850,height=900');
    if (!win) {
      showAlert?.({ title: 'Ventana bloqueada', message: 'Permite las ventanas emergentes para generar la Ficha PDF.', type: 'warning' });
      return;
    }
    const notas = notasPorRadicado[selectedNovedad.radicado] || [];
    const notasHTML = notas.length
      ? notas.map((n) => `<li><strong>[${n.fecha}] ${n.autor}:</strong> ${n.texto}</li>`).join('')
      : '<li>Sin notas adicionales registradas por el instructor.</li>';

    win.document.write(`
      <!DOCTYPE html><html><head><title>Ficha ${selectedNovedad.radicado} - NovedadSoft</title>
      <style>
        body{font-family:'Segoe UI',Arial,sans-serif;padding:40px;color:#0F172A;}
        .header{border-bottom:3px solid #39A900;padding-bottom:16px;margin-bottom:24px;display:flex;justify-content:space-between;align-items:center;}
        .grid{display:grid;grid-template-columns:1fr 1fr;gap:16px;background:#F8FAFC;padding:18px;border-radius:8px;border:1px solid #E2E8F0;margin-bottom:24px;}
        .label{font-size:10px;color:#64748B;text-transform:uppercase;font-weight:700;}
        .value{font-size:14px;font-weight:600;margin-top:4px;}
        .box{background:#F8FAFC;border-left:4px solid #3C627F;padding:12px 16px;font-size:13px;}
      </style></head><body>
        <div class="header">
          <div><h1 style="font-size:20px;margin:0;">SENA CIDE Soacha • NovedadSoft</h1><p style="font-size:12px;color:#64748B;margin:4px 0 0;">Ficha Oficial de Trazabilidad e Incidencia Técnica</p></div>
          <span style="background:#ECFDF5;color:#065F46;border:1px solid #A7F3D0;padding:6px 12px;border-radius:6px;font-weight:700;font-family:monospace;">${selectedNovedad.radicado}</span>
        </div>
        <div class="grid">
          <div><div class="label">Elemento / Activo</div><div class="value">${selectedNovedad.elemento_afectado || '—'}</div></div>
          <div><div class="label">Placa Inventario SENA</div><div class="value">${selectedNovedad.placa_serial || '—'}</div></div>
          <div><div class="label">Ambiente / Ficha</div><div class="value">Amb ${selectedNovedad.ambiente} • Ficha ${selectedNovedad.ficha || '—'}</div></div>
          <div><div class="label">Fecha y Hora</div><div class="value">${fechaLegible(selectedNovedad.fecha_reporte)}</div></div>
          <div><div class="label">Falla Reportada</div><div class="value">${selectedNovedad.descripcion || '—'}</div></div>
          <div><div class="label">Estado / Impacto</div><div class="value">${ESTADO_BACKEND_A_UI[selectedNovedad.estado] || selectedNovedad.estado} (${IMPACTO_BACKEND_A_UI[selectedNovedad.nivel_impacto] || selectedNovedad.nivel_impacto})</div></div>
        </div>
        <div style="font-size:12px;font-weight:700;color:#3C627F;text-transform:uppercase;margin-bottom:8px;">Diagnóstico Mesa de Ayuda CIDE TI</div>
        <div class="box"><p style="margin:0 0 6px;font-style:italic;">"${selectedNovedad.resolucion_texto || 'Sin diagnóstico registrado aún.'}"</p><div style="font-size:12px;color:#64748B;">Técnico: <strong>Pendiente asignación</strong> • SLA: —</div></div>
        <div style="font-size:12px;font-weight:700;color:#3C627F;text-transform:uppercase;margin:20px 0 8px;">Notas del Instructor</div>
        <ul>${notasHTML}</ul>
      </body></html>
    `);
    win.document.close();
    win.focus();
    setTimeout(() => win.print(), 300);
  };

  const tabs = [
    { key: 'TODOS', label: 'Todos', dot: null },
    { key: 'REGISTRADA', label: 'REGISTRADA', dot: '#3C627F' },
    { key: 'EN_EVALUACION', label: 'EN_EVALUACION', dot: '#B5DCFE' },
    { key: 'EN_REPARACION', label: 'EN_REPARACION', dot: '#213145' },
    { key: 'RESUELTO', label: 'RESUELTO', dot: '#39A900' },
  ];

  const notasActuales = selectedNovedad ? notasPorRadicado[selectedNovedad.radicado] || [] : [];

  if (isLoading && reportes.length === 0) {
    return (
      <div className="historial-body-container" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '60vh', color: '#64748B' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '14px' }}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ animation: 'spin 1s linear infinite' }}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <span>Cargando historial de reportes...</span>
        </div>
      </div>
    );
  }

  if (errorMessage && reportes.length === 0) {
    return (
      <div className="historial-body-container" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '60vh', textAlign: 'center', padding: '24px' }}>
        <div style={{ fontSize: '48px', marginBottom: '16px' }}>⚠️</div>
        <h2 style={{ color: '#0F172A', marginBottom: '8px' }}>No se pudo cargar el historial</h2>
        <p style={{ color: '#64748B', maxWidth: '400px', margin: '0 auto 16px' }}>{errorMessage}</p>
        <Button variant="primary" onClick={() => navigate('/instructor/reportar-novedad')} style={{ marginTop: '8px' }}>
          <span>Radicar Nueva Novedad</span>
        </Button>
      </div>
    );
  }

  return (
    <div className="historial-body-container">
      {/* Header */}
      <div className="historial-header-row">
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span className="mesa-ayuda-pill">MESA DE AYUDA • CIDE SOACHA</span>
            <span style={{ color: '#94A3B8', fontSize: '11px' }}>Vigencia 2026</span>
          </div>
          <h1 className="historial-title">Historial de Reportes y Novedades</h1>
          <p className="historial-subtitle">
            Consulta la trazabilidad institucional y el estado actual de los incidentes radicados en ambientes de formación técnica y tecnológica.
          </p>
        </div>

        <div className="action-buttons-group">
          <div className="export-dropdown-wrapper" ref={exportMenuRef}>
            <Button variant="secondary" className="btn-export" onClick={() => setIsExportMenuOpen((prev) => !prev)}>
              <Download size={16} />
              <span>Exportar Historial (PDF / Excel)</span>
              <ChevronDown size={12} />
            </Button>

            {isExportMenuOpen && (
              <div className="export-dropdown-menu">
                <button type="button" className="export-dropdown-item" onClick={handleExportPDF}>
                  <span style={{ color: '#DC2626', fontWeight: '700', fontSize: '11px', backgroundColor: '#FEF2F2', padding: '2px 6px', borderRadius: '4px' }}>PDF</span>
                  <span>Descargar Reporte PDF</span>
                </button>
                <button type="button" className="export-dropdown-item" onClick={handleExportExcel}>
                  <span style={{ color: '#16A34A', fontWeight: '700', fontSize: '11px', backgroundColor: '#F0FDF4', padding: '2px 6px', borderRadius: '4px' }}>XLS</span>
                  <span>Descargar Tabla Excel (.csv)</span>
                </button>
              </div>
            )}
          </div>

          <Button variant="primary" className="btn-radicar-nueva" onClick={() => navigate('/instructor/verificar-ambiente')}>
            <Plus size={16} />
            <span>Radicar Nueva</span>
          </Button>
        </div>
      </div>

      {/* KPIs */}
      <div className="kpi-cards-grid">
        <div className="kpi-card">
          <div>
            <div className="kpi-title">TOTAL REPORTADOS</div>
            <div className="kpi-value" style={{ color: '#0B1C30' }}>{counts.TODOS}</div>
            <div className="kpi-foot-text"><span style={{ color: '#16A34A', fontWeight: '600' }}>+0</span> en este trimestre</div>
          </div>
          <div className="kpi-icon-box" style={{ backgroundColor: '#E5EEFF', color: '#3C627F' }}><FileText size={20} /></div>
        </div>

        <div className="kpi-card">
          <div>
            <div className="kpi-title">EN ATENCIÓN ACTIVA</div>
            <div className="kpi-value" style={{ color: '#3C627F' }}>{counts.EN_EVALUACION + counts.EN_REPARACION + counts.REGISTRADA}</div>
            <div className="kpi-foot-text">{counts.EN_EVALUACION} en evaluación • {counts.EN_REPARACION} reparación</div>
          </div>
          <div className="kpi-icon-box" style={{ backgroundColor: '#B5DCFE', color: '#3B617E' }}><Clock size={20} /></div>
        </div>

        <div className="kpi-card">
          <div>
            <div className="kpi-title">CASOS RESUELTOS</div>
            <div className="kpi-value" style={{ color: '#226D00' }}>{counts.RESUELTO}</div>
            <div className="kpi-foot-text">Tasa de resolución del backend</div>
          </div>
          <div className="kpi-icon-box" style={{ backgroundColor: '#F0FDF4', color: '#39A900' }}><CheckCircle size={20} /></div>
        </div>
      </div>

      {/* Filtros */}
      <div className="filters-container-card">
        <div className="filters-top-row">
          <div className="search-input-wrapper">
            <Search size={18} color="#94A3B8" className="search-icon-pos" />
            <input
              type="text"
              className="search-input"
              placeholder="Buscar por número de radicado, placa SENA o ambiente..."
              value={searchTerm}
              onChange={(e) => { setSearchTerm(e.target.value); setCurrentPage(1); }}
            />
          </div>

          <div style={{ display: 'flex', gap: '8px' }}>
            <select className="select-filter-pill" defaultValue="amb305">
              <option value="amb305">Amb 305 - Lab TIDC I</option>
              <option value="todos">Todos los Ambientes</option>
            </select>
            <select className="select-filter-pill" defaultValue="mes">
              <option value="mes">Mes Actual</option>
              <option value="trimestre">Trimestre IV</option>
            </select>
          </div>
        </div>

        <div className="status-tabs-row">
          {tabs.map((tab) => (
            <button
              key={tab.key}
              type="button"
              className={`tab-pill ${activeTab === tab.key ? 'active' : ''}`}
              onClick={() => { setActiveTab(tab.key); setCurrentPage(1); }}
            >
              {tab.dot && <span style={{ width: '8px', height: '8px', backgroundColor: tab.dot, borderRadius: '50%' }} />}
              <span>{tab.label}</span>
              <span className="tab-count-badge">{counts[tab.key]}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Tabla */}
      <div className="table-card-container">
        <div className="table-responsive">
          <table className="novedades-table">
            <thead>
              <tr>
                <th>RADICADO / FECHA</th>
                <th>AMBIENTE / FICHA</th>
                <th>ELEMENTO / PLACA</th>
                <th>FALLA / IMPACTO</th>
                <th>ESTADO ACTUAL</th>
                <th style={{ textAlign: 'right' }}>ACCIÓN</th>
              </tr>
            </thead>
            <tbody>
              {currentReportes.length > 0 ? (
                currentReportes.map((item) => {
                  const uiEstado = ESTADO_BACKEND_A_UI[item.estado] || 'REGISTRADA';
                  const impactoUI = IMPACTO_BACKEND_A_UI[item.nivel_impacto] || item.nivel_impacto;
                  return (
                    <tr key={item.radicado} className={selectedNovedad?.radicado === item.radicado ? 'selected-row' : ''}>
                      <td style={{ fontFamily: 'monospace', fontWeight: '600' }}>
                        <div>{item.radicado}</div>
                        <div style={{ fontSize: '11px', color: '#94A3B8', fontFamily: 'sans-serif', fontWeight: '400' }}>{fechaLegible(item.fecha_reporte)}</div>
                      </td>
                      <td>
                        <div style={{ fontWeight: '600' }}>Amb {item.ambiente}</div>
                        <div style={{ fontSize: '11px', color: '#64748B' }}>Ficha {item.ficha || '—'}</div>
                      </td>
                      <td>
                        <div style={{ fontWeight: '600' }}>{item.elemento_afectado || '—'}</div>
                        <span style={{ fontSize: '10px', backgroundColor: '#F1F5F9', color: '#3C627F', padding: '2px 6px', borderRadius: '4px', fontFamily: 'monospace' }}>{item.placa_serial || '—'}</span>
                      </td>
                      <td>
                        <div>{item.descripcion || '—'}</div>
                        <span className={impactoUI === 'Bloqueante' ? 'badge-impacto-bloqueante' : 'badge-impacto-parcial'}>{impactoUI}</span>
                      </td>
                      <td>
                        <span className={`badge-status ${ESTADO_CLASE[uiEstado] || 'status-registrada'}`}>{uiEstado}</span>
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        <button
                          type="button"
                          className={`btn-table-action ${selectedNovedad?.radicado === item.radicado ? 'active-btn' : ''}`}
                          onClick={() => { setSelectedNovedad(item); setIsAddingNote(false); setNoteText(''); }}
                        >
                          <span>Detalle</span>
                          <ChevronRight size={12} />
                        </button>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan="6" style={{ textAlign: 'center', padding: '32px', color: '#94A3B8' }}>
                    No se encontraron reportes radicados con los filtros seleccionados.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="pagination-footer">
          <div>
            Mostrando <strong>{reportesFiltrados.length > 0 ? (currentPage - 1) * itemsPerPage + 1 : 0} a {Math.min(currentPage * itemsPerPage, reportesFiltrados.length)}</strong> de <strong>{reportesFiltrados.length}</strong> radicados institucionales
          </div>
          <div className="pagination-pages">
            <button type="button" className="page-num-btn" onClick={() => setCurrentPage((p) => Math.max(p - 1, 1))} disabled={currentPage === 1}>‹</button>
            {Array.from({ length: totalPages }, (_, i) => i + 1).map((num) => (
              <button key={num} type="button" className={`page-num-btn ${currentPage === num ? 'active' : ''}`} onClick={() => setCurrentPage(num)}>{num}</button>
            ))}
            <button type="button" className="page-num-btn" onClick={() => setCurrentPage((p) => Math.min(p + 1, totalPages))} disabled={currentPage === totalPages}>›</button>
          </div>
        </div>
      </div>

      {/* Drawer trazabilidad */}
      {selectedNovedad && (
        <div className="trazabilidad-drawer-overlay" onClick={closeDrawer}>
          <div className="trazabilidad-drawer-panel" onClick={(e) => e.stopPropagation()}>
            <div style={{ padding: '20px', borderBottom: '1px solid #F1F5F9', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <div>
                <div style={{ display: 'flex', gap: '8px', marginBottom: '6px' }}>
                  <span style={{ fontSize: '11px', fontFamily: 'monospace', fontWeight: '700', color: '#3C627F', backgroundColor: '#DCE9FF', padding: '2px 8px', borderRadius: '4px' }}>{selectedNovedad.radicado}</span>
                  <span className="badge-impacto-bloqueante">Impacto {IMPACTO_BACKEND_A_UI[selectedNovedad.nivel_impacto] || selectedNovedad.nivel_impacto}</span>
                </div>
                <h3 style={{ fontSize: '18px', fontWeight: '700', color: '#0B1C30', margin: 0 }}>Detalle de Incidencia Técnica</h3>
                <div style={{ fontSize: '12px', color: '#475569', marginTop: '4px' }}>Radicado por: <strong>Ing. Carlos Mendoza R.</strong></div>
                <div style={{ fontSize: '11px', color: '#94A3B8' }}>{fechaLegible(selectedNovedad.fecha_reporte)} • Sede CIDE Soacha</div>
              </div>
              <button type="button" onClick={closeDrawer} aria-label="Cerrar detalle" style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#94A3B8', padding: '4px' }}>
                <X size={18} />
              </button>
            </div>

            <div className="trazabilidad-body">
              <div style={{ padding: '12px', backgroundColor: '#F1F5F9', borderRadius: '8px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <div style={{ fontSize: '12px', fontWeight: '600', color: '#0B1C30' }}>{selectedNovedad.elemento_afectado || '—'}</div>
                  <div style={{ fontSize: '11px', color: '#3C627F', fontFamily: 'monospace' }}>Placa: {selectedNovedad.placa_serial || '—'}</div>
                </div>
                <div style={{ fontSize: '11px', color: '#64748B' }}>Amb {selectedNovedad.ambiente}</div>
              </div>

              <div>
                <div style={{ fontSize: '11px', fontWeight: '600', color: '#94A3B8', textTransform: 'uppercase', marginBottom: '12px' }}>TRAZABILIDAD DE LA NOVEDAD</div>
                <div className="timeline-container">
                  <div className="timeline-line" />
                  <div className="timeline-item">
                    <div className="timeline-dot done"><Check size={10} color="white" strokeWidth={3.5} /></div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', fontWeight: '600', color: '#0B1C30' }}><span>1. REGISTRADA</span><span style={{ fontSize: '11px', color: '#94A3B8' }}>{fechaLegible(selectedNovedad.fecha_reporte)}</span></div>
                    <p style={{ fontSize: '12px', color: '#475569', margin: '2px 0 0' }}>Radicación exitosa por instructor en aula de formación ADSO.</p>
                  </div>
                  <div className="timeline-item">
                    <div className="timeline-dot done"><Check size={10} color="white" strokeWidth={3.5} /></div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', fontWeight: '600', color: '#0B1C30' }}><span>2. EN EVALUACIÓN</span><span style={{ fontSize: '11px', color: '#94A3B8' }}>Pendiente asignación</span></div>
                    <p style={{ fontSize: '12px', color: '#475569', margin: '2px 0 0' }}>Esperando atención de Mesa de Ayuda TI CIDE.</p>
                  </div>
                  {selectedNovedad.estado === 'en_proceso' && (
                    <div className="timeline-item">
                      <div className="timeline-dot current"><Circle size={8} fill="currentColor" /></div>
                      <div style={{ backgroundColor: 'rgba(220, 233, 255, 0.60)', padding: '10px', borderRadius: '8px' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', fontWeight: '700', color: '#3C627F' }}><span>3. EN REPARACIÓN (ACTUAL)</span><span style={{ fontSize: '11px' }}>En curso</span></div>
                        <p style={{ fontSize: '12px', color: '#3B617E', margin: '4px 0 0' }}>El reporte está siendo atendido por el área técnica.</p>
                      </div>
                    </div>
                  )}
                  <div className="timeline-item" style={{ opacity: 0.6 }}>
                    <div className="timeline-dot pending"><Circle size={6} fill="currentColor" /></div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', fontWeight: '500', color: '#475569' }}><span>4. RESUELTO</span><span style={{ fontSize: '11px', color: '#94A3B8' }}>Pendiente</span></div>
                    <p style={{ fontSize: '12px', color: '#94A3B8', margin: '2px 0 0' }}>Validación de encendido en aula y firma de conformidad.</p>
                  </div>
                </div>
              </div>

              <div className="diagnostic-box">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: '11px', fontWeight: '700', color: '#3C627F' }}>DIAGNÓSTICO CIDE TI</span>
                  <span style={{ fontSize: '11px', color: '#095223', backgroundColor: '#F0FDF4', padding: '2px 8px', borderRadius: '4px', fontWeight: '600' }}>SLA Restante: —</span>
                </div>
                <p style={{ fontSize: '12px', color: '#0B1C30', fontStyle: 'italic', margin: 0 }}>"{selectedNovedad.resolucion_texto || 'Sin diagnóstico registrado aún.'}"</p>
                <div style={{ fontSize: '11px', color: '#94A3B8', marginTop: '4px' }}>Técnico responsable: <strong>Pendiente asignación</strong></div>
              </div>

              {notasActuales.length > 0 && (
                <div style={{ padding: '12px', backgroundColor: '#F8FAFC', borderRadius: '8px', border: '1px solid #E2E8F0' }}>
                  <div style={{ fontSize: '11px', fontWeight: '700', color: '#3C627F', marginBottom: '8px', textTransform: 'uppercase' }}>NOTAS DE SEGUIMIENTO ({notasActuales.length})</div>
                  {notasActuales.map((nota) => (
                    <div key={nota.id} style={{ fontSize: '12px', color: '#1E293B', paddingBottom: '8px', marginBottom: '8px', borderBottom: '1px solid #E2E8F0' }}>
                      <div style={{ fontSize: '10px', color: '#64748B', fontWeight: '600' }}>{nota.autor} • {nota.fecha}</div>
                      <div style={{ marginTop: '2px' }}>{nota.texto}</div>
                    </div>
                  ))}
                </div>
              )}

              {isAddingNote && (
                <form onSubmit={handleSaveNote} style={{ padding: '12px', backgroundColor: '#F0FDF4', borderRadius: '8px', border: '1px solid #BBF7D0' }}>
                  <label style={{ fontSize: '11px', fontWeight: '700', color: '#065F46', display: 'block', marginBottom: '6px' }}>Nueva nota para {selectedNovedad.radicado}:</label>
                  <textarea
                    rows="3"
                    value={noteText}
                    onChange={(e) => setNoteText(e.target.value)}
                    placeholder="Escribe una observación o actualización del caso..."
                    style={{ width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid #CBD5E1', fontSize: '12px', boxSizing: 'border-box', resize: 'none', fontFamily: 'inherit' }}
                  />
                  <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '8px' }}>
                    <Button variant="secondary" type="button" onClick={() => { setIsAddingNote(false); setNoteText(''); }}>Cancelar</Button>
                    <Button variant="primary" type="submit">Guardar Nota</Button>
                  </div>
                </form>
              )}
            </div>

            <div style={{ padding: '20px', borderTop: '1px solid #F1F5F9', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
              <Button variant="secondary" className="btn-export" style={{ justifyContent: 'center', gap: '6px' }} onClick={handleExportFichaPDF}>
                <FileText size={14} />
                <span>Ficha PDF</span>
              </Button>
              <Button variant="primary" className="btn-radicar-nueva" style={{ justifyContent: 'center', gap: '6px' }} onClick={() => setIsAddingNote((p) => !p)}>
                <Edit3 size={14} />
                <span>Añadir Nota</span>
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default HistorialReportes;
