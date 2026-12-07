import { useState, useMemo, useEffect } from 'react';

export function usePagination({ data, itemsPerPage = 5, resetDeps = [] }) {
  const [paginaActual, setPaginaActual] = useState(1);

  const totalPaginas = Math.max(1, Math.ceil(data.length / itemsPerPage));
  const indiceInicio = (paginaActual - 1) * itemsPerPage;
  const indiceFin = indiceInicio + itemsPerPage;
  const itemsPaginados = data.slice(indiceInicio, indiceFin);

  useEffect(() => {
    setPaginaActual(1);
  }, resetDeps);

  const irAPagina = (n) => setPaginaActual(Math.max(1, Math.min(n, totalPaginas)));
  const paginaAnterior = () => setPaginaActual((p) => Math.max(1, p - 1));
  const paginaSiguiente = () => setPaginaActual((p) => Math.min(totalPaginas, p + 1));
  const resetPagina = () => setPaginaActual(1);

  return {
    paginaActual,
    totalPaginas,
    itemsPaginados,
    irAPagina,
    paginaAnterior,
    paginaSiguiente,
    resetPagina,
    indiceInicio,
    indiceFin,
  };
}
