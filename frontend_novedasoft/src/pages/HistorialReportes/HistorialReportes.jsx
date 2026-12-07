import React, { useState, useMemo, useRef, useEffect } from 'react';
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
import './HistorialReportes.css';

const REPORTES_MOCK = [
  { radicado: '#NOV-2026-089', fecha: '21/10/2026, 06:15 AM', ambiente: 'Amb 305', ficha: '289012 (ADSO)', elemento: 'PC Lenovo M70a', placa: 'SENA-89211', falla: 'No enciende (3 beeps)', impacto: 'Bloqueante', estado: 'EN_REPARACION', tecnico: 'Mauricio Gómez', diagnostico: 'Falla en slot DIMM 1 detectada; se sustituye módulo DDR4 8GB Kingston por repuesto de stock CIDE y se realiza stress test.', sla: '1h 45m' },
  { radicado: '#NOV-2026-084', fecha: '18/10/2026, 08:30 AM', ambiente: 'Amb 305', ficha: '289012 (ADSO)', elemento: 'Cableado Red Puesto 14', placa: 'S/N-RED-305', falla: 'RJ45 sin enlace LAN', impacto: 'Parcial', estado: 'RESUELTO', tecnico: 'Diana Torres', diagnostico: 'Re-ponchado de conector RJ45 e inspección de puerto en patch panel.', sla: 'Resuelto' },
  { radicado: '#NOV-2026-078', fecha: '14/10/2026, 07:10 AM', ambiente: 'Amb 302', ficha: '271544 (TPS)', elemento: 'Smart TV 65" LG UHD', placa: 'SENA-77341', falla: 'Entrada HDMI 1 rota', impacto: 'Parcial', estado: 'RESUELTO', tecnico: 'Mesa TI CIDE', diagnostico: 'Se habilita puerto HDMI 2 secundario y se etiqueta puerto dañado.', sla: 'Resuelto' },
  { radicado: '#NOV-2026-092', fecha: '24/10/2026, 06:05 AM', ambiente: 'Amb 305', ficha: '289012 (ADSO)', elemento: 'Sistema Aire Acond.', placa: 'SENA-55219', falla: 'Fuga de condensado', impacto: 'Menor', estado: 'EN_EVALUACION', tecnico: 'Mantenimiento Locativo', diagnostico: 'Limpieza de manguera de drenaje programada.', sla: '4h 00m' },
  { radicado: '#NOV-2026-095', fecha: 'Hoy, 06:20 AM', ambiente: 'Amb 301', ficha: '289012 (ADSO)', elemento: 'Switch Cisco 24P', placa: 'SENA-99014', falla: 'Fallo en módulo PoE', impacto: 'Bloqueante', estado: 'REGISTRADA', tecnico: 'Pendiente asignación', diagnostico: 'Radicado ingresado en cola prioritaria.', sla: '2h 00m' },
  { radicado: '#NOV-2026-096', fecha: '01/11/2026, 09:10 AM', ambiente: 'Amb 305', ficha: '289012 (ADSO)', elemento: 'Video Beam Epson', placa: 'SENA-66108', falla: 'Lámpara sin brillo', impacto: 'Parcial', estado: 'EN_EVALUACION', tecnico: 'Mesa TI CIDE', diagnostico: 'Evaluación de horas de uso de lámpara en laboratorio.', sla: '3h 30m' },
  { radicado: '#NOV-2026-097', fecha: '02/11/2026, 10:00 AM', ambiente: 'Amb 306', ficha: '289012 (ADSO)', elemento: 'Teclado Lenovo USB', placa: 'SENA-12344', falla: 'Teclas no responden', impacto: 'Menor', estado: 'REGISTRADA', tecnico: 'Pendiente asignación', diagnostico: 'Pendiente por revisión física.', sla: '5h 00m' },
  { radicado: '#NOV-2026-098', fecha: '03/11/2026, 02:15 PM', ambiente: 'Amb 305', ficha: '289012 (ADSO)', elemento: 'Silla Ergonómica', placa: 'SENA-33211', falla: 'Base pistón rota', impacto: 'Menor', estado: 'RESUELTO', tecnico: 'Mantenimiento Locativo', diagnostico: 'Sustitución de componente hidráulico.', sla: 'Resuelto' },
  { radicado: '#NOV-2026-099', fecha: '04/11/2026, 04:30 PM', ambiente: 'Amb 302', ficha: '271544 (TPS)', elemento: 'PC HP ProDesk', placa: 'SENA-77112', falla: 'Disco duro sectores dañados', impacto: 'Bloqueante', estado: 'RESUELTO', tecnico: 'Mauricio Gómez', diagnostico: 'Clonación e instalación de SSD NVMe 512GB.', sla: 'Resuelto' },
  { radicado: '#NOV-2026-100', fecha: '05/11/2026, 07:45 AM', ambiente: 'Amb 301', ficha: '289012 (ADSO)', elemento: 'Proyector Pared', placa: 'SENA-55441', falla: 'Cable HDMI sulfatado', impacto: 'Parcial', estado: 'RESUELTO', tecnico: 'Diana Torres', diagnostico: 'Sustitución de cableado de video canalizado.', sla: 'Resuelto' },
  { radicado: '#NOV-2026-101', fecha: '06/11/2026, 11:20 AM', ambiente: 'Amb 305', ficha: '289012 (ADSO)', elemento: 'Toma Eléctrica Regulada', placa: 'S/N-ELE-305', falla: 'Sin voltaje', impacto: 'Bloqueante', estado: 'RESUELTO', tecnico: 'Mantenimiento Eléctrico', diagnostico: 'Reconexión de breaker de protección en tablero B.', sla: 'Resuelto' },
  { radicado: '#NOV-2026-102', fecha: '07/11/2026, 01:10 PM', ambiente: 'Amb 305', ficha: '289012 (ADSO)', elemento: 'Mouse Óptico Lenovo', placa: 'SENA-99411', falla: 'Cable cortado', impacto: 'Menor', estado: 'RESUELTO', tecnico: 'Mesa TI CIDE', diagnostico: 'Entrega de periférico nuevo del stock.', sla: 'Resuelto' },
  { radicado: '#NOV-2026-103', fecha: '08/11/2026, 08:00 AM', ambiente: 'Amb 306', ficha: '289012 (ADSO)', elemento: 'Monitor 24" Dell', placa: 'SENA-88123', falla: 'Parpadeo continuo', impacto: 'Parcial', estado: 'RESUELTO', tecnico: 'Mauricio Gómez', diagnostico: 'Reemplazo de adaptador de energía de 19V.', sla: 'Resuelto' },
  { radicado: '#NOV-2026-104', fecha: '09/11/2026, 10:40 AM', ambiente: 'Amb 305', ficha: '289012 (ADSO)', elemento: 'Access Point Aruba', placa: 'SENA-44102', falla: 'Caída de red Wi-Fi', impacto: 'Bloqueante', estado: 'REGISTRADA', tecnico: 'Redes CIDE', diagnostico: 'Revisión de POE en switch central.', sla: '1h 20m' },
];

