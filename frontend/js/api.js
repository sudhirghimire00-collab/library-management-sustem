/**
 * Shared API & DOM Helpers
 */

async function apiRequest(url, options = {}) {
  const config = {
    credentials: 'same-origin',
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    ...options,
  };

  if (config.body && typeof config.body !== 'string') {
    config.body = JSON.stringify(config.body);
  }

  const response = await fetch(url, config);
  let data = null;
  const contentType = response.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    data = await response.json();
  }

  if (!response.ok) {
    const error = new Error(
      (data && data.message) || `Request failed with status ${response.status}`
    );
    error.status = response.status;
    error.data = data;
    throw error;
  }

  return data;
}

function escapeHtml(value) {
  if (value === null || value === undefined) return '';
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function showMessage(elementId, message, type = 'info') {
  const el = document.getElementById(elementId);
  if (!el) return;
  if (!message) {
    el.className = 'alert hidden';
    el.textContent = '';
    return;
  }
  const typeClass =
    type === 'success' ? 'alert-success' : type === 'error' ? 'alert-error' : 'alert-info';
  el.className = `alert ${typeClass}`;
  el.textContent = message;
  el.setAttribute('role', type === 'error' ? 'alert' : 'status');
}

function formatStatusBadge(status, isOverdue = false) {
  if (status === 'issued' && Number(isOverdue) === 1) {
    return '<span class="badge badge-danger">Overdue</span>';
  }
  if (status === 'issued') {
    return '<span class="badge badge-warning">Issued</span>';
  }
  if (status === 'returned') {
    return '<span class="badge badge-success">Returned</span>';
  }
  if (status === 'active') {
    return '<span class="badge badge-success">Active</span>';
  }
  if (status === 'inactive') {
    return '<span class="badge badge-danger">Inactive</span>';
  }
  return `<span class="badge badge-neutral">${escapeHtml(status)}</span>`;
}
