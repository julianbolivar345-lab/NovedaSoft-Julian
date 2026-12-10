import { useState, useCallback, useRef, useEffect } from 'react';
import { api } from '../services/api';

/**
 * Hook genérico para peticiones HTTP usando el cliente base api.js.
 *
 * @param {string} url - Endpoint relativo (ej. '/usuarios/')
 * @param {Object} options - Opciones de fetch (method, headers, body)
 * @param {Object} params - Parámetros de consulta (query string)
 * @param {Object} opts - Opciones del hook { immediate: boolean }
 * @returns {{ data: any, loading: boolean, error: ApiError|null, refetch: function }}
 */
export const useFetch = (url, options = {}, params = {}, { immediate = true } = {}) => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(immediate);
  const [error, setError] = useState(null);

  const mountedRef = useRef(true);
  const ignoreRef = useRef(0);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const buildUrl = useCallback(
    (baseUrl, queryParams) => {
      const keys = Object.keys(queryParams || {});
      if (keys.length === 0) return baseUrl;
      const qs = new URLSearchParams();
      keys.forEach((k) => {
        const v = queryParams[k];
        if (v !== undefined && v !== null && v !== '') qs.append(k, v);
      });
      const qsString = qs.toString();
      return qsString ? `${baseUrl}?${qsString}` : baseUrl;
    },
    []
  );

  const execute = useCallback(
    async (currentParams, currentOptions) => {
      const ignoreId = ++ignoreRef.current;
      const controller = new AbortController();
      const finalUrl = buildUrl(url, currentParams || {});

      try {
        if (!mountedRef.current) return;

        setLoading(true);
        setError(null);

        const method = (currentOptions && currentOptions.method) || 'GET';
        const body = currentOptions && currentOptions.body;

        let result;
        if (method === 'GET') {
          result = await api.get(finalUrl, { ...currentOptions, signal: controller.signal });
        } else if (method === 'POST') {
          result = await api.post(finalUrl, body, { ...currentOptions, signal: controller.signal });
        } else if (method === 'PUT') {
          result = await api.put(finalUrl, body, { ...currentOptions, signal: controller.signal });
        } else if (method === 'PATCH') {
          result = await api.patch(finalUrl, body, { ...currentOptions, signal: controller.signal });
        } else if (method === 'DELETE') {
          result = await api.delete(finalUrl, { ...currentOptions, signal: controller.signal });
        } else {
          result = await api.get(finalUrl, { ...currentOptions, signal: controller.signal });
        }

        if (ignoreId !== ignoreRef.current || !mountedRef.current) return;

        setData(result);
        setError(null);
        return result;
      } catch (err) {
        if (ignoreId !== ignoreRef.current || !mountedRef.current) return;

        if (err.name === 'AbortError') {
          setLoading(false);
          return;
        }

        setError(err);
        setData(null);
        throw err;
      } finally {
        if (ignoreId === ignoreRef.current && mountedRef.current) {
          setLoading(false);
        }
      }
    },
    [url, buildUrl]
  );

  const refetch = useCallback(
    (nextParams, nextOptions) =>
      execute(nextParams || params, nextOptions || options),
    [execute, params, options]
  );

  useEffect(() => {
    if (!immediate) return;
    execute(params, options);
  }, [immediate, params, options, execute]);

  return { data, loading, error, refetch };
};

export default useFetch;
