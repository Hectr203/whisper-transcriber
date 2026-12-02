const API_BASE = import.meta.env.VITE_API_URL || '/api';

function getApiOrigin() {
  return API_BASE.endsWith('/api') ? API_BASE.slice(0, -4) : '';
}

function buildApiUrl(path) {
  const normalized = path.startsWith('/') ? path : `/${path}`;
  return `${API_BASE}${normalized}`;
}

async function requestJson(path, options = {}) {
  const { headers = {}, body, ...rest } = options;
  const isFormData = typeof FormData !== 'undefined' && body instanceof FormData;

  const finalHeaders = {
    ...(!isFormData && body !== undefined ? { 'Content-Type': 'application/json' } : {}),
    ...headers,
  };

  const response = await fetch(buildApiUrl(path), {
    ...rest,
    headers: finalHeaders,
    body: !isFormData && body !== undefined && typeof body !== 'string' ? JSON.stringify(body) : body,
  });

  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    const err = new Error(payload.mensaje || payload.message || payload.error || `Error HTTP ${response.status}`);
    err.status = response.status;
    err.code = payload.error;
    err.detalles = payload.detalles;
    throw err;
  }

  return payload;
}

export { API_BASE, getApiOrigin, buildApiUrl, requestJson };
