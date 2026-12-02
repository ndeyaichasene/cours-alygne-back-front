import {
  getStoredSession,
  saveStoredSession,
  clearStoredSession,
} from './session.js';

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000/api').replace(/\/$/, '');
const refreshRequests = new Map();
const sessionErrorCodes = new Set([
  'UNAUTHORIZED',
  'INVALID_REFRESH_TOKEN',
  'SESSION_REVOKED',
  'ACCOUNT_DISABLED',
  'TOKEN_REUSE_DETECTED',
]);

function sessionError(code = 'UNAUTHORIZED') {
  const error = new Error('Session expirée. Veuillez vous reconnecter.');
  error.status = 401;
  error.code = code;
  return error;
}

function isSessionError(error) {
  return error.status === 401 && sessionErrorCodes.has(error.code);
}

async function readResponse(response) {
  let payload = null;
  try {
    payload = await response.json();
  } catch {
  }

  if (response.ok) return payload;

  const error = new Error(payload?.error?.message || 'Une erreur est survenue.');
  error.status = response.status;
  error.code = payload?.error?.code || 'REQUEST_FAILED';
  error.details = payload?.error?.details;
  throw error;
}

export async function publicRequest(path, options = {}) {
  const headers = new Headers(options.headers);
  if (!headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const response = await fetch(`${API_BASE_URL}${path}`, { ...options, headers });
  return readResponse(response);
}

function refreshSessionTokens(session) {
  const token = session.refresh_token;
  if (!token) return Promise.reject(sessionError());

  if (refreshRequests.has(token)) return refreshRequests.get(token);

  const pending = publicRequest('/auth/refresh', {
    method: 'POST',
    body: JSON.stringify({ refresh_token: token }),
  }).then((payload) => {
    const current = getStoredSession();
    if (!current || current.refresh_token !== token) {
      throw sessionError('SESSION_CHANGED');
    }
    if (!payload?.data?.access_token || !payload?.data?.refresh_token) {
      throw new Error('Réponse de renouvellement de session invalide.');
    }

    const updated = { ...current, ...payload.data };
    saveStoredSession(updated);
    return updated;
  }).finally(() => refreshRequests.delete(token));

  refreshRequests.set(token, pending);
  return pending;
}

export async function authorizedRequest(path, options = {}, onSessionUpdate) {
  let session = getStoredSession();
  if (!session?.access_token) {
    clearStoredSession();
    onSessionUpdate?.(null);
    throw sessionError();
  }

  const send = (token) => {
    const headers = new Headers(options.headers);
    headers.set('Authorization', `Bearer ${token}`);
    return publicRequest(path, { ...options, headers });
  };

  try {
    return await send(session.access_token);
  } catch (error) {
    if (!isSessionError(error)) throw error;
  }

  try {
    const latest = getStoredSession();
    if (!latest || latest.user.id !== session.user.id) {
      throw sessionError('SESSION_CHANGED');
    }

    session = latest.access_token !== session.access_token
      ? latest
      : await refreshSessionTokens(latest);

    onSessionUpdate?.(session);
    return await send(session.access_token);
  } catch (error) {
    if (isSessionError(error)
      && getStoredSession()?.refresh_token === session.refresh_token) {
      clearStoredSession();
      onSessionUpdate?.(null);
    }
    throw error;
  }
}
