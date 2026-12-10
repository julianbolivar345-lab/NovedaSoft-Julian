import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Calendar,
  FileText,
  Upload,
  CheckCircle,
  Package,
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  X,
} from 'lucide-react';
import { useAlert } from '../../context/AlertContext/AlertContext';
import Button from '../../components/Button/Button';
import instructorService from '../../services/instructorService';
import './MiHorario.css';

const DIA_SEMANA_NOMBRE = {
  1: 'LUN',
  2: 'MAR',
  3: 'MIÉ',
  4: 'JUE',
  5: 'VIE',
  6: 'SÁB',
  7: 'DOM',
};

const DIA_SEMANA_JS = {
  0: 7, // Domingo -> 7
  1: 1, // Lunes -> 1
  2: 2,
  3: 3,
  4: 4,
  5: 5,
  6: 6,
};

const BADGE_ESTADO = {
  'En Curso': { label: 'En Curso', bg: '#D1FAE5', color: '#065F46', rounded: true },
  Completado: { label: 'Completado', bg: '#F1F5F9', color: '#475569', rounded: false },
  Programado: { label: 'Programado', bg: '#F0F9FF', color: '#0369A1', rounded: false },
};

const estadoSesion = (horaInicio, horaFin) => {
  const ahora = new Date();
  const [hi, mi] = horaInicio.split(':').map(Number);
  const [hf, mf] = horaFin.split(':').map(Number);
  const inicio = new Date(ahora); inicio.setHours(hi, mi, 0, 0);
  const fin = new Date(ahora); fin.setHours(hf, mf, 0, 0);
  if (ahora >= inicio && ahora <= fin) return 'En Curso';
  if (ahora > fin) return 'Completado';
  return 'Programado';
};

