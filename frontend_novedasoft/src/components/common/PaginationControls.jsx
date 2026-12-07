import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

export const PaginationControls = ({
  paginaActual = 1,
  totalPaginas = 1,
  onPageChange,
  resumen = '',
  className = '',
}) => {
  const paginaAnterior = () => onPageChange(Math.max(1, paginaActual - 1));
  const paginaSiguiente = () => onPageChange(Math.min(totalPaginas, paginaActual + 1));

  return (
    <div className={`pagination-controls ${className}`}>
      {resumen && <p className="pagination-summary">{resumen}</p>}
      <div className="pagination-pages">
        <button
          type="button"
          className="page-arrow-btn nsw-page-arrow"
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
            className={`page-num-btn nsw-page-btn ${paginaActual === num ? 'nsw-page-btn--active' : ''}`}
            onClick={() => onPageChange(num)}
          >
            {num}
          </button>
        ))}

        <button
          type="button"
          className="page-arrow-btn nsw-page-arrow"
          disabled={paginaActual === totalPaginas}
          onClick={paginaSiguiente}
          aria-label="Página siguiente"
        >
          <ChevronRight size={14} />
        </button>
      </div>
    </div>
  );
};

export default PaginationControls;
