const BASE_URL = (
  import.meta.env.VITE_API_URL || 'http://localhost:3001/api'
).replace(/\/$/, '');

export const request = async (method, path, body, options = {}) => {
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  };

  const token =
    options.token ||
    localStorage.getItem('token') ||
    sessionStorage.getItem('token');
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(`${BASE_URL}${path}`, {
    method,
    headers,
    signal: options.signal,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  const text = await res.text();
  let data = null;

  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = { error: text };
    }
  }

  if (!res.ok) {
    const error = new Error(
      data?.error || data?.message || `HTTP ${res.status}`
    );
    error.status = res.status;
    error.detalles = data?.detalles || null;
    throw error;
  }

  return data;
};

const api = {
  get: (path, options) => request('GET', path, undefined, options),
  post: (path, body, options) => request('POST', path, body, options),
  patch: (path, body, options) => request('PATCH', path, body, options),
  put: (path, body, options) => request('PUT', path, body, options),
  delete: (path, options) => request('DELETE', path, undefined, options),
};

export default api;