export const MiHorario = () => {
  const navigate = useNavigate();
  const { showAlert } = useAlert() || {};
  const fileInputRef = useRef(null);

  const [mallas, setMallas] = useState([]);
  const [ambientesMap, setAmbientesMap] = useState({});
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');

  const [selectedSession, setSelectedSession] = useState(null);
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  const [trimestreUpload, setTrimestreUpload] = useState('Trimestre IV - 2026');
  const [uploadedScheduleInfo, setUploadedScheduleInfo] = useState(null);
  const [isDragging, setIsDragging] = useState(false);

  useEffect(() => {
    const cargarHorario = async () => {
      setIsLoading(true);
      setErrorMessage('');
      try {
        const [mallasData, ambientesData] = await Promise.allSettled([
          instructorService.getMallasHorarias(),
          instructorService.getAmbientes(),
        ]);

        let listaMallas = [];
        if (mallasData.status === 'fulfilled') {
          const data = mallasData.value;
          listaMallas = Array.isArray(data) ? data : data.results || [];
        }

        let ambientes = {};
        if (ambientesData.status === 'fulfilled') {
          const data = ambientesData.value;
          const arr = Array.isArray(data) ? data : data.results || [];
          ambientes = arr.reduce((acc, a) => {
            acc[a.id] = a;
            return acc;
          }, {});
        }

        setAmbientesMap(ambientes);
        setMallas(listaMallas);
      } catch (err) {
        setErrorMessage(err?.message || 'No se pudo cargar la malla horaria.');
      } finally {
        setIsLoading(false);
      }
    };

    cargarHorario();
  }, []);

  const closeDrawer = () => setSelectedSession(null);

  // Construir columnas semanales a partir de las mallas del backend
  const columnasSemanales = React.useMemo(() => {
    const hoyJS = new Date().getDay();
    const hoyBackend = DIA_SEMANA_JS[hoyJS];

    const porDia = {};
    mallas.forEach((m) => {
      const dia = m.dia_semana;
      if (!porDia[dia]) porDia[dia] = [];
      const ambiente = ambientesMap[m.ambiente] || {};
      const nombreAmbiente = ambiente.nombre || `Ambiente ${m.ambiente}`;
      const bloque = ambiente.bloque ? `Torre ${ambiente.bloque}` : '';
      const piso = ambiente.piso ? `Piso ${ambiente.piso}` : '';
      const torre = [bloque, piso].filter(Boolean).join(' • ');
      porDia[dia].push({
        id: m.id,
        title: m.competencia || m.programa || 'Sesión formativa',
        fullTitle: m.competencia || m.programa || 'Sesión formativa',
        ficha: m.ficha || '—',
        ambiente: nombreAmbiente,
        torre: torre || '—',
        horario: `${m.hora_inicio} - ${m.hora_fin}`,
        estado: estadoSesion(m.hora_inicio, m.hora_fin),
        aprendices_convocados: m.aprendices_convocados,
      });
    });

    const columnas = [];
    for (let d = 1; d <= 5; d++) {
      const sesiones = (porDia[d] || []).sort((a, b) => a.horario.localeCompare(b.horario));
      columnas.push({
        dia: `${DIA_SEMANA_NOMBRE[d]} ${d > 9 ? d : '0' + d} Oct`,
        horasDia: `${sesiones.reduce((acc, s) => {
          const [hi] = s.horario.split(' - ')[0].split(':').map(Number);
          const [hf] = s.horario.split(' - ')[1].split(':').map(Number);
          return acc + Math.max(0, hf - hi);
        }, 0)}h`,
        isToday: d === hoyBackend,
        sesiones,
      });
    }
    return columnas;
  }, [mallas, ambientesMap]);

  const irConSesion = (ruta, extra = {}) => {
    if (!selectedSession) return;
    const sesionActual = selectedSession;
    closeDrawer();
    navigate(ruta, {
      state: {
        ambiente: sesionActual.ambiente,
        ficha: sesionActual.ficha,
        competencia: sesionActual.fullTitle || sesionActual.title,
        horario: sesionActual.horario,
        ...extra,
      },
    });
  };

  const handleExportHorarioPDF = () => {
    const printWindow = window.open('', '_blank', 'width=1100,height=800');
    if (!printWindow) {
      showAlert?.({
        title: 'Ventana bloqueada',
        message: 'Permite las ventanas emergentes para generar el PDF del horario.',
        type: 'warning',
      });
      return;
    }

    const columnasHTML = columnasSemanales.map(
      (col) => `
      <div class="day-col">
        <div class="day-head ${col.isToday ? 'today' : ''}">
          <span>${col.dia}</span>
          <span>${col.horasDia}</span>
        </div>
        ${col.sesiones
          .map(
            (s) => `
          <div class="session-box">
            <div class="time">${s.horario}</div>
            <div class="stitle">${s.fullTitle || s.title}</div>
            <div class="meta"><span class="ficha">${s.ficha}</span><br/>${s.ambiente} (${s.torre})</div>
            <div class="status">${s.estado}</div>
          </div>
        `
          )
          .join('')}
      </div>`
    ).join('');

    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>Malla Horaria Docente - NovedadSoft</title>
          <style>
            @page { size: landscape; margin: 16mm; }
            body { font-family: 'Segoe UI', Arial, sans-serif; color: #0F172A; padding: 20px; }
            .header { border-bottom: 3px solid #39A900; padding-bottom: 12px; margin-bottom: 18px; display: flex; justify-content: space-between; align-items: center; }
            .grid-week { display: grid; grid-template-columns: repeat(5, 1fr); gap: 12px; }
            .day-col { border: 1px solid #E2E8F0; border-radius: 8px; padding: 10px; }
            .day-head { display: flex; justify-content: space-between; font-size: 11px; font-weight: 700; border-bottom: 1px solid #E2E8F0; padding-bottom: 6px; margin-bottom: 10px; }
            .day-head.today { color: #065F46; border-bottom-color: #39A900; }
            .session-box { background: #F8FAFC; border: 1px solid #CBD5E1; border-radius: 8px; padding: 10px; }
            .time { font-size: 11px; font-weight: 700; color: #226D00; margin-bottom: 6px; }
            .stitle { font-size: 12px; font-weight: 700; margin-bottom: 8px; }
            .meta { font-size: 10px; color: #475569; }
            .ficha { font-weight: 700; color: #1D4ED8; }
            .status { margin-top: 8px; display: inline-block; font-size: 10px; background: #E2E8F0; padding: 2px 6px; border-radius: 4px; }
          </style>
        </head>
        <body>
          <div class="header">
            <div>
              <h1 style="font-size:20px;margin:0;">SENA CIDE Soacha • Programación Académica Docente</h1>
              <p style="font-size:12px;color:#64748B;margin:4px 0 0;">Instructor: Ing. Carlos Mendoza R. • Área: ADSO / Redes • Trimestre IV - 2026</p>
            </div>
            <div style="text-align:right;font-size:11px;"><strong>Semana 43:</strong> 19 - 23 Oct 2026<br/><strong>Carga Lectiva:</strong> 32h / semana</div>
          </div>
          <div class="grid-week">${columnasHTML}</div>
        </body>
      </html>
    `);
    printWindow.document.close();
    printWindow.focus();
    setTimeout(() => printWindow.print(), 300);
  };

  const validateAndSetFile = (file) => {
    if (!file) return;
    const ext = file.name.split('.').pop().toLowerCase();
    if (!['pdf', 'xlsx', 'xls', 'csv'].includes(ext)) {
      showAlert?.({
        title: 'Formato no permitido',
        message: 'Selecciona un archivo PDF o Excel (.xlsx, .xls, .csv).',
        type: 'warning',
      });
      return;
    }
    setSelectedFile(file);
  };

  const handleConfirmUpload = async (e) => {
    e.preventDefault();
    if (!selectedFile) {
      showAlert?.({
        title: 'Archivo requerido',
        message: 'Selecciona primero el archivo de tu programación académica.',
        type: 'warning',
      });
      return;
    }

    setIsUploadModalOpen(false);
    setSelectedFile(null);
    setUploadedScheduleInfo({
      fileName: selectedFile.name,
      trimestre: trimestreUpload,
      fechaCarga: new Date().toLocaleString('es-CO', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      }),
    });
    showAlert?.({
      title: 'Horario Sincronizado',
      message: `El archivo "${selectedFile.name}" fue cargado para ${trimestreUpload}.`,
      type: 'success',
    });
  };

  // Estado de permiso: 403 significa que el instructor no puede ver mallas/ambientes
  const sinPermiso = errorMessage && (errorMessage.includes('403') || errorMessage.includes('permiso'));

  if (isLoading) {
    return (
      <div className="horario-body-container" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '60vh', color: '#64748B' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '14px' }}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ animation: 'spin 1s linear infinite' }}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <span>Cargando malla horaria...</span>
        </div>
      </div>
    );
  }

  if (errorMessage && mallas.length === 0 && Object.keys(ambientesMap).length === 0) {
    return (
      <div className="horario-body-container" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '60vh', textAlign: 'center', padding: '24px' }}>
        <div style={{ fontSize: '48px', marginBottom: '16px' }}>⚠️</div>
        <h2 style={{ color: '#0F172A', marginBottom: '8px' }}>No se pudo cargar la malla horaria</h2>
        <p style={{ color: '#64748B', maxWidth: '400px', margin: '0 auto 16px' }}>
          {sinPermiso
            ? 'Tu rol no tiene permiso para consultar las mallas horarias ni los ambientes. Esta funcionalidad está disponible para Coordinación y Soporte Técnico.'
            : errorMessage}
        </p>
        <Button variant="primary" onClick={() => navigate('/instructor/reportar-novedad')} style={{ marginTop: '8px' }}>
          <span>Ir a Reportar Novedad</span>
        </Button>
      </div>
    );
  }

  const cargaTotal = mallas.reduce((acc, m) => {
    const [hi] = m.hora_inicio.split(':').map(Number);
    const [hf] = m.hora_fin.split(':').map(Number);
    return acc + Math.max(0, hf - hi);
  }, 0);

  return (
    <div className="horario-body-container">
      {uploadedScheduleInfo && (
        <div className="horario-sync-banner">
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span className="status-green-dot" />
            <span>
              Archivo cargado: <strong>{uploadedScheduleInfo.fileName}</strong> ({uploadedScheduleInfo.trimestre}) • {uploadedScheduleInfo.fechaCarga}
            </span>
          </div>
          <button
            type="button"
            onClick={() => setUploadedScheduleInfo(null)}
            style={{ background: 'none', border: 'none', color: '#065F46', cursor: 'pointer' }}
            aria-label="Cerrar aviso"
          >
            <X size={16} />
          </button>
        </div>
      )}

      {/* Header principal y carga lectiva */}
      <div className="horario-header-card">
        <div>
          <div className="header-title-badge">
            <span className="status-green-dot" />
            <span>Trimestre IV - 2026</span>
          </div>
          <h1 className="horario-main-title">Mi Malla Horaria</h1>
          <p className="horario-main-subtitle">Programación académica docente • Sede Soacha</p>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <div className="carga-lectiva-box">
            <span style={{ fontSize: '16px', fontWeight: '700', color: '#0F172A' }}>{cargaTotal}h</span>
            <span style={{ fontSize: '12px', color: '#64748B' }}>/ semana</span>
            <div style={{ width: '1px', height: '16px', backgroundColor: '#E2E8F0' }} />
            <span style={{ fontSize: '12px', fontWeight: '600', color: '#047857', backgroundColor: '#ECFDF5', padding: '2px 8px', borderRadius: '4px' }}>
              {mallas.length > 0 ? 'Datos del backend' : 'Sin sesiones'}
            </span>
          </div>

          <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
            <Button variant="secondary" className="btn-outline-action" onClick={handleExportHorarioPDF}>
              <FileText size={14} />
              <span>PDF</span>
            </Button>

            <Button variant="primary" className="btn-green-action" onClick={() => setIsUploadModalOpen(true)}>
              <Upload size={14} />
              <span>Subir Horario</span>
            </Button>
          </div>
        </div>
      </div>

      {/* Filtros y navegador de semana */}
      <div className="horario-controls-bar">
        <div className="control-grid-item">
          <select className="select-custom-pill" defaultValue="t4">
            <option value="t4">Trimestre IV - 2026 (Actual)</option>
            <option value="t3">Trimestre III - 2026</option>
          </select>
        </div>

        <div className="control-grid-item">
          <select className="select-custom-pill" defaultValue="todas">
            <option value="todas">Jornada: Todas las franjas</option>
            <option value="manana">Jornada Mañana</option>
            <option value="tarde">Jornada Tarde</option>
          </select>
        </div>

        <div className="control-grid-item">
          <div className="week-navigator-box">
            <button type="button" className="nav-arrow-btn" aria-label="Semana anterior">
              <ChevronLeft size={16} />
            </button>
            <span className="week-navigator-text">Semana 43: 19 - 23 Oct</span>
            <button type="button" className="nav-arrow-btn" aria-label="Semana siguiente">
              <ChevronRight size={16} />
            </button>
          </div>
        </div>
      </div>

      {/* Grid semanal */}
      <div className="horario-grid-week">
        {columnasSemanales.map((columna) => (
          <div className="day-column-container" key={columna.dia}>
            <div className={`day-header-pill ${columna.isToday ? 'today-highlight' : ''}`}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <span style={{ fontSize: '11px', fontWeight: '700', color: columna.isToday ? '#065F46' : '#64748B' }}>
                  {columna.dia}
                </span>
                {columna.isToday && (
                  <span style={{ fontSize: '9px', fontWeight: '700', color: '#FFFFFF', backgroundColor: '#39A900', padding: '2px 6px', borderRadius: '4px' }}>
                    HOY
                  </span>
                )}
              </div>
              <span style={{ fontSize: '11px', fontWeight: columna.isToday ? '600' : '400', color: columna.isToday ? '#065F46' : '#64748B', backgroundColor: columna.isToday ? 'transparent' : '#F8FAFC', padding: '2px 8px', borderRadius: '4px' }}>
                {columna.horasDia}
              </span>
            </div>

            {columna.sesiones.map((sesion) => {
              const badge = BADGE_ESTADO[sesion.estado] || BADGE_ESTADO.Programado;
              const [inicio, fin] = sesion.horario.split(' - ');
              const activa = sesion.estado === 'En Curso';

              return (
                <div
                  key={`${columna.dia}-${sesion.id}`}
                  className={`session-card-clean ${activa ? 'in-progress' : ''}`}
                  onClick={() => setSelectedSession(sesion)}
                >
                  {activa && <div className="corner-active-indicator" />}
                  <div>
                    <div className="session-card-footer" style={{ borderTop: 'none', paddingBottom: '8px' }}>
                      <span className={`session-card-time ${activa ? 'active-time' : ''}`}>
                        {inicio} -<br />{fin}
                      </span>
                      <span style={{ fontSize: '10px', fontWeight: activa ? '700' : '400', backgroundColor: badge.bg, color: badge.color, padding: '2px 6px', borderRadius: badge.rounded ? '9999px' : '4px' }}>
                        {badge.label}
                      </span>
                    </div>
                    <h4 className="session-card-title">{sesion.title}</h4>
                  </div>

                  <div className="session-card-footer">
                    <span className={activa ? 'ficha-tag-green' : 'ficha-tag-blue'}>{sesion.ficha}</span>
                    <span className="location-text" style={activa ? { fontWeight: '600', color: '#475569' } : {}}>
                      {sesion.ambiente}<br />({sesion.torre.split('•')[0].trim()})
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        ))}
      </div>

      {/* Leyenda */}
      <div className="legend-footer-banner">
        <div style={{ display: 'flex', gap: '16px', alignItems: 'center', flexWrap: 'wrap' }}>
          <span style={{ fontSize: '10px', fontWeight: '700', color: '#94A3B8' }}>ESTADOS:</span>
          <div className="legend-item"><span className="status-green-dot" /><span>En Curso</span></div>
          <div className="legend-item"><span style={{ width: '8px', height: '8px', backgroundColor: '#0EA5E9', borderRadius: '50%' }} /><span>Programado</span></div>
          <div className="legend-item"><span style={{ width: '8px', height: '8px', backgroundColor: '#CBD5E1', borderRadius: '50%' }} /><span>Completado</span></div>
        </div>
        <div style={{ fontSize: '11px', color: '#94A3B8' }}>Validado por Coordinación CIDE • Res. 2026-08</div>
      </div>

      {/* Drawer detalle de sesión */}
      {selectedSession && (
        <div className="session-drawer-overlay" onClick={closeDrawer}>
          <div className="session-drawer-panel" onClick={(e) => e.stopPropagation()}>
            <div className="drawer-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <div style={{ width: '32px', height: '32px', backgroundColor: '#D1FAE5', borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#39A900' }}>
                  <Calendar size={16} />
                </div>
                <div>
                  <h3 style={{ fontSize: '14px', fontWeight: '700', color: '#0F172A', margin: 0 }}>Detalle de Sesión Formativa</h3>
                  <span style={{ fontSize: '10px', color: '#065F46', backgroundColor: '#D1FAE5', padding: '2px 8px', borderRadius: '4px', fontWeight: '600' }}>
                    {selectedSession.estado}
                  </span>
                </div>
              </div>
              <button type="button" className="drawer-close-btn" onClick={closeDrawer} aria-label="Cerrar detalle">
                <X size={16} />
              </button>
            </div>

            <div className="drawer-body">
              <div>
                <span style={{ fontSize: '11px', color: '#94A3B8', fontWeight: '600', textTransform: 'uppercase' }}>COMPETENCIA / MÓDULO</span>
                <h2 style={{ fontSize: '16px', fontWeight: '700', color: '#0F172A', margin: '4px 0 8px' }}>
                  {selectedSession.fullTitle || selectedSession.title}
                </h2>
                <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                  <span className="ficha-tag-green">{selectedSession.ficha}</span>
                  <span style={{ fontSize: '12px', color: '#475569' }}>Tecnólogo ADSO</span>
                </div>
              </div>

              <div style={{ padding: '14px', backgroundColor: '#F8FAFC', borderRadius: '12px', border: '1px solid rgba(226, 232, 240, 0.80)', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div>
                  <span style={{ fontSize: '11px', color: '#94A3B8' }}>Horario de Asignación</span>
                  <p style={{ fontSize: '12px', fontWeight: '700', color: '#1E293B', margin: '2px 0 0' }}>{selectedSession.horario}</p>
                </div>
                <div>
                  <span style={{ fontSize: '11px', color: '#94A3B8' }}>Ambiente / Sede</span>
                  <p style={{ fontSize: '12px', fontWeight: '700', color: '#1E293B', margin: '2px 0 0' }}>{selectedSession.ambiente}</p>
                  <span style={{ fontSize: '10px', color: '#64748B' }}>{selectedSession.torre}</span>
                </div>
              </div>

              <div style={{ padding: '14px', borderRadius: '12px', border: '1px solid rgba(226, 232, 240, 0.80)', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: '12px', fontWeight: '600', color: '#1E293B' }}>Aprendices Convocados</span>
                  <span style={{ fontSize: '11px', fontWeight: '700', color: '#047857', backgroundColor: '#ECFDF5', padding: '2px 8px', borderRadius: '4px' }}>
                    {selectedSession.aprendices_convocados !== undefined ? selectedSession.aprendices_convocados : '30 / 32 Asistieron'}
                  </span>
                </div>
                <div style={{ height: '6px', backgroundColor: '#F1F5F9', borderRadius: '9999px', overflow: 'hidden' }}>
                  <div style={{ width: '92%', height: '100%', backgroundColor: '#39A900' }} />
                </div>
              </div>
            </div>

            <div className="drawer-footer-actions">
              <Button
                variant="primary"
                className="btn-green-action"
                style={{ width: '100%', justifyContent: 'center', padding: '10px', fontWeight: '600' }}
                onClick={() => irConSesion('/instructor/verificar-ambiente')}
              >
                <CheckCircle size={16} />
                <span>Verificar Ambiente / Checklist</span>
              </Button>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                <Button
                  variant="secondary"
                  className="btn-outline-action"
                  style={{ justifyContent: 'center', fontWeight: '600' }}
                  onClick={() => irConSesion('/instructor/consulta-materiales')}
                >
                  <Package size={14} />
                  <span>Inventario Aula</span>
                </Button>

                <Button
                  variant="danger"
                  className="btn-novedad-drawer"
                  onClick={() => irConSesion('/instructor/reportar-novedad')}
                >
                  <AlertTriangle size={14} />
                  <span>Reportar Novedad</span>
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal subir horario */}
      {isUploadModalOpen && (
        <div className="upload-modal-overlay" onClick={() => setIsUploadModalOpen(false)}>
          <div className="upload-modal-card" onClick={(e) => e.stopPropagation()}>
            <div style={{ padding: '18px 20px', borderBottom: '1px solid #F1F5F9', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <h3 style={{ fontSize: '16px', fontWeight: '700', color: '#0F172A', margin: 0 }}>Cargar Programación Horaria</h3>
                <p style={{ fontSize: '12px', color: '#64748B', margin: '2px 0 0' }}>Sube el archivo oficial emitido por Coordinación Académica</p>
              </div>
              <button type="button" className="drawer-close-btn" onClick={() => setIsUploadModalOpen(false)} aria-label="Cerrar modal">
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleConfirmUpload} style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div>
                <label style={{ fontSize: '12px', fontWeight: '600', color: '#334155', display: 'block', marginBottom: '6px' }}>Periodo Académico</label>
                <select className="select-custom-pill" value={trimestreUpload} onChange={(e) => setTrimestreUpload(e.target.value)}>
                  <option value="Trimestre IV - 2026">Trimestre IV - 2026</option>
                  <option value="Trimestre I - 2027">Trimestre I - 2027</option>
                </select>
              </div>

              <div>
                <label style={{ fontSize: '12px', fontWeight: '600', color: '#334155', display: 'block', marginBottom: '6px' }}>Archivo de Horario (PDF o Excel)</label>
                <input ref={fileInputRef} type="file" accept=".pdf,.xlsx,.xls,.csv" onChange={(e) => validateAndSetFile(e.target.files[0])} style={{ display: 'none' }} />

                {!selectedFile ? (
                  <div
                    className={`upload-dropzone-area ${isDragging ? 'drag-over' : ''}`}
                    onClick={() => fileInputRef.current?.click()}
                    onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
                    onDragLeave={() => setIsDragging(false)}
                    onDrop={(e) => { e.preventDefault(); setIsDragging(false); validateAndSetFile(e.dataTransfer.files[0]); }}
                  >
                    <div style={{ width: '40px', height: '40px', borderRadius: '10px', backgroundColor: '#ECFDF5', color: '#39A900', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <Upload size={20} />
                    </div>
                    <div style={{ fontSize: '13px', fontWeight: '600', color: '#0F172A' }}>Haz clic para seleccionar o arrastra tu archivo aquí</div>
                    <div style={{ fontSize: '11px', color: '#64748B' }}>Formatos soportados: PDF, XLSX, XLS, CSV (Máx. 10 MB)</div>
                  </div>
                ) : (
                  <div className="uploaded-file-pill">
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontSize: '13px', fontWeight: '600', color: '#065F46', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{selectedFile.name}</div>
                      <div style={{ fontSize: '11px', color: '#047857' }}>{(selectedFile.size / 1024).toFixed(1)} KB • Listo para sincronizar</div>
                    </div>
                    <button type="button" onClick={() => setSelectedFile(null)} style={{ background: '#FFFFFF', border: '1px solid #A7F3D0', borderRadius: '6px', padding: '4px 8px', fontSize: '11px', fontWeight: '600', color: '#065F46', cursor: 'pointer' }}>
                      Cambiar
                    </button>
                  </div>
                )}
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '4px' }}>
                <Button variant="secondary" className="btn-outline-action" onClick={() => { setIsUploadModalOpen(false); setSelectedFile(null); }}>
                  Cancelar
                </Button>
                <Button variant="primary" type="submit" className="btn-green-action">
                  Cargar y Sincronizar Horario
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default MiHorario;
