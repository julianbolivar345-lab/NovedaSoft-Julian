import { useState, useMemo } from 'react';

export function useFilterAndSearch({ data, searchFields, filterKey, filterValue = 'todos' }) {
  const [busqueda, setBusqueda] = useState('');
  const [filtroActivo, setFiltroActivo] = useState(filterValue);

  const contadores = useMemo(() => {
    const counts = { todos: data.length };
    const valoresUnicos = new Set(data.map((item) => item[filterKey]));
    valoresUnicos.forEach((valor) => {
      counts[valor] = data.filter((item) => item[filterKey] === valor).length;
    });
    return counts;
  }, [data, filterKey]);

  const datosFiltrados = useMemo(() => {
    const q = busqueda.toLowerCase().trim();
    return data.filter((item) => {
      const coincideFiltro = filtroActivo === 'todos' || item[filterKey] === filtroActivo;
      const coincideTexto =
        !q ||
        searchFields.some((f) => String(item[f] ?? '').toLowerCase().includes(q));
      return coincideFiltro && coincideTexto;
    });
  }, [data, filtroActivo, busqueda, searchFields, filterKey]);

  const limpiarFiltros = () => {
    setBusqueda('');
    setFiltroActivo('todos');
  };

  return {
    busqueda,
    setBusqueda,
    filtroActivo,
    setFiltroActivo,
    contadores,
    datosFiltrados,
    limpiarFiltros,
  };
}