const ESTADO_CLASE = {
  EN_REPARACION: 'status-reparacion',
  RESUELTO: 'status-resuelto',
  EN_EVALUACION: 'status-evaluacion',
  REGISTRADA: 'status-registrada',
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

  const [activeTab, setActiveTab] = useState('TODOS');
  const [searchTerm, setSearchTerm] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 5;

  const [selectedNovedad, setSelectedNovedad] = useState(null);
  const [isExportMenuOpen, setIsExportMenuOpen] = useState(false);
  const [isAddingNote, setIsAddingNote] = useState(false);
  const [noteText, setNoteText] = useState('');
  const [notasPorRadicado, setNotasPorRadicado] = useState({});

  useEffect(() => {
    const onOutside = (e) => {
      if (exportMenuRef.current && !exportMenuRef.current.contains(e.target)) {
        setIsExportMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, []);

  const counts = useMemo(() => ({
    TODOS: REPORTES_MOCK.length,
    REGISTRADA: REPORTES_MOCK.filter((r) => r.estado === 'REGISTRADA').length,
    EN_EVALUACION: REPORTES_MOCK.filter((r) => r.estado === 'EN_EVALUACION').length,
    EN_REPARACION: REPORTES_MOCK.filter((r) => r.estado === 'EN_REPARACION').length,
    RESUELTO: REPORTES_MOCK.filter((r) => r.estado === 'RESUELTO').length,
  }), []);

  const reportesFiltrados = useMemo(() => {
    const term = searchTerm.toLowerCase();
    return REPORTES_MOCK.filter((item) => {
      const matchTab = activeTab === 'TODOS' || item.estado === activeTab;
      const matchSearch =
        !term ||
        item.radicado.toLowerCase().includes(term) ||
        item.elemento.toLowerCase().includes(term) ||
        item.placa.toLowerCase().includes(term) ||
        item.ambiente.toLowerCase().includes(term);
      return matchTab && matchSearch;
    });
  }, [activeTab, searchTerm]);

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
      reportesFiltrados.map((i) => [i.radicado, i.fecha, i.ambiente, i.ficha, i.elemento, i.placa, i.falla, i.impacto, i.estado, i.tecnico, i.diagnostico])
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
        <td style="font-family:monospace;font-weight:700;">${item.radicado}<br/><span style="font-family:sans-serif;font-weight:400;font-size:10px;color:#64748B;">${item.fecha}</span></td>
        <td><strong>${item.ambiente}</strong><br/><span style="font-size:10px;color:#64748B;">${item.ficha}</span></td>
        <td><strong>${item.elemento}</strong><br/><span style="font-family:monospace;font-size:10px;color:#3C627F;">${item.placa}</span></td>
        <td>${item.falla}<br/><span style="font-size:10px;font-weight:600;color:${item.impacto === 'Bloqueante' ? '#DC2626' : '#3B617E'};">${item.impacto}</span></td>
        <td><strong>${item.estado}</strong></td>
        <td style="font-size:11px;">${item.tecnico}</td>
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
          <div><div class="label">Elemento / Activo</div><div class="value">${selectedNovedad.elemento}</div></div>
          <div><div class="label">Placa Inventario SENA</div><div class="value">${selectedNovedad.placa}</div></div>
          <div><div class="label">Ambiente / Ficha</div><div class="value">${selectedNovedad.ambiente} • Ficha ${selectedNovedad.ficha}</div></div>
          <div><div class="label">Fecha y Hora</div><div class="value">${selectedNovedad.fecha}</div></div>
          <div><div class="label">Falla Reportada</div><div class="value">${selectedNovedad.falla}</div></div>
          <div><div class="label">Estado / Impacto</div><div class="value">${selectedNovedad.estado} (${selectedNovedad.impacto})</div></div>
        </div>
        <div style="font-size:12px;font-weight:700;color:#3C627F;text-transform:uppercase;margin-bottom:8px;">Diagnóstico Mesa de Ayuda CIDE TI</div>
        <div class="box"><p style="margin:0 0 6px;font-style:italic;">"${selectedNovedad.diagnostico}"</p><div style="font-size:12px;color:#64748B;">Técnico: <strong>${selectedNovedad.tecnico}</strong> • SLA: ${selectedNovedad.sla}</div></div>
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
            <div className="kpi-foot-text"><span style={{ color: '#16A34A', fontWeight: '600' }}>+2</span> en este trimestre</div>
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
            <div className="kpi-foot-text">78.5% tasa de resolución</div>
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
                currentReportes.map((item) => (
                  <tr key={item.radicado} className={selectedNovedad?.radicado === item.radicado ? 'selected-row' : ''}>
                    <td style={{ fontFamily: 'monospace', fontWeight: '600' }}>
                      <div>{item.radicado}</div>
                      <div style={{ fontSize: '11px', color: '#94A3B8', fontFamily: 'sans-serif', fontWeight: '400' }}>{item.fecha}</div>
                    </td>
                    <td>
                      <div style={{ fontWeight: '600' }}>{item.ambiente}</div>
                      <div style={{ fontSize: '11px', color: '#64748B' }}>Ficha {item.ficha}</div>
                    </td>
                    <td>
                      <div style={{ fontWeight: '600' }}>{item.elemento}</div>
                      <span style={{ fontSize: '10px', backgroundColor: '#F1F5F9', color: '#3C627F', padding: '2px 6px', borderRadius: '4px', fontFamily: 'monospace' }}>{item.placa}</span>
                    </td>
                    <td>
                      <div>{item.falla}</div>
                      <span className={item.impacto === 'Bloqueante' ? 'badge-impacto-bloqueante' : 'badge-impacto-parcial'}>{item.impacto}</span>
                    </td>
                    <td>
                      <span className={`badge-status ${ESTADO_CLASE[item.estado] || 'status-registrada'}`}>{item.estado}</span>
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
                ))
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
                  <span className="badge-impacto-bloqueante">Impacto {selectedNovedad.impacto}</span>
                </div>
                <h3 style={{ fontSize: '18px', fontWeight: '700', color: '#0B1C30', margin: 0 }}>Detalle de Incidencia Técnica</h3>
                <div style={{ fontSize: '12px', color: '#475569', marginTop: '4px' }}>Radicado por: <strong>Ing. Carlos Mendoza R.</strong></div>
                <div style={{ fontSize: '11px', color: '#94A3B8' }}>{selectedNovedad.fecha} • Sede CIDE Soacha</div>
              </div>
              <button type="button" onClick={closeDrawer} aria-label="Cerrar detalle" style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#94A3B8', padding: '4px' }}>
                <X size={18} />
              </button>
            </div>

            <div className="trazabilidad-body">
              <div style={{ padding: '12px', backgroundColor: '#F1F5F9', borderRadius: '8px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <div style={{ fontSize: '12px', fontWeight: '600', color: '#0B1C30' }}>{selectedNovedad.elemento}</div>
                  <div style={{ fontSize: '11px', color: '#3C627F', fontFamily: 'monospace' }}>Placa: {selectedNovedad.placa}</div>
                </div>
                <div style={{ fontSize: '11px', color: '#64748B' }}>{selectedNovedad.ambiente}</div>
              </div>

              <div>
                <div style={{ fontSize: '11px', fontWeight: '600', color: '#94A3B8', textTransform: 'uppercase', marginBottom: '12px' }}>TRAZABILIDAD DE LA NOVEDAD</div>
                <div className="timeline-container">
                  <div className="timeline-line" />
                  <div className="timeline-item">
                    <div className="timeline-dot done"><Check size={10} color="white" strokeWidth={3.5} /></div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', fontWeight: '600', color: '#0B1C30' }}><span>1. REGISTRADA</span><span style={{ fontSize: '11px', color: '#94A3B8' }}>{selectedNovedad.fecha}</span></div>
                    <p style={{ fontSize: '12px', color: '#475569', margin: '2px 0 0' }}>Radicación exitosa por instructor en aula de formación ADSO.</p>
                  </div>
                  <div className="timeline-item">
                    <div className="timeline-dot done"><Check size={10} color="white" strokeWidth={3.5} /></div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', fontWeight: '600', color: '#0B1C30' }}><span>2. EN EVALUACIÓN</span><span style={{ fontSize: '11px', color: '#94A3B8' }}>21/10 07:40 AM</span></div>
                    <p style={{ fontSize: '12px', color: '#475569', margin: '2px 0 0' }}>Asignado a Mesa de Ayuda TI: <strong>{selectedNovedad.tecnico}</strong>.</p>
                  </div>
                  <div className="timeline-item">
                    <div className="timeline-dot current"><Circle size={8} fill="currentColor" /></div>
                    <div style={{ backgroundColor: 'rgba(220, 233, 255, 0.60)', padding: '10px', borderRadius: '8px' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', fontWeight: '700', color: '#3C627F' }}><span>3. EN REPARACIÓN (ACTUAL)</span><span style={{ fontSize: '11px' }}>21/10 10:15 AM</span></div>
                      <p style={{ fontSize: '12px', color: '#3B617E', margin: '4px 0 0' }}>Reemplazo de módulo RAM y prueba de fuente en laboratorio TI CIDE.</p>
                    </div>
                  </div>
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
                  <span style={{ fontSize: '11px', color: '#095223', backgroundColor: '#F0FDF4', padding: '2px 8px', borderRadius: '4px', fontWeight: '600' }}>SLA Restante: {selectedNovedad.sla}</span>
                </div>
                <p style={{ fontSize: '12px', color: '#0B1C30', fontStyle: 'italic', margin: 0 }}>"{selectedNovedad.diagnostico}"</p>
                <div style={{ fontSize: '11px', color: '#94A3B8', marginTop: '4px' }}>Técnico responsable: <strong>{selectedNovedad.tecnico}</strong></div>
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