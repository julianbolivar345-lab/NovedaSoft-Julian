import React from 'react';
import Button from '../Button/Button';
import EmptyState from './EmptyState';

export const DataTable = ({
  columns = [],
  data = [],
  emptyMessage = 'No se encontraron registros.',
  onResetFilters,
  hasFilters = false,
  pagination = null,
  rowActions,
  className = '',
}) => {
  const renderEmptyState = () => (
    <EmptyState message={emptyMessage} onReset={onResetFilters} resetLabel={hasFilters ? 'Mostrar todos los registros' : undefined} />
  );

  return (
    <section className={`data-table-card ${className}`}>
      <div className="table-responsive">
        <table className="nsw-table">
          <thead>
            <tr>
              {columns.map((col) => (
                <th key={col.key}>{col.label}</th>
              ))}
              {rowActions && <th style={{ textAlign: 'right' }}>ACCIONES</th>}
            </tr>
          </thead>
          <tbody>
            {data.length > 0 ? (
              data.map((item) => (
                <tr key={item.id ?? item.radicado ?? item.placa ?? Math.random()}>
                  {columns.map((col) => (
                    <td key={col.key} data-label={col.label}>
                      {typeof col.render === 'function' ? col.render(item) : item[col.key]}
                    </td>
                  ))}
                  {rowActions && (
                    <td style={{ textAlign: 'right' }}>
                      {typeof rowActions === 'function' ? rowActions(item) : rowActions}
                    </td>
                  )}
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={columns.length + (rowActions ? 1 : 0)} className="empty-table-cell">
                  {renderEmptyState()}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {pagination && (
        <div className="table-footer">
          <div className="pagination-summary">
            {pagination.resumen ?? `Mostrando ${data.length} registros`}
          </div>
          <div className="pagination-controls">
            <button
              type="button"
              className="page-arrow-btn nsw-page-arrow"
              disabled={pagination.paginaActual === 1}
              onClick={() => pagination.paginaAnterior()}
              aria-label="Página anterior"
            >
              ‹
            </button>

            {Array.from({ length: pagination.totalPaginas }, (_, i) => i + 1).map((num) => (
              <button
                key={num}
                type="button"
                className={`page-num-btn nsw-page-btn ${pagination.paginaActual === num ? 'nsw-page-btn--active' : ''}`}
                onClick={() => pagination.irAPagina(num)}
              >
                {num}
              </button>
            ))}

            <button
              type="button"
              className="page-arrow-btn nsw-page-arrow"
              disabled={pagination.paginaActual === pagination.totalPaginas}
              onClick={() => pagination.paginaSiguiente()}
              aria-label="Página siguiente"
            >
              ›
            </button>
          </div>
        </div>
      )}
    </section>
  );
};

export default DataTable;
