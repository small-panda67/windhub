const ADMIN_TOKEN_KEY = 'windhub_admin_token';
const ADMIN_USER_KEY = 'windhub_admin_user';
const USER_TOKEN_KEY = 'windhub_user_token';
const USER_USER_KEY = 'windhub_user';

// GitHub Pages hosts only the Vue application. Set VITE_API_BASE_URL to the
// public URL of the separately deployed Express service when database-backed
// features are enabled. Local development keeps using the same origin so the
// Vite /api proxy continues to work.
const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || window.location.origin).replace(/\/+$/, '');

export class ApiError extends Error {
  constructor(message, code = 'REQUEST_FAILED', status = 0, details) {
    super(message);
    this.name = 'ApiError';
    this.code = code;
    this.status = status;
    this.details = details;
  }
}

function createStore(tokenKey, userKey) {
  return {
    get: () => localStorage.getItem(tokenKey) || '',
    set: (token) => localStorage.setItem(tokenKey, token),
    clear: () => {
      localStorage.removeItem(tokenKey);
      localStorage.removeItem(userKey);
    },
    user: {
      get: () => {
        try { return JSON.parse(localStorage.getItem(userKey) || 'null'); } catch { return null; }
      },
      set: (user) => localStorage.setItem(userKey, JSON.stringify(user)),
    },
  };
}

/** 管理员会话（旧代码仍通过 tokenStore 使用）。 */
export const adminTokenStore = createStore(ADMIN_TOKEN_KEY, ADMIN_USER_KEY);
export const tokenStore = adminTokenStore;
/** 前台普通用户会话。 */
export const userTokenStore = createStore(USER_TOKEN_KEY, USER_USER_KEY);

let onUnauthorized = null;
export const setUnauthorizedHandler = (fn) => { onUnauthorized = fn; };

function resolveScope(path, auth) {
  if (auth === 'admin' || auth === 'user') return auth;
  if (path.startsWith('/admin')) return 'admin';
  if (path.startsWith('/user')) return 'user';
  if (userTokenStore.get()) return 'user';
  if (adminTokenStore.get()) return 'admin';
  return 'guest';
}

/**
 * 统一请求封装：按会话类型附带 token，解析 {ok,data,meta}，抛出可读错误。
 */
export async function request(path, { method = 'GET', body, query, timeout = 20000, auth = 'auto' } = {}) {
  const apiPath = path.startsWith('/api/') ? path : `/api${path}`;
  const url = new URL(apiPath, API_BASE_URL);
  if (query) {
    for (const [key, value] of Object.entries(query)) {
      if (value !== undefined && value !== null && value !== '') url.searchParams.set(key, value);
    }
  }
  const scope = resolveScope(path, auth);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeout);
  const headers = { Accept: 'application/json' };
  const token = scope === 'admin' ? adminTokenStore.get() : scope === 'user' ? userTokenStore.get() : '';
  if (token) headers.Authorization = `Bearer ${token}`;
  let payload;
  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
    payload = JSON.stringify(body);
  }
  let response;
  try {
    response = await fetch(url, { method, headers, body: payload, signal: controller.signal });
  } catch (err) {
    clearTimeout(timer);
    if (err.name === 'AbortError') throw new ApiError('请求超时，请检查后端服务是否已启动', 'TIMEOUT', 0);
    throw new ApiError('无法连接服务器，请确认后端已启动（npm run dev:api）', 'NETWORK_ERROR', 0);
  }
  clearTimeout(timer);

  let json = null;
  try { json = await response.json(); } catch { /* 非 JSON（例如静态页） */ }

  if (!response.ok || !json?.ok) {
    const error = json?.error || {};
    if (response.status === 401 && onUnauthorized) onUnauthorized(scope);
    throw new ApiError(error.message || `请求失败（HTTP ${response.status}）`, error.code || 'REQUEST_FAILED', response.status, error.details);
  }
  return { data: json.data, meta: json.meta || null };
}

export const http = {
  get: (path, query, opts = {}) => request(path, { query, ...opts }),
  post: (path, body, opts = {}) => request(path, { method: 'POST', body, ...opts }),
  put: (path, body, opts = {}) => request(path, { method: 'PUT', body, ...opts }),
  patch: (path, body, opts = {}) => request(path, { method: 'PATCH', body, ...opts }),
  del: (path, opts = {}) => request(path, { method: 'DELETE', ...opts }),
};
