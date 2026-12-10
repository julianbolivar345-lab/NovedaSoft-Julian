const API_BASE =
  import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000/api';

const TOKEN_KEY = 'novedasoft_token';
const REFRESH_KEY = 'novedasoft_refresh_token';

const REFRESH_ENDPOINT = '/auth/token/refresh/';

const getToken = () => {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
};

const getRefreshToken = () => {
  try {
    return localStorage.getItem(REFRESH_KEY);
  } catch {
    return null;
  }
};

const setTokens = (access, refresh) => {
  try {
    if (access) localStorage.setItem(TOKEN_KEY, access);
    if (refresh) localStorage.setItem(REFRESH_KEY, refresh);
  } catch {
    // ignore storage errors
  }
};

const clearTokens = () => {
  try {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(REFRESH_KEY);
  } catch {
    // ignore storage errors
  }
};

let isRefreshing = false;
let refreshPromise = null;

class ApiError extends Error {
  constructor(message, status, data) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.data = data;
  }
}

const redirectToLogin = () => {
  if (typeof window !== 'undefined') {
    window.location.href = '/login';
  }
};

const refreshAccessToken = async () => {
  if (isRefreshing && refreshPromise) {
    return refreshPromise;
  }

  const refreshToken = getRefreshToken();
  if (!refreshToken) {
    clearTokens();
    redirectToLogin();
    return null;
  }

  isRefreshing = true;
  refreshPromise = (async () => {
    try {
      const res = await fetch(`${API_BASE}${REFRESH_ENDPOINT}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refresh: refreshToken }),
      });

      if (!res.ok) {
        clearTokens();
        redirectToLogin();
        return null;
      }

      const data = await res.json();
      if (data.access) {
        setTokens(data.access, data.refresh || refreshToken);
        return data.access;
      }

      clearTokens();
      redirectToLogin();
      return null;
    } catch {
      clearTokens();
      redirectToLogin();
      return null;
    } finally {
      isRefreshing = false;
      refreshPromise = null;
    }
  })();

  return refreshPromise;
};

const request = async (url, options = {}, isRetry = false) => {
  const token = getToken();
  const headers = {};

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const isFormData =
    options.body !== undefined &&
    options.body instanceof FormData;

  if (!isFormData) {
    headers['Content-Type'] = 'application/json';
  }

  const body =
    options.body !== undefined && !isFormData
      ? JSON.stringify(options.body)
      : options.body;

  const res = await fetch(`${API_BASE}${url}`, {
    ...options,
    headers: { ...headers, ...options.headers },
    body,
  });

  if (res.status === 401 && !isRetry) {
    const newToken = await refreshAccessToken();
    if (newToken) {
      headers.Authorization = `Bearer ${newToken}`;
      return request(url, { ...options, headers }, true);
    }
    throw new ApiError(
      'Sesión expirada. Inicie sesión nuevamente.',
      401,
      null
    );
  }

  let data;
  const contentType = res.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    data = await res.json();
  } else {
    data = await res.text();
  }

  if (!res.ok) {
    throw new ApiError(
      data?.detail || data?.message || `Error ${res.status}`,
      res.status,
      data
    );
  }

  return data;
};

export const api = {
  get: (url, options = {}) =>
    request(url, { ...options, method: 'GET' }),
  post: (url, body, options = {}) =>
    request(url, { ...options, method: 'POST', body }),
  put: (url, body, options = {}) =>
    request(url, { ...options, method: 'PUT', body }),
  patch: (url, body, options = {}) =>
    request(url, { ...options, method: 'PATCH', body }),
  delete: (url, options = {}) =>
    request(url, { ...options, method: 'DELETE' }),
  postForm: (url, formData, options = {}) =>
    request(url, {
      ...options,
      method: 'POST',
      body: formData,
      headers: {},
    }),
  setTokens,
  clearTokens,
  getToken,
  getRefreshToken,
};

export { ApiError };
export default { api, ApiError };
