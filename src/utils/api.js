/**
 * Client-side API helper for Qawam Cloudflare Worker (/api/*)
 */

async function requestJson(url, options = {}) {
  const res = await fetch(url, {
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    ...options,
  });

  const text = await res.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = null;
  }

  return { ok: res.ok, status: res.status, data };
}

export function fetchMe() {
  return requestJson('/api/auth/me', { method: 'GET' });
}

export function setupAdmin({ name, email, password }) {
  return requestJson('/api/auth/setup', {
    method: 'POST',
    body: JSON.stringify({ name, email, password }),
  });
}

export function login({ email, password }) {
  return requestJson('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
}

export function logout() {
  return requestJson('/api/auth/logout', { method: 'POST' });
}

export function changePassword({ currentPassword, newPassword }) {
  return requestJson('/api/auth/change-password', {
    method: 'POST',
    body: JSON.stringify({ currentPassword, newPassword }),
  });
}

export function fetchCloudState() {
  return requestJson('/api/state', { method: 'GET' });
}

export function saveCloudState(state) {
  return requestJson('/api/state', {
    method: 'PUT',
    body: JSON.stringify({ state }),
  });
}

// Shared Family Household Sync APIs
export function fetchHouseholdState() {
  return requestJson('/api/household/state', { method: 'GET' });
}

export function saveHouseholdState(state) {
  return requestJson('/api/household/state', {
    method: 'PUT',
    body: JSON.stringify({ state }),
  });
}

export function patchHouseholdState(patch) {
  return requestJson('/api/household/state', {
    method: 'PATCH',
    body: JSON.stringify({ patch }),
  });
}

// Admin User & Family Management APIs
export function adminListUsers() {
  return requestJson('/api/admin/users', { method: 'GET' });
}

export function adminCreateUser({ name, email, password, planId, householdId = null, role = 'user' }) {
  return requestJson('/api/admin/users', {
    method: 'POST',
    body: JSON.stringify({ name, email, password, planId, householdId, role }),
  });
}

export function adminUpdateUser(id, patch) {
  return requestJson(`/api/admin/users/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: JSON.stringify(patch),
  });
}

export function adminDeleteUser(id) {
  return requestJson(`/api/admin/users/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

export function adminListHouseholds() {
  return requestJson('/api/admin/households', { method: 'GET' });
}

export function adminCreateHousehold({ name, memberIds = [], initialState = null }) {
  return requestJson('/api/admin/households', {
    method: 'POST',
    body: JSON.stringify({ name, memberIds, initialState }),
  });
}

export function adminDeleteHousehold(id) {
  return requestJson(`/api/admin/households/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

// Watch & Smart Scale Device Sync APIs
export function fetchDeviceTokenStatus() {
  return requestJson('/api/devices/token', { method: 'GET' });
}

export function generateDeviceToken() {
  return requestJson('/api/devices/token', { method: 'POST' });
}

export function revokeDeviceToken() {
  return requestJson('/api/devices/token', { method: 'DELETE' });
}

export function pushHealthSync(payload, token = null) {
  const headers = token ? { Authorization: `Bearer ${token}` } : {};
  return requestJson('/api/sync/health', {
    method: 'POST',
    headers,
    body: JSON.stringify(payload),
  });
}

