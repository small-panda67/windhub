import { http, request, adminTokenStore } from './http.js';
import { articles, categories, exhibits, farm, parts, summary } from '@/data/static-demo.js';
import { simulateFarm } from '@shared/simulation.js';

const STATIC_DEMO = import.meta.env?.VITE_STATIC_DEMO === 'true';
const response = (data, meta = null) => Promise.resolve({ data, meta });
const staticList = (items, query = {}) => {
  const keyword = String(query.q || '').trim().toLowerCase();
  const category = String(query.category || '').trim();
  const filtered = items.filter((item) => {
    const byCategory = !category || item.category?.slug === category;
    const text = `${item.title} ${item.summary} ${(item.tags || []).join(' ')}`.toLowerCase();
    return byCategory && (!keyword || text.includes(keyword));
  });
  const page = Math.max(1, Number(query.page) || 1);
  const pageSize = Math.min(50, Math.max(1, Number(query.pageSize) || 9));
  return response(filtered.slice((page - 1) * pageSize, page * pageSize), { page, pageSize, total: filtered.length });
};
const staticDetail = (items, slug) => {
  const index = items.findIndex((item) => item.slug === slug);
  if (index < 0) return Promise.reject(new Error('静态演示数据中找不到该页面'));
  const item = items[index];
  return response({
    ...item,
    prev: items[index - 1] ? { slug: items[index - 1].slug, title: items[index - 1].title } : null,
    next: items[index + 1] ? { slug: items[index + 1].slug, title: items[index + 1].title } : null,
    related: items.filter((entry) => entry.categoryId === item.categoryId && entry.id !== item.id).slice(0, 2),
  });
};

export const publicApi = {
  summary: () => STATIC_DEMO ? response(summary) : http.get('/site/summary'),
  categories: () => STATIC_DEMO ? response(categories) : http.get('/categories'),
  exhibits: (query) => STATIC_DEMO ? staticList(exhibits, query) : http.get('/exhibits', query),
  exhibit: (slug) => STATIC_DEMO ? staticDetail(exhibits, slug) : http.get(`/exhibits/${encodeURIComponent(slug)}`),
  knowledge: (query) => STATIC_DEMO ? staticList(articles, query) : http.get('/knowledge', query),
  article: (slug) => STATIC_DEMO ? staticDetail(articles, slug) : http.get(`/knowledge/${encodeURIComponent(slug)}`),
  parts: () => STATIC_DEMO ? response(parts) : http.get('/parts'),
  part: (code) => STATIC_DEMO ? response(parts.find((item) => item.code === code)) : http.get(`/parts/${encodeURIComponent(code)}`),
  sites: () => STATIC_DEMO ? response(farm) : http.get('/sites'),
  overview: () => STATIC_DEMO ? response({ todaySimulations: 0, totalRecords: 0, activeAlarms: 1, topScenario: null }) : http.get('/stats/overview'),
  activeAlarms: () => STATIC_DEMO ? response([]) : http.get('/alarms/active'),
  createRecord: (body) => STATIC_DEMO
    ? response({ id: `demo-${Date.now()}`, farmPower: simulateFarm({ ...body, sites: farm.sites, models: farm.models }).farmPower, capacityFactor: 0.89, energyKwh: 0 })
    : http.post('/records', body),
};

export const authApi = {
  login: (username, password) => http.post('/auth/login', { username, password }, { auth: 'admin' }),
  me: () => http.get('/auth/me', undefined, { auth: 'admin' }),
  changePassword: (oldPassword, newPassword) => http.post('/auth/password', { oldPassword, newPassword }, { auth: 'admin' }),
};

export const userApi = {
  sendCode: (body) => http.post('/user/send-code', body),
  register: (body) => http.post('/user/register', body),
  loginByPassword: (account, password) => http.post('/user/login/password', { account, password }),
  loginByCode: (channel, target, code) => http.post('/user/login/code', { channel, target, code }),
  me: () => http.get('/user/me', undefined, { auth: 'user' }),
  updateProfile: (body) => http.patch('/user/profile', body, { auth: 'user' }),
  changePassword: (oldPassword, newPassword) => http.post('/user/password', { oldPassword, newPassword }, { auth: 'user' }),
  vipPlans: () => http.get('/user/vip/plans', undefined, { auth: 'user' }),
  vipOrders: () => http.get('/user/vip/orders', undefined, { auth: 'user' }),
  createVipOrder: (planCode) => http.post('/user/vip/orders', { planCode }, { auth: 'user' }),
  payVipOrder: (orderNo) => http.post(`/user/vip/orders/${encodeURIComponent(orderNo)}/pay`, undefined, { auth: 'user' }),
};

export const adminApi = {
  dashboard: () => http.get('/admin/dashboard'),
  exhibits: (query) => http.get('/admin/exhibits', query),
  createExhibit: (body) => http.post('/admin/exhibits', body),
  updateExhibit: (id, body) => http.put(`/admin/exhibits/${id}`, body),
  setExhibitStatus: (id, status) => http.patch(`/admin/exhibits/${id}/status`, { status }),
  deleteExhibit: (id) => http.del(`/admin/exhibits/${id}`),

  articles: (query) => http.get('/admin/knowledge', query),
  createArticle: (body) => http.post('/admin/knowledge', body),
  updateArticle: (id, body) => http.put(`/admin/knowledge/${id}`, body),
  setArticleStatus: (id, status) => http.patch(`/admin/knowledge/${id}/status`, { status }),
  deleteArticle: (id) => http.del(`/admin/knowledge/${id}`),

  categories: () => http.get('/admin/categories'),
  createCategory: (body) => http.post('/admin/categories', body),
  updateCategory: (id, body) => http.put(`/admin/categories/${id}`, body),
  deleteCategory: (id) => http.del(`/admin/categories/${id}`),

  parts: () => http.get('/admin/parts'),
  updatePart: (id, body) => http.put(`/admin/parts/${id}`, body),

  records: (query) => http.get('/admin/records', query),
  record: (id) => http.get(`/admin/records/${id}`),
  deleteRecord: (id) => http.del(`/admin/records/${id}`),

  alarms: (query) => http.get('/admin/alarms', query),
  resolveAlarm: (id) => http.patch(`/admin/alarms/${id}/resolve`),

  settings: () => http.get('/admin/settings'),
  saveSettings: (body) => http.put('/admin/settings', body),

  media: (query) => http.get('/admin/media', query),
  models: () => http.get('/admin/models'),
  updateModel: (id, body) => http.put(`/admin/models/${id}`, body),
  sites: () => http.get('/admin/sites'),
  updateSite: (id, body) => http.put(`/admin/sites/${id}`, body),

  users: (query) => http.get('/admin/users', query),
  user: (id) => http.get(`/admin/users/${id}`),
  updateUser: (id, body) => http.patch(`/admin/users/${id}`, body),
};

export async function uploadImage(file) {
  const form = new FormData();
  form.append('file', file);
  const token = adminTokenStore.get();
  const response = await fetch('/api/admin/uploads', {
    method: 'POST',
    headers: token ? { Authorization: `Bearer ${token}` } : {},
    body: form,
  });
  let json = null;
  try { json = await response.json(); } catch { /* ignore */ }
  if (!response.ok || !json?.ok) {
    const error = json?.error || {};
    throw new Error(error.message || '上传失败');
  }
  return json.data;
}

export { ApiError } from './http.js';
