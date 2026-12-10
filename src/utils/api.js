const envBase = import.meta.env.VITE_API_BASE_URL;
export const API_BASE_URL = envBase
  ? envBase.replace(/\/$/, '')
  : import.meta.env.DEV
    ? ''
    : 'http://localhost:5001';

async function request(path, options = {}) {
  const url = `${API_BASE_URL}${path}`;
  const response = await fetch(url, {
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    ...options,
  });

  let data = null;
  try {
    data = await response.json();
  } catch {
    data = null;
  }

  if (!response.ok) {
    const message =
      data?.error || `Request failed (${response.status} ${response.statusText})`;
    throw new Error(message);
  }

  return data;
}

export function checkBackendHealth() {
  return request('/api/health');
}

export function fetchDashboardStats() {
  return request('/api/dashboard');
}

export function analyzeCallerApi(payload) {
  return request('/api/analyze', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function fetchCallsApi({ riskLevel = 'ALL', search = '' } = {}) {
  const params = new URLSearchParams();
  if (riskLevel && riskLevel !== 'ALL') params.set('riskLevel', riskLevel);
  if (search) params.set('search', search);
  const qs = params.toString();
  return request(`/api/calls${qs ? `?${qs}` : ''}`);
}

export function fetchCallByIdApi(id) {
  return request(`/api/calls/${encodeURIComponent(id)}`);
}

export function deleteCallApi(id) {
  return request(`/api/calls/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

export function clearCallsApi() {
  return request('/api/calls', {
    method: 'DELETE',
  });
}

export function resetDemoDataApi() {
  return request('/api/calls/reset', {
    method: 'POST',
  });
}

export function submitReportApi(payload) {
  return request('/api/reports', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function fetchAllReputationsApi() {
  return request('/api/reputation');
}

export function lookupReputationApi(phoneNumber) {
  return request(`/api/reputation/${encodeURIComponent(phoneNumber)}`);
}
