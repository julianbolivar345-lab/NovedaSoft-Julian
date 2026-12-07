const API_BASE = import.meta.env.VITE_API_BASE || 'http://localhost:8000/api';

const getToken = () => {
  try {
    return localStorage.getItem('novedasoft_token');
  } catch {
    return null;
  }
};

class ApiError extends Error {
  constructor(message, status, data) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.data = data;
  }
}

const request = async (url, options = {}) => {
  const token = getToken();
  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers,
  };

  const body = options.body && !(options.body instanceof FormData) ? JSON.stringify(options.body) : options.body;

  const res = await fetch(`${API_BASE}${url}`, { ...options, headers, body });

  let data;
  const contentType = res.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    data = await res.json();
  } else {
    data = await res.text();
  }

  if (!res.ok) {
    throw new ApiError(data?.detail || data?.message || `Error ${res.status}`, res.status, data);
  }

  return data;
};

export const api = {
  get: (url, options = {}) => request(url, { ...options, method: 'GET' }),
  post: (url, body, options = {}) => request(url, { ...options, method: 'POST', body }),
  put: (url, body, options = {}) => request(url, { ...options, method: 'PUT', body }),
  patch: (url, body, options = {}) => request(url, { ...options, method: 'PATCH', body }),
  delete: (url, options = {}) => request(url, { ...options, method: 'DELETE' }),
  postForm: (url, formData, options = {}) =>
    request(url, { ...options, method: 'POST', body: formData, headers: {} }),
};

export { ApiError };
export default { api, ApiError };
