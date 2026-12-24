/** 统一响应、错误与常用工具。 */

export class AppError extends Error {
  constructor(status, code, message, details) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export const badRequest = (message = '请求参数不正确', details) => new AppError(400, 'BAD_REQUEST', message, details);
export const unauthorized = (message = '请先登录') => new AppError(401, 'UNAUTHORIZED', message);
export const forbidden = (message = '没有操作权限') => new AppError(403, 'FORBIDDEN', message);
export const notFound = (message = '资源不存在') => new AppError(404, 'NOT_FOUND', message);
export const conflict = (message = '数据冲突') => new AppError(409, 'CONFLICT', message);
export const validationError = (message = '参数校验失败', details) => new AppError(422, 'VALIDATION_ERROR', message, details);

export function ok(res, data = null, meta) {
  const body = { ok: true, data };
  if (meta) body.meta = meta;
  return res.json(body);
}

export function created(res, data) {
  return res.status(201).json({ ok: true, data });
}

export function sendError(res, err) {
  if (err instanceof AppError) {
    const body = { ok: false, error: { code: err.code, message: err.message } };
    if (err.details) body.error.details = err.details;
    return res.status(err.status).json(body);
  }
  if (err && err.name === 'ZodError') {
    return res.status(422).json({
      ok: false,
      error: {
        code: 'VALIDATION_ERROR',
        message: '参数校验失败',
        details: err.issues.map((i) => ({ field: i.path.join('.'), message: i.message })),
      },
    });
  }
  if (err && err.code === 'ER_DUP_ENTRY') {
    return res.status(409).json({ ok: false, error: { code: 'CONFLICT', message: '数据已存在（slug 或唯一字段重复）' } });
  }
  console.error('[windhub] unhandled error:', err);
  return res.status(500).json({ ok: false, error: { code: 'INTERNAL_ERROR', message: '服务器开小差了，请稍后重试' } });
}

/** Express 4 异步路由包装。 */
export const asyncHandler = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

export function parsePagination(q, defaultSize = 9, maxSize = 100) {
  const page = Math.max(1, Number.parseInt(q.page, 10) || 1);
  const pageSize = Math.min(maxSize, Math.max(1, Number.parseInt(q.pageSize, 10) || defaultSize));
  return { page, pageSize, offset: (page - 1) * pageSize };
}

export function parseJson(value, fallback) {
  if (value == null) return fallback;
  if (typeof value === 'object') return value;
  try {
    return JSON.parse(value);
  } catch {
    return fallback;
  }
}

export function toCamelRow(row) {
  if (!row || typeof row !== 'object') return row;
  const out = {};
  for (const [k, v] of Object.entries(row)) {
    out[k.replace(/_([a-z])/g, (_, c) => c.toUpperCase())] = v;
  }
  return out;
}

export function toCamelRows(rows) {
  return (rows || []).map(toCamelRow);
}

export function likeKeyword(q) {
  return `%${String(q || '').trim().replace(/[%_]/g, '\\$&')}%`;
}

export function splitTags(tags) {
  if (!tags) return [];
  return String(tags).split(',').map((t) => t.trim()).filter(Boolean);
}

export function clientIp(req) {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded) return forwarded.split(',')[0].trim();
  return req.socket?.remoteAddress || '';
}

export function logOperation(db, req, action, targetType, targetId, detail) {
  const adminId = req.user?.id || null;
  const sql = 'INSERT INTO admin_operation_log (admin_id, action, target_type, target_id, detail, ip) VALUES (?, ?, ?, ?, ?, ?)';
  return db.query(sql, [adminId, action, targetType, targetId ?? null, detail ? JSON.stringify(detail) : null, clientIp(req)])
    .catch((err) => console.warn('[windhub] operation log failed:', err.message));
}
