const BASE_URL = import.meta.env.VITE_API_BASE_URL || '';

export function getToken() {
  return localStorage.getItem('airbite_token') || '';
}

export function setToken(token) {
  if (token) {
    localStorage.setItem('airbite_token', token);
  } else {
    localStorage.removeItem('airbite_token');
  }
}

export async function apiRequest(path, { method = 'GET', body, isFormData = false } = {}) {
  const token = getToken();
  const headers = {};
  if (!isFormData) {
    headers['Content-Type'] = 'application/json';
  }
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(`${BASE_URL}${path}`, {
    method,
    headers,
    body: isFormData ? body : body !== undefined ? JSON.stringify(body) : undefined,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const message = data?.detail || data?.message || `Request failed (${res.status})`;
    const err = new Error(message);
    err.status = res.status;
    err.data = data;
    throw err;
  }
  return data;
}

export const API_STREAM_URL = `${BASE_URL}/api/restaurants/events/stream`;
