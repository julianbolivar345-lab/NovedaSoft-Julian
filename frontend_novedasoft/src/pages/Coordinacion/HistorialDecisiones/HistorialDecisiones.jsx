import React, { useState, useRef, useCallback, useEffect, useMemo } from 'react';
import {
  Clock,
  Download,
  Search,
  ChevronLeft,
  ChevronRight,
  X,
} from 'lucide-react';
import { useAlert } from '../../../context/AlertContext/AlertContext';
import Button from '../../../components/Button/Button';
import {
  usePagination,
  useFilterAndSearch,
  useKeyboardShortcuts,
} from '../../../hooks';
import { descargarCSV, exportarPDFVentana } from '../../../utils/exportUtils';
import {
  PageHeader,
  StatusBadge,
  PaginationControls,
  EmptyState,
} from '../../../components/common';
import coordinacionService from '../../../services/coordinacionService';
import { api } from '../../../services/api';
import './HistorialDecisiones.css';

const ITEMS_POR_PAGINA = 4;

const ESTADO_BACKEND_A_UI = {
  resuelto: 'APROBADA',
  cerrado: 'APROBADA',
  en_proceso: 'REASIGNADO',
  reportado: 'REGISTRADA',
};

const CATEGORIA_BACKEND_A_UI = {
  resuelto: 'aprobadas',
  cerrado: 'aprobadas',
  en_proceso: 'reasignaciones',
  reportado: 'aprobadas',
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

export function HistorialDecisiones() {
  const { showAlert } = useAlert() || {};
  const [decisiones, setDecisiones] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');
  const [actaSeleccionada, setActaSeleccionada] = useState(null);
  const searchInputRef = useRef(null);

  const cargarDecisiones = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage('');
    try {
      const [histData, repData, ambData, userData] = await Promise.all([
        coordinacionService.getHistorialNovedad(),
        coordinacionService.getReporteNovedad ? null : null,
        coordinacionService.getAmbientes(),
        api.get('/usuarios/'),
      ]);

      // Cargar reportes directamente con api (para obtener ambiente, elemento, placa)
      const reportesRaw = await api.get('/reportes-novedad/?page_size=100');
      const reportesList = Array.isArray(reportesRaw) ? reportesRaw : reportesRaw.results || [];
      const reportesMap = {};
      reportesList.forEach((r) => { reportesMap[r.id] = r; });

      const ambientesRaw = await api.get('/ambientes/?page_size=100');
      const ambientesList = Array.isArray(ambientesRaw) ? ambientesRaw : ambientesRaw.results || [];
      const ambientesMap = {};
      ambientesList.forEach((a) => { ambientesMap[a.id] = a; });

      const usuariosRaw = await api.get('/usuarios/?page_size=100');
      const usuariosList = Array.isArray(usuariosRaw) ? usuariosRaw : usuariosRaw.results || [];
      const usuariosMap = {};
      usuariosList.forEach((u) => { usuariosMap[u.id] = u; });

      const historialList = Array.isArray(histData) ? histData : histData.results || [];

      const mapeadas = historialList.map((h) => {
        const reporte = reportesMap[h.novedad] || {};
        const ambiente = ambientesMap[reporte.ambiente] || {};
        const usuario = usuariosMap[h.usuario] || {};
        const estadoUI = ESTADO_BACKEND_A_UI[h.estado_nuevo] || 'REGISTRADA';
        const categoriaUI = CATEGORIA_BACKEND_A_UI[h.estado_nuevo] || 'aprobadas';

        return {
          id: reporte.radicado || `NOV-${reporte.id}`,
          fecha: fechaLegible(h.fecha_cambio),
          ambiente: `${ambiente.codigo || 'Amb'} - ${ambiente.nombre || ''}`.replace(/ - $/, '') || '—',
          ficha: reporte.ficha || '—',
          elemento: reporte.elemento_afectado || '—',
          placa: reporte.placa_serial || '—',
          decision: h.comentario || `Cambio de estado a ${estadoUI}`,
          subdetalle: usuario.email || usuario.username || 'Sistema',
          estado: estadoUI,
          categoria: categoriaUI,
          novedadId: reporte.id,
        };
      });

      setDecisiones(mapeadas);
    } catch (err) {
      setErrorMessage(err?.message || 'No se pudo cargar el historial de decisiones.');
      setDecisiones([]);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    cargarDecisiones();
  }, [cargarDecisiones]);

  useKeyboardShortcuts({
    onFocusSearch: () => searchInputRef.current?.focus(),
    onClose: () => setActaSeleccionada(null),
  });

  const {
    busqueda,
    setBusqueda,
    filtroActivo,
    setFiltroActivo,
    contadores,
    datosFiltrados,
    limpiarFiltros,
  } = useFilterAndSearch({
    data: decisiones,
    searchFields: ['id', 'placa', 'elemento', 'ambiente', 'decision', 'subdetalle'],
    filterKey: 'categoria',
    filterValue: 'todas',
  });

  const {
    paginaActual,
    totalPaginas,
    itemsPaginados,
    paginaAnterior,
    paginaSiguiente,
    irAPagina,
  } = usePagination({
    data: datosFiltrados,
    itemsPerPage: ITEMS_POR_PAGINA,
    resetDeps: [filtroActivo, busqueda],
  });

  const handleExportarPDF = () => {
    const fechaGeneracion = new Date().toLocaleString('es-CO', {
      dateStyle: 'medium',
      timeStyle: 'short',
    });

    const filasHTML = datosFiltrados
      .map(
        (item) => `
        <tr>
          <td><strong>#${item.id}</strong><br/><small>${item.fecha}</small></td>
          <td>${item.ambiente}<br/><small>${item.ficha}</small></td>
          <td>${item.elemento}<br/><span class="placa">${item.placa}</span></td>
          <td>${item.decision}<br/><small>${item.subdetalle}</small></td>
          <td><span class="estado ${item.estado.toLowerCase()}">${item.estado}</span></td>
        </tr>`
      )
      .join('');

    const htmlContent = `
      <!DOCTYPE html>
      <html lang="es">
      <head>
        <meta charset="UTF-8" />
        <title>Bitácora de Decisiones - NovedadSoft</title>
        <style>
          body { font-family: Arial, sans-serif; color: #0f172a; padding: 32px; }
          .header { display: flex; justify-content: space-between; align-items: center; border-bottom: 2px solid #39a900; padding-bottom: 14px; margin-bottom: 20px; }
          .header h1 { margin: 0; font-size: 20px; }
          .header p { margin: 4px 0 0; font-size: 12px; color: #475569; }
          .meta { font-size: 11px; color: #475569; text-align: right; }
          table { width: 100%; border-collapse: collapse; font-size: 12px; }
          th { background: #f1f5f9; color: #334155; text-align: left; padding: 10px; border: 1px solid #cbd5e1; font-size: 10px; text-transform: uppercase; }
          td { padding: 10px; border: 1px solid #cbd5e1; vertical-align: top; }
          small { color: #64748b; }
          .placa { font-family: monospace; font-weight: bold; background: #f0fdf4; color: #226d00; padding: 2px 5px; border-radius: 3px; font-size: 11px; }
          .estado { font-weight: bold; font-size: 10px; padding: 3px 7px; border-radius: 10px; }
          .aprobada { background: #dcfce7; color: #166534; }
          .reasignado { background: #e0f2fe; color: #075985; }
          .rechazada { background: #fee2e2; color: #991b1b; }
          .registrada { background: #fef3c7; color: #92400e; }
          .footer { margin-top: 28px; font-size: 11px; color: #64748b; display: flex; justify-content: space-between; }
          @media print { @page { margin: 12mm; } }
        </style>
      </head>
      <body>
        <div class="header">
          <div>
            <h1>NovedadSoft — Bitácora Oficial de Decisiones</h1>
            <p>SENA Centro Industrial y de Desarrollo Empresarial (CIDE) • Soacha</p>
          </div>
          <div class="meta">
            <div><strong>Generado:</strong> ${fechaGeneracion}</div>
            <div><strong>Filtro aplicado:</strong> ${filtroActivo.toUpperCase()} (${datosFiltrados.length} registros)</div>
          </div>
        </div>
        <table>
          <thead>
            <tr>
              <th>Radicado / Fecha</th>
              <th>Ambiente / Ficha</th>
              <th>Elemento / Placa SENA</th>
              <th>Decisión Emitida</th>
              <th>Estado</th>
            </tr>
          </thead>
          <tbody>${filasHTML}</tbody>
        </table>
        <div class="footer">
          <span>Emitido por: Coordinación Académica (SENA CIDE Soacha)</span>
          <span>Documento generado desde NovedadSoft</span>
        </div>
        <script>window.onload = function() { window.print(); };</script>
      </body>
      </html>
    `;

    exportarPDFVentana({
      title: 'Bitácora de Decisiones - NovedadSoft',
      htmlContent,
      onPrint: true,
    });

    showAlert?.({
      title: 'Bitácora Lista',
      message: 'Vista de exportación PDF lista para guardar.',
      type: 'success',
    });
  };

  const handleExportarExcel = () => {
    const encabezados = [
      'Radicado',
      'Fecha',
      'Ambiente',
      'Ficha',
      'Elemento',
      'Placa SENA',
      'Decision',
      'Detalle',
      'Estado',
    ];
    const filas = datosFiltrados.map((d) => [
      d.id,
      `"${d.fecha}"`,
      `"${d.ambiente}"`,
      `"${d.ficha}"`,
      `"${d.elemento}"`,
      d.placa,
      `"${d.decision}"`,
      `"${d.subdetalle}"`,
      d.estado,
    ]);

    descargarCSV({
      filename: `Bitacora_Decisiones_${new Date().toISOString().slice(0, 10)}.csv`,
      headers: encabezados,
      rows: filas,
    });

    showAlert?.({
      title: 'Descarga Completada',
      message: 'Archivo Excel (.csv) descargado correctamente.',
      type: 'success',
    });
  };

  const handleDescargarActaPDF = (acta) => {
    const ventanaActa = window.open('', '_blank', 'width=800,height=900');
    if (!ventanaActa) return;

    ventanaActa.document.write(`
      <!DOCTYPE html>
      <html lang="es">
      <head>
        <meta charset="UTF-8" />
        <title>Acta ${acta.id} - NovedadSoft</title>
        <style>
          body { font-family: Arial, sans-serif; color: #0f172a; padding: 48px; line-height: 1.6; }
          .top { border-bottom: 3px solid #39a900; padding-bottom: 16px; margin-bottom: 24px; }
          .top h2 { margin: 0; color: #226d00; }
          .box { background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 8px; padding: 20px; margin: 20px 0; }
          .firma { margin-top: 64px; border-top: 1px solid #0f172a; width: 280px; padding-top: 8px; font-size: 13px; }
        </style>
      </head>
      <body>
        <div class="top">
          <h2>ACTA OFICIAL DE RESOLUCIÓN — #${acta.id}</h2>
          <p>Servicio Nacional de Aprendizaje SENA • CIDE Soacha</p>
        </div>
        <p><strong>Fecha de emisión:</strong> ${acta.fecha}</p>
        <p><strong>Estado de resolución:</strong> ${acta.estado}</p>
        <div class="box">
          <p><strong>Ambiente y Ficha:</strong> ${acta.ambiente} (${acta.ficha})</p>
          <p><strong>Activo / Elemento:</strong> ${acta.elemento} — Placa <strong>${acta.placa}</strong></p>
          <p><strong>Decisión Emitida:</strong> ${acta.decision}</p>
          <p><strong>Soporte Técnico:</strong> ${acta.subdetalle}</p>
        </div>
        <div class="firma">
          <strong>Coordinación Académica</strong><br/>
          SENA CIDE Soacha
        </div>
        <script>window.onload = function() { window.print(); };</script>
      </body>
      </html>
    `);
    ventanaActa.document.close();
  };

  const indiceInicio = datosFiltrados.length === 0 ? 0 : (paginaActual - 1) * ITEMS_POR_PAGINA + 1;
  const indiceFin = Math.min(paginaActual * ITEMS_POR_PAGINA, datosFiltrados.length);
  const resumenTexto = datosFiltrados.length === 0
    ? '0 de 0 decisiones emitidas'
    : `Mostrando ${indiceInicio} - ${indiceFin} de ${datosFiltrados.length} decisiones emitidas`;

  const filterItems = [
    { key: 'todas', label: 'Todas', count: contadores.todas },
    { key: 'aprobadas', label: 'Aprobadas', count: contadores.aprobadas },
    { key: 'reasignaciones', label: 'Reasignaciones', count: contadores.reasignaciones },
    { key: 'rechazadas', label: 'Rechazadas', count: contadores.rechazadas },
  ];

  const renderStatusBadge = (estado) => {
    const variantMap = {
      APROBADA: 'success',
      REASIGNADO: 'info',
      RECHAZADA: 'danger',
      REGISTRADA: 'default',
    };
    return (
      <StatusBadge
        estado={estado}
        variant={variantMap[estado] || 'default'}
        showDot
      />
    );
  };

  if (isLoading && decisiones.length === 0) {
    return (
      <div className="nsw-container" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '60vh', color: '#64748B' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '14px' }}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ animation: 'spin 1s linear infinite' }}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <span>Cargando historial de decisiones...</span>
        </div>
      </div>
    );
  }

  if (errorMessage && decisiones.length === 0) {
    return (
      <div className="nsw-container" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '60vh', textAlign: 'center', padding: '24px' }}>
        <div style={{ fontSize: '48px', marginBottom: '16px' }}>⚠️</div>
        <h2 style={{ color: '#0F172A', marginBottom: '8px' }}>No se pudo cargar el historial</h2>
        <p style={{ color: '#64748B', maxWidth: '400px', margin: '0 auto 16px' }}>{errorMessage}</p>
      </div>
    );
  }

  return (
    <div className="nsw-container">
      <PageHeader
        modulo="COORDINACIÓN ACADÉMICA • CIDE SOACHA"
        title="Historial de Decisiones"
        subtitle="Consulta las decisiones emitidas y sus actas de respaldo."
        actions={
          <div className="nsw-export-group">
            <Button variant="secondary" onClick={handleExportarExcel}>
              <Download size={15} color="#3C627F" />
              <span>Exportar Excel</span>
            </Button>
            <Button variant="primary" onClick={handleExportarPDF}>
              <Download size={15} />
              <span>Exportar PDF</span>
            </Button>
          </div>
        }
      />

      <div className="nsw-toolbar">
        <div className="nsw-search-box">
          <Search size={16} className="nsw-search-icon" />
          <input
            ref={searchInputRef}
            type="text"
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            placeholder="Buscar por radicado, instructor, placa o equipo..."
          />
          {busqueda ? (
            <button type="button" className="nsw-clear-btn" onClick={() => setBusqueda('')}>
              <X size={14} />
            </button>
          ) : (
            <kbd className="nsw-kbd hide-mobile">Ctrl + K</kbd>
          )}
        </div>

        <div className="nsw-filter-tabs">
          {filterItems.map((item) => {
            const isActive = item.key === filtroActivo;
            return (
              <button
                key={item.key}
                type="button"
                className={`nsw-tab ${isActive ? 'active' : ''}`}
                onClick={() => setFiltroActivo(item.key)}
              >
                {item.label} ({item.count})
              </button>
            );
          })}
        </div>
      </div>

      <div className="nsw-card-table">
        <div className="nsw-table-responsive">
          <table className="nsw-table">
            <thead>
              <tr>
                <th>RADICADO / FECHA</th>
                <th>AMBIENTE / FICHA</th>
                <th>ELEMENTO / PLACA SENA</th>
                <th>DECISIÓN EMITIDA</th>
                <th>ESTADO</th>
                <th className="text-right">ACCIONES</th>
              </tr>
            </thead>
            <tbody>
              {itemsPaginados.length > 0 ? (
                itemsPaginados.map((item) => (
                  <tr key={item.id}>
                    <td data-label="Radicado / Fecha">
                      <div>
                        <div className="nsw-mono-id">#{item.id}</div>
                        <div className="nsw-date-row">
                          <Clock size={12} />
                          <span>{item.fecha}</span>
                        </div>
                      </div>
                    </td>

                    <td data-label="Ambiente / Ficha">
                      <div>
                        <div className="nsw-amb-title">{item.ambiente}</div>
                        <div className="nsw-amb-sub">{item.ficha}</div>
                      </div>
                    </td>

                    <td data-label="Elemento / Placa">
                      <div>
                        <div className="nsw-item-name">{item.elemento}</div>
                        <span className={`nsw-placa-badge ${item.estado.toLowerCase()}`}>
                          {item.placa}
                        </span>
                      </div>
                    </td>

                    <td data-label="Decisión Emitida">
                      <div>
                        <div className="nsw-decision-text">{item.decision}</div>
                        <div className="nsw-decision-sub">{item.subdetalle}</div>
                      </div>
                    </td>

                    <td data-label="Estado">
                      <span className={`nsw-status-badge ${item.estado.toLowerCase()}`}>
                        <span className="dot" />
                        {item.estado}
                      </span>
                    </td>

                    <td data-label="Acciones" className="text-right">
                      <Button
                        variant="primary"
                        className="nsw-btn-full-mobile"
                        onClick={() => setActaSeleccionada(item)}
                      >
                        <span>Ver Acta</span>
                        <ChevronRight size={14} />
                      </Button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="6" className="nsw-empty-state">
                    <EmptyState
                      message={`No se encontraron decisiones que coincidan con "${busqueda}".`}
                      onReset={limpiarFiltros}
                      resetLabel="Mostrar todas las decisiones"
                    />
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="nsw-pagination-footer">
          <p className="nsw-pagination-info">{resumenTexto}</p>

          <div className="nsw-pagination-controls">
            <button
              type="button"
              className="nsw-page-btn"
              disabled={paginaActual === 1}
              onClick={paginaAnterior}
              aria-label="Página anterior"
            >
              <ChevronLeft size={14} />
            </button>

            {Array.from({ length: totalPaginas }, (_, i) => i + 1).map((num) => (
              <button
                key={num}
                type="button"
                className={`nsw-page-btn ${paginaActual === num ? 'active' : ''}`}
                onClick={() => irAPagina(num)}
              >
                {num}
              </button>
            ))}

            <button
              type="button"
              className="nsw-page-btn"
              disabled={paginaActual === totalPaginas}
              onClick={paginaSiguiente}
              aria-label="Página siguiente"
            >
              <ChevronRight size={14} />
            </button>
          </div>
        </div>
      </div>

      {actaSeleccionada && (
        <div className="nsw-modal-backdrop" onClick={() => setActaSeleccionada(null)}>
          <div className="nsw-modal" onClick={(e) => e.stopPropagation()}>
            <div className="nsw-modal-header">
              <div>
                <span className="nsw-mono-id">#{actaSeleccionada.id}</span>
                <h3>Acta de Respaldo Oficial</h3>
              </div>
              <button
                type="button"
                className="nsw-icon-btn"
                onClick={() => setActaSeleccionada(null)}
              >
                <X size={18} />
              </button>
            </div>

            <div className="nsw-modal-body">
              <p>
                <strong>Ambiente / Ficha:</strong> {actaSeleccionada.ambiente} (
                {actaSeleccionada.ficha})
              </p>
              <p>
                <strong>Activo Implicado:</strong> {actaSeleccionada.elemento} — Placa{' '}
                <code>{actaSeleccionada.placa}</code>
              </p>
              <p>
                <strong>Resolución:</strong> {actaSeleccionada.decision}
              </p>
              <p>
                <strong>Soporte:</strong> {actaSeleccionada.subdetalle}
              </p>
              <p>
                <strong>Emitido por:</strong> Coordinación Académica (SENA CIDE Soacha)
              </p>
            </div>

            <div className="nsw-modal-footer">
              <Button variant="secondary" onClick={() => setActaSeleccionada(null)}>
                Cerrar
              </Button>
              <Button variant="primary" onClick={() => handleDescargarActaPDF(actaSeleccionada)}>
                <Download size={14} />
                <span>Descargar PDF Firmado</span>
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default HistorialDecisiones;
