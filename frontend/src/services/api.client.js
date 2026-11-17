const API_BASE_URL =
  import.meta.env.VITE_API_URL ||
  (import.meta.env.PROD ? '/api/v1' : 'http://localhost:5000/api/v1');

export async function apiRequest(endpoint, { method = 'GET', body, token } = {}) {
  const activeToken = token || localStorage.getItem('pa_token');
  const headers = {
    'Content-Type': 'application/json',
  };

  if (activeToken) {
    headers.Authorization = `Bearer ${activeToken}`;
  }

  const formattedBody =
    body !== undefined
      ? typeof body === 'string'
        ? body
        : JSON.stringify(body)
      : undefined;

  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    method,
    headers,
    body: formattedBody,
  });

  const payload = await response.json();

  if (!response.ok || !payload.success) {
    const error = new Error(payload?.error?.message || 'Request failed');
    error.code = payload?.error?.code || 'UNKNOWN_ERROR';
    error.status = response.status;
    error.details = payload?.error?.details || null;
    throw error;
  }

  if (payload.data !== undefined) {
    if (typeof payload.data === 'object' && payload.data !== null) {
      if (payload.stats && !payload.data.stats) payload.data.stats = payload.stats;
      if (payload.pagination && !payload.data.pagination) payload.data.pagination = payload.pagination;
    }
    return payload.data;
  }

  return payload;
}

export default apiRequest;
