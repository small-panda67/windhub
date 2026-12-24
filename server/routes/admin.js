import { Router } from 'express';
import { z } from 'zod';
import { one, query } from '../db.js';
import {
  asyncHandler, badRequest, conflict, created, notFound, ok, parseJson, parsePagination,
  likeKeyword, logOperation, validationError,
} from '../utils.js';
import {
  adminDto, alarmDto, articleDto, categoryDto, exhibitDto, modelDto, partDto, recordDto, siteDto, userDto,
} from '../dto.js';
import { authRequired, roleRequired } from '../middleware/auth.js';
import { upload, imageDimensions } from '../upload.js';
import path from 'node:path';
import fs from 'node:fs';
import { config } from '../config.js';

const router = Router();
router.use(authRequired);

const slugSchema = z.string().trim().min(2).max(80).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'slug 只能使用小写字母、数字和连字符');

const exhibitSchema = z.object({
  slug: slugSchema,
  title: z.string().trim().min(1, '标题不能为空').max(80),
  categoryId: z.coerce.number().int().positive(),
  summary: z.string().trim().min(1, '摘要不能为空').max(200),
  coverKey: z.string().trim().min(1).max(40),
  coverPalette: z.string().trim().min(1).max(30),
  content: z.string().min(1, '正文不能为空'),
  tags: z.union([z.array(z.string()), z.string()]).optional().default([]),
  readMinutes: z.coerce.number().int().min(1).max(120).optional().default(5),
  featured: z.union([z.boolean(), z.coerce.number()]).optional().default(false),
  status: z.enum(['draft', 'published', 'archived']).optional().default('draft'),
});

const articleSchema = exhibitSchema.extend({
  author: z.string().trim().max(40).optional().default('风枢编辑部'),
});

const categorySchema = z.object({
  slug: slugSchema,
  name: z.string().trim().min(1).max(40),
  enName: z.string().trim().min(1).max(60),
  iconKey: z.string().trim().min(1).max(30),
  description: z.string().trim().min(1).max(200),
  sortOrder: z.coerce.number().int().optional().default(0),
  status: z.union([z.boolean(), z.coerce.number()]).optional().default(1),
});

const tagsToString = (tags) => (Array.isArray(tags) ? tags.join(',') : String(tags || ''))
  .split(',').map((t) => t.trim()).filter(Boolean).join(',');

async function writeLog(req, action, type, id, detail) {
  await logOperation({ query }, req, action, type, id, detail);
}

// ---------------- dashboard ----------------
router.get('/dashboard', asyncHandler(async (_req, res) => {
  const [stats] = await query(`SELECT
    (SELECT COUNT(*) FROM exhibit) AS exhibit_total,
    (SELECT COUNT(*) FROM exhibit WHERE status='published') AS exhibit_published,
    (SELECT COUNT(*) FROM knowledge_article) AS article_total,
    (SELECT COUNT(*) FROM knowledge_article WHERE status='published') AS article_published,
    (SELECT COUNT(*) FROM category) AS category_total,
    (SELECT COUNT(*) FROM simulation_record) AS record_total,
    (SELECT COUNT(*) FROM simulation_record WHERE DATE(created_at)=CURDATE()) AS record_today,
    (SELECT COUNT(*) FROM alarm_log WHERE status='active') AS alarm_active,
    (SELECT COUNT(*) FROM simulation_record WHERE source='visitor') AS visitor_total,
    (SELECT COUNT(*) FROM user_account) AS user_total,
    (SELECT COUNT(*) FROM user_account WHERE vip_expire_at > NOW()) AS user_vip`);
  const recentRecords = await query('SELECT * FROM simulation_record ORDER BY created_at DESC, id DESC LIMIT 8');
  const recentAlarms = await query(`SELECT * FROM alarm_log WHERE status='active'
    ORDER BY FIELD(level,'critical','warning','info'), occurred_at DESC LIMIT 4`);

  const days = [];
  for (let i = 13; i >= 0; i -= 1) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    days.push(d.toISOString().slice(0, 10));
  }
  const [exhibitTrend, recordTrend] = await Promise.all([
    query(`SELECT DATE(published_at) AS d, COUNT(*) AS c FROM exhibit
      WHERE published_at >= DATE_SUB(CURDATE(), INTERVAL 13 DAY) GROUP BY DATE(published_at)`),
    query(`SELECT DATE(created_at) AS d, COUNT(*) AS c FROM simulation_record
      WHERE created_at >= DATE_SUB(CURDATE(), INTERVAL 13 DAY) GROUP BY DATE(created_at)`),
  ]);
  const mapTrend = (rows) => Object.fromEntries(rows.map((r) => [String(r.d).slice(0, 10), Number(r.c)]));
  const em = mapTrend(exhibitTrend);
  const rm = mapTrend(recordTrend);

  return ok(res, {
    stats: {
      exhibits: Number(stats.exhibit_total),
      exhibitsPublished: Number(stats.exhibit_published),
      articles: Number(stats.article_total),
      articlesPublished: Number(stats.article_published),
      categories: Number(stats.category_total),
      records: Number(stats.record_total),
      todaySimulations: Number(stats.record_today),
      activeAlarms: Number(stats.alarm_active),
      visitorRecords: Number(stats.visitor_total),
      users: Number(stats.user_total),
      vipUsers: Number(stats.user_vip),
    },
    recentRecords: recentRecords.map((r) => recordDto(r)),
    recentAlarms: recentAlarms.map(alarmDto),
    trend: days.map((d) => ({ date: d, exhibits: em[d] || 0, records: rm[d] || 0 })),
  });
}));

// ---------------- exhibits ----------------
router.get('/exhibits', asyncHandler(async (req, res) => {
  const { page, pageSize, offset } = parsePagination(req.query, 10, 100);
  const where = ['1=1'];
  const params = [];
  if (req.query.status) { where.push('e.status = ?'); params.push(String(req.query.status)); }
  if (req.query.categoryId) { where.push('e.category_id = ?'); params.push(Number(req.query.categoryId)); }
  if (req.query.q) {
    where.push('(e.title LIKE ? OR e.slug LIKE ?)');
    const kw = likeKeyword(req.query.q);
    params.push(kw, kw);
  }
  const whereSql = `WHERE ${where.join(' AND ')}`;
  const count = await one(`SELECT COUNT(*) AS total FROM exhibit e ${whereSql}`, params);
  const rows = await query(`SELECT e.*, c.name AS category_name, c.slug AS category_slug,
      c.en_name AS category_en_name, c.icon_key AS category_icon_key
    FROM exhibit e JOIN category c ON c.id = e.category_id ${whereSql}
    ORDER BY e.updated_at DESC, e.id DESC LIMIT ? OFFSET ?`, [...params, pageSize, offset]);
  return ok(res, rows.map(exhibitDto), { page, pageSize, total: Number(count.total) });
}));

router.post('/exhibits', asyncHandler(async (req, res) => {
  const data = exhibitSchema.parse(req.body);
  const category = await one('SELECT id FROM category WHERE id = ?', [data.categoryId]);
  if (!category) throw validationError('分类不存在');
  const exists = await one('SELECT id FROM exhibit WHERE slug = ?', [data.slug]);
  if (exists) throw conflict('slug 已存在');
  const result = await query(`INSERT INTO exhibit
    (slug,title,category_id,summary,cover_key,cover_palette,content,tags,read_minutes,featured,status,published_at)
    VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`, [
    data.slug, data.title, data.categoryId, data.summary, data.coverKey, data.coverPalette,
    data.content, tagsToString(data.tags), data.readMinutes, data.featured ? 1 : 0, data.status,
    data.status === 'published' ? new Date() : null,
  ]);
  await writeLog(req, 'create', 'exhibit', result.insertId, { slug: data.slug });
  const row = await one('SELECT * FROM exhibit WHERE id = ?', [result.insertId]);
  return created(res, exhibitDto(row));
}));

router.put('/exhibits/:id', asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  const data = exhibitSchema.parse(req.body);
  const current = await one('SELECT * FROM exhibit WHERE id = ?', [id]);
  if (!current) throw notFound('展项不存在');
  const dup = await one('SELECT id FROM exhibit WHERE slug = ? AND id <> ?', [data.slug, id]);
  if (dup) throw conflict('slug 已存在');
  const publishedAt = data.status === 'published'
    ? (current.published_at || new Date())
    : current.published_at;
  await query(`UPDATE exhibit SET slug=?,title=?,category_id=?,summary=?,cover_key=?,cover_palette=?,
    content=?,tags=?,read_minutes=?,featured=?,status=?,published_at=? WHERE id=?`, [
    data.slug, data.title, data.categoryId, data.summary, data.coverKey, data.coverPalette,
    data.content, tagsToString(data.tags), data.readMinutes, data.featured ? 1 : 0, data.status,
    publishedAt, id,
  ]);
  await writeLog(req, 'update', 'exhibit', id, { slug: data.slug });
  return ok(res, exhibitDto(await one('SELECT * FROM exhibit WHERE id = ?', [id])));
}));

router.patch('/exhibits/:id/status', asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  const { status } = z.object({ status: z.enum(['draft', 'published', 'archived']) }).parse(req.body);
  const current = await one('SELECT * FROM exhibit WHERE id = ?', [id]);
  if (!current) throw notFound('展项不存在');
  await query('UPDATE exhibit SET status=?, published_at=? WHERE id=?', [
    status, status === 'published' ? (current.published_at || new Date()) : current.published_at, id,
  ]);
  await writeLog(req, status === 'published' ? 'publish' : 'update', 'exhibit', id, { status });
  return ok(res, { id, status });
}));

router.delete('/exhibits/:id', roleRequired('super'), asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  const current = await one('SELECT * FROM exhibit WHERE id = ?', [id]);
  if (!current) throw notFound('展项不存在');
  await query('DELETE FROM exhibit WHERE id = ?', [id]);
  await writeLog(req, 'delete', 'exhibit', id, { slug: current.slug });
  return ok(res, { id, deleted: true });
}));

// ---------------- articles ----------------
router.get('/knowledge', asyncHandler(async (req, res) => {
  const { page, pageSize, offset } = parsePagination(req.query, 10, 100);
  const where = ['1=1'];
  const params = [];
  if (req.query.status) { where.push('a.status = ?'); params.push(String(req.query.status)); }
  if (req.query.categoryId) { where.push('a.category_id = ?'); params.push(Number(req.query.categoryId)); }
  if (req.query.q) {
    where.push('(a.title LIKE ? OR a.slug LIKE ?)');
    const kw = likeKeyword(req.query.q);
    params.push(kw, kw);
  }
  const whereSql = `WHERE ${where.join(' AND ')}`;
  const count = await one(`SELECT COUNT(*) AS total FROM knowledge_article a ${whereSql}`, params);
  const rows = await query(`SELECT a.*, c.name AS category_name, c.slug AS category_slug,
      c.en_name AS category_en_name, c.icon_key AS category_icon_key
    FROM knowledge_article a JOIN category c ON c.id = a.category_id ${whereSql}
    ORDER BY a.updated_at DESC, a.id DESC LIMIT ? OFFSET ?`, [...params, pageSize, offset]);
  return ok(res, rows.map(articleDto), { page, pageSize, total: Number(count.total) });
}));

router.post('/knowledge', asyncHandler(async (req, res) => {
  const data = articleSchema.parse(req.body);
  if (!(await one('SELECT id FROM category WHERE id = ?', [data.categoryId]))) throw validationError('分类不存在');
  if (await one('SELECT id FROM knowledge_article WHERE slug = ?', [data.slug])) throw conflict('slug 已存在');
  const result = await query(`INSERT INTO knowledge_article
    (slug,title,category_id,summary,cover_key,cover_palette,content,tags,read_minutes,author,status,published_at)
    VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`, [
    data.slug, data.title, data.categoryId, data.summary, data.coverKey, data.coverPalette,
    data.content, tagsToString(data.tags), data.readMinutes, data.author, data.status,
    data.status === 'published' ? new Date() : null,
  ]);
  await writeLog(req, 'create', 'article', result.insertId, { slug: data.slug });
  return created(res, articleDto(await one('SELECT * FROM knowledge_article WHERE id = ?', [result.insertId])));
}));

router.put('/knowledge/:id', asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  const data = articleSchema.parse(req.body);
  const current = await one('SELECT * FROM knowledge_article WHERE id = ?', [id]);
  if (!current) throw notFound('文章不存在');
  if (await one('SELECT id FROM knowledge_article WHERE slug = ? AND id <> ?', [data.slug, id])) throw conflict('slug 已存在');
  await query(`UPDATE knowledge_article SET slug=?,title=?,category_id=?,summary=?,cover_key=?,cover_palette=?,
    content=?,tags=?,read_minutes=?,author=?,status=?,published_at=? WHERE id=?`, [
    data.slug, data.title, data.categoryId, data.summary, data.coverKey, data.coverPalette,
    data.content, tagsToString(data.tags), data.readMinutes, data.author, data.status,
    data.status === 'published' ? (current.published_at || new Date()) : current.published_at, id,
  ]);
  await writeLog(req, 'update', 'article', id, { slug: data.slug });
  return ok(res, articleDto(await one('SELECT * FROM knowledge_article WHERE id = ?', [id])));
}));

router.patch('/knowledge/:id/status', asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  const { status } = z.object({ status: z.enum(['draft', 'published', 'archived']) }).parse(req.body);
  const current = await one('SELECT * FROM knowledge_article WHERE id = ?', [id]);
  if (!current) throw notFound('文章不存在');
  await query('UPDATE knowledge_article SET status=?, published_at=? WHERE id=?', [
    status, status === 'published' ? (current.published_at || new Date()) : current.published_at, id,
  ]);
  await writeLog(req, status === 'published' ? 'publish' : 'update', 'article', id, { status });
  return ok(res, { id, status });
}));

router.delete('/knowledge/:id', roleRequired('super'), asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  const current = await one('SELECT * FROM knowledge_article WHERE id = ?', [id]);
  if (!current) throw notFound('文章不存在');
  await query('DELETE FROM knowledge_article WHERE id = ?', [id]);
  await writeLog(req, 'delete', 'article', id, { slug: current.slug });
  return ok(res, { id, deleted: true });
}));

// ---------------- categories ----------------
router.get('/categories', asyncHandler(async (_req, res) => {
  const rows = await query(`SELECT c.*, (SELECT COUNT(*) FROM exhibit e WHERE e.category_id=c.id) AS count
    FROM category c ORDER BY c.sort_order, c.id`);
  return ok(res, rows.map(categoryDto));
}));

router.post('/categories', asyncHandler(async (req, res) => {
  const data = categorySchema.parse(req.body);
  if (await one('SELECT id FROM category WHERE slug = ?', [data.slug])) throw conflict('分类 slug 已存在');
  const result = await query(`INSERT INTO category (slug,name,en_name,icon_key,description,sort_order,status)
    VALUES (?,?,?,?,?,?,?)`, [data.slug, data.name, data.enName, data.iconKey, data.description, data.sortOrder, data.status ? 1 : 0]);
  await writeLog(req, 'create', 'category', result.insertId, { slug: data.slug });
  return created(res, categoryDto(await one('SELECT * FROM category WHERE id = ?', [result.insertId])));
}));

router.put('/categories/:id', asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  const data = categorySchema.parse(req.body);
  if (!(await one('SELECT id FROM category WHERE id = ?', [id]))) throw notFound('分类不存在');
  if (await one('SELECT id FROM category WHERE slug = ? AND id <> ?', [data.slug, id])) throw conflict('分类 slug 已存在');
  await query(`UPDATE category SET slug=?,name=?,en_name=?,icon_key=?,description=?,sort_order=?,status=? WHERE id=?`, [
    data.slug, data.name, data.enName, data.iconKey, data.description, data.sortOrder, data.status ? 1 : 0, id,
  ]);
  await writeLog(req, 'update', 'category', id, { slug: data.slug });
  return ok(res, categoryDto(await one('SELECT * FROM category WHERE id = ?', [id])));
}));

router.delete('/categories/:id', roleRequired('super'), asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  if (!(await one('SELECT id FROM category WHERE id = ?', [id]))) throw notFound('分类不存在');
  const [e, a] = await Promise.all([
    one('SELECT COUNT(*) AS c FROM exhibit WHERE category_id = ?', [id]),
    one('SELECT COUNT(*) AS c FROM knowledge_article WHERE category_id = ?', [id]),
  ]);
  if (Number(e.c) + Number(a.c) > 0) throw conflict('该分类下仍有展项或文章，不能删除');
  await query('DELETE FROM category WHERE id = ?', [id]);
  await writeLog(req, 'delete', 'category', id);
  return ok(res, { id, deleted: true });
}));

// ---------------- parts ----------------
router.get('/parts', asyncHandler(async (_req, res) => {
  const rows = await query('SELECT * FROM turbine_part ORDER BY sort_order, id');
  return ok(res, rows.map(partDto));
}));

const partSchema = z.object({
  name: z.string().trim().min(1).max(40).optional(),
  enName: z.string().trim().min(1).max(60).optional(),
  category: z.enum(['结构件', '传动链', '电气系统', '控制系统']).optional(),
  position: z.string().trim().min(1).max(80).optional(),
  summary: z.string().trim().min(1).max(300).optional(),
  structure: z.string().min(1).optional(),
  principle: z.string().min(1).optional(),
  maintenance: z.string().min(1).optional(),
  specs: z.array(z.object({ label: z.string(), value: z.string() })).optional(),
  sortOrder: z.coerce.number().int().optional(),
});

router.put('/parts/:id', asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  const data = partSchema.parse(req.body);
  const current = await one('SELECT * FROM turbine_part WHERE id = ?', [id]);
  if (!current) throw notFound('部件不存在');
  const next = {
    name: data.name ?? current.name,
    enName: data.enName ?? current.en_name,
    category: data.category ?? current.category,
    position: data.position ?? current.position_desc,
    summary: data.summary ?? current.summary,
    structure: data.structure ?? current.structure_detail,
    principle: data.principle ?? current.principle_detail,
    maintenance: data.maintenance ?? current.maintenance_detail,
    specs: data.specs ? JSON.stringify(data.specs) : JSON.stringify(parseJson(current.specs, [])),
    sortOrder: data.sortOrder ?? current.sort_order,
  };
  await query(`UPDATE turbine_part SET name=?,en_name=?,category=?,position_desc=?,summary=?,
    structure_detail=?,principle_detail=?,maintenance_detail=?,specs=?,sort_order=? WHERE id=?`, [
    next.name, next.enName, next.category, next.position, next.summary, next.structure,
    next.principle, next.maintenance, next.specs, next.sortOrder, id,
  ]);
  await writeLog(req, 'update', 'part', id, { code: current.code });
  return ok(res, partDto(await one('SELECT * FROM turbine_part WHERE id = ?', [id])));
}));

// ---------------- records ----------------
router.get('/records', asyncHandler(async (req, res) => {
  const { page, pageSize, offset } = parsePagination(req.query, 10, 100);
  const where = ['1=1'];
  const params = [];
  for (const [key, column] of [['scenarioCode', 'scenario_code'], ['source', 'source']]) {
    if (req.query[key]) { where.push(`${column} = ?`); params.push(String(req.query[key])); }
  }
  if (req.query.from) { where.push('created_at >= ?'); params.push(`${req.query.from} 00:00:00`); }
  if (req.query.to) { where.push('created_at <= ?'); params.push(`${req.query.to} 23:59:59`); }
  const whereSql = `WHERE ${where.join(' AND ')}`;
  const count = await one(`SELECT COUNT(*) AS total FROM simulation_record ${whereSql}`, params);
  const rows = await query(`SELECT * FROM simulation_record ${whereSql}
    ORDER BY created_at DESC, id DESC LIMIT ? OFFSET ?`, [...params, pageSize, offset]);
  return ok(res, rows.map((r) => recordDto(r)), { page, pageSize, total: Number(count.total) });
}));

router.get('/records/:id', asyncHandler(async (req, res) => {
  const row = await one('SELECT * FROM simulation_record WHERE id = ?', [Number(req.params.id)]);
  if (!row) throw notFound('记录不存在');
  const alarms = await query('SELECT * FROM alarm_log WHERE record_id = ? ORDER BY id', [row.id]);
  const data = recordDto(row, true);
  data.alarms = alarms.map(alarmDto);
  return ok(res, data);
}));

router.delete('/records/:id', roleRequired('super'), asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  if (!(await one('SELECT id FROM simulation_record WHERE id = ?', [id]))) throw notFound('记录不存在');
  await query('DELETE FROM simulation_record WHERE id = ?', [id]);
  await writeLog(req, 'delete', 'record', id);
  return ok(res, { id, deleted: true });
}));

// ---------------- alarms ----------------
router.get('/alarms', asyncHandler(async (req, res) => {
  const { page, pageSize, offset } = parsePagination(req.query, 10, 100);
  const where = ['1=1'];
  const params = [];
  if (req.query.level) { where.push('level = ?'); params.push(String(req.query.level)); }
  if (req.query.status) { where.push('status = ?'); params.push(String(req.query.status)); }
  const whereSql = `WHERE ${where.join(' AND ')}`;
  const count = await one(`SELECT COUNT(*) AS total FROM alarm_log ${whereSql}`, params);
  const rows = await query(`SELECT * FROM alarm_log ${whereSql}
    ORDER BY FIELD(level,'critical','warning','info'), occurred_at DESC LIMIT ? OFFSET ?`, [...params, pageSize, offset]);
  return ok(res, rows.map(alarmDto), { page, pageSize, total: Number(count.total) });
}));

router.patch('/alarms/:id/resolve', asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  const current = await one('SELECT * FROM alarm_log WHERE id = ?', [id]);
  if (!current) throw notFound('告警不存在');
  await query("UPDATE alarm_log SET status='resolved', resolved_at=NOW() WHERE id=?", [id]);
  await writeLog(req, 'resolve', 'alarm', id);
  return ok(res, { id, status: 'resolved' });
}));

// ---------------- settings ----------------
router.get('/settings', roleRequired('super'), asyncHandler(async (_req, res) => {
  const rows = await query('SELECT * FROM site_setting ORDER BY id');
  return ok(res, rows.map((r) => ({ key: r.setting_key, value: r.setting_value, description: r.description, updatedAt: r.updated_at })));
}));

router.put('/settings', roleRequired('super'), asyncHandler(async (req, res) => {
  const body = z.record(z.union([z.string(), z.number(), z.boolean()])).parse(req.body);
  const keys = Object.keys(body);
  if (keys.length === 0) throw badRequest('没有需要保存的设置');
  const existing = await query('SELECT setting_key FROM site_setting');
  const known = new Set(existing.map((r) => r.setting_key));
  const unknown = keys.filter((k) => !known.has(k));
  if (unknown.length) throw validationError(`未知设置项：${unknown.join(', ')}`);
  for (const key of keys) {
    const value = typeof body[key] === 'boolean' ? String(body[key]) : String(body[key]);
    await query('UPDATE site_setting SET setting_value = ? WHERE setting_key = ?', [value, key]);
  }
  await writeLog(req, 'update', 'setting', null, body);
  return ok(res, { updated: keys.length });
}));

// ---------------- media / uploads ----------------
router.post('/uploads', (req, res, next) => {
  upload.single('file')(req, res, (err) => {
    if (err) {
      if (err.code === 'LIMIT_FILE_SIZE') return res.status(413).json({ ok: false, error: { code: 'PAYLOAD_TOO_LARGE', message: `图片不能超过 ${config.maxUploadMb} MB` } });
      return res.status(422).json({ ok: false, error: { code: 'VALIDATION_ERROR', message: err.message || '上传失败' } });
    }
    return next();
  });
}, asyncHandler(async (req, res) => {
  if (!req.file) throw badRequest('请选择要上传的图片');
  const dims = imageDimensions(req.file.path);
  const url = `/uploads/${req.file.filename}`;
  const result = await query(`INSERT INTO media_asset
    (filename,original_name,mime_type,size_bytes,width,height,url,uploaded_by)
    VALUES (?,?,?,?,?,?,?,?)`, [
    req.file.filename, req.file.originalname, req.file.mimetype, req.file.size,
    dims?.width || null, dims?.height || null, url, req.user?.id || null,
  ]);
  await writeLog(req, 'upload', 'media', result.insertId, { url });
  return created(res, {
    id: result.insertId, url, filename: req.file.filename,
    width: dims?.width || null, height: dims?.height || null, size: req.file.size,
  });
}));

router.get('/media', asyncHandler(async (req, res) => {
  const { page, pageSize, offset } = parsePagination(req.query, 12, 100);
  const count = await one('SELECT COUNT(*) AS total FROM media_asset');
  const rows = await query('SELECT * FROM media_asset ORDER BY created_at DESC LIMIT ? OFFSET ?', [pageSize, offset]);
  return ok(res, rows.map((r) => ({
    id: r.id, url: r.url, filename: r.filename, originalName: r.original_name,
    mimeType: r.mime_type, size: r.size_bytes, width: r.width, height: r.height, createdAt: r.created_at,
  })), { page, pageSize, total: Number(count.total) });
}));

// ---------------- models / sites ----------------
router.get('/models', roleRequired('super'), asyncHandler(async (_req, res) => {
  const rows = await query('SELECT * FROM turbine_model ORDER BY id');
  return ok(res, rows.map(modelDto));
}));

router.put('/models/:id', roleRequired('super'), asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  const schema = z.object({
    name: z.string().trim().min(1).max(60).optional(),
    ratedPower: z.coerce.number().positive().optional(),
    rotorDiameter: z.coerce.number().positive().optional(),
    hubHeight: z.coerce.number().positive().optional(),
    cutIn: z.coerce.number().min(0).optional(),
    ratedWind: z.coerce.number().positive().optional(),
    cutOut: z.coerce.number().positive().optional(),
    rpmRated: z.coerce.number().positive().optional(),
    description: z.string().max(300).optional(),
  });
  const data = schema.parse(req.body);
  const current = await one('SELECT * FROM turbine_model WHERE id = ?', [id]);
  if (!current) throw notFound('机型不存在');
  await query(`UPDATE turbine_model SET name=?,rated_power_kw=?,rotor_diameter_m=?,hub_height_m=?,
    cut_in_ms=?,rated_wind_ms=?,cut_out_ms=?,rpm_rated=?,description=? WHERE id=?`, [
    data.name ?? current.name, data.ratedPower ?? current.rated_power_kw,
    data.rotorDiameter ?? current.rotor_diameter_m, data.hubHeight ?? current.hub_height_m,
    data.cutIn ?? current.cut_in_ms, data.ratedWind ?? current.rated_wind_ms,
    data.cutOut ?? current.cut_out_ms, data.rpmRated ?? current.rpm_rated,
    data.description ?? current.description, id,
  ]);
  await writeLog(req, 'update', 'model', id);
  return ok(res, modelDto(await one('SELECT * FROM turbine_model WHERE id = ?', [id])));
}));

router.get('/sites', roleRequired('super'), asyncHandler(async (_req, res) => {
  const [models, sites] = await Promise.all([
    query('SELECT * FROM turbine_model ORDER BY id'),
    query('SELECT * FROM turbine_site ORDER BY sort_order'),
  ]);
  const modelDtos = models.map(modelDto);
  return ok(res, sites.map((s) => siteDto(s, modelDtos.find((m) => m.id === s.model_id))));
}));

router.put('/sites/:id', roleRequired('super'), asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  const schema = z.object({
    x: z.coerce.number().min(-800).max(800).optional(),
    z: z.coerce.number().min(-800).max(800).optional(),
    enabled: z.union([z.boolean(), z.coerce.number()]).optional(),
    faultCode: z.string().max(30).nullable().optional(),
  });
  const data = schema.parse(req.body);
  const current = await one('SELECT * FROM turbine_site WHERE id = ?', [id]);
  if (!current) throw notFound('机位不存在');
  await query('UPDATE turbine_site SET x_m=?,z_m=?,enabled=?,fault_code=? WHERE id=?', [
    data.x ?? current.x_m, data.z ?? current.z_m,
    data.enabled === undefined ? current.enabled : (data.enabled ? 1 : 0),
    data.faultCode === undefined ? current.fault_code : data.faultCode, id,
  ]);
  await writeLog(req, 'update', 'site', id);
  return ok(res, { id });
}));

// ---------------- users ----------------
router.get('/users', asyncHandler(async (req, res) => {
  const { page, pageSize, offset } = parsePagination(req.query, 12, 100);
  const where = ['1=1'];
  const params = [];
  if (req.query.q) {
    const kw = likeKeyword(req.query.q);
    where.push('(nickname LIKE ? OR phone LIKE ? OR email LIKE ?)');
    params.push(kw, kw, kw);
  }
  if (req.query.status === '0' || req.query.status === '1') {
    where.push('status = ?');
    params.push(Number(req.query.status));
  }
  if (req.query.vip === '1') where.push('vip_expire_at > NOW()');
  if (req.query.vip === '0') where.push('(vip_expire_at IS NULL OR vip_expire_at <= NOW())');
  const whereSql = `WHERE ${where.join(' AND ')}`;
  const count = await one(`SELECT COUNT(*) AS total FROM user_account ${whereSql}`, params);
  const rows = await query(
    `SELECT * FROM user_account ${whereSql} ORDER BY id DESC LIMIT ? OFFSET ?`,
    [...params, pageSize, offset],
  );
  const [summary] = await query(`SELECT
    COUNT(*) AS total,
    SUM(status = 1) AS active,
    SUM(vip_expire_at > NOW()) AS vip,
    SUM(status = 0) AS disabled
    FROM user_account`);
  return ok(res, rows.map(userDto), {
    page, pageSize, total: Number(count.total),
    summary: {
      total: Number(summary.total || 0),
      active: Number(summary.active || 0),
      vip: Number(summary.vip || 0),
      disabled: Number(summary.disabled || 0),
    },
  });
}));

router.get('/users/:id', asyncHandler(async (req, res) => {
  const row = await one('SELECT * FROM user_account WHERE id = ?', [req.params.id]);
  if (!row) throw notFound('用户不存在');
  return ok(res, userDto(row));
}));

router.patch('/users/:id', asyncHandler(async (req, res) => {
  const body = z.object({
    nickname: z.string().trim().min(2, '昵称至少 2 个字符').max(20).optional(),
    status: z.union([z.boolean(), z.coerce.number().int().min(0).max(1)]).optional(),
    vipLevel: z.coerce.number().int().min(0).max(3).optional(),
    vipDays: z.coerce.number().int().min(1).max(3650).optional(),
    vipExpireAt: z.string().trim().max(30).nullable().optional(),
  }).parse(req.body);

  const current = await one('SELECT * FROM user_account WHERE id = ?', [req.params.id]);
  if (!current) throw notFound('用户不存在');

  const sets = [];
  const params = [];
  if (body.nickname !== undefined) { sets.push('nickname = ?'); params.push(body.nickname); }
  if (body.status !== undefined) { sets.push('status = ?'); params.push(body.status ? 1 : 0); }
  if (body.vipDays !== undefined) {
    sets.push('vip_expire_at = DATE_ADD(GREATEST(COALESCE(vip_expire_at, NOW()), NOW()), INTERVAL ? DAY)');
    params.push(body.vipDays);
    if (body.vipLevel === undefined) {
      sets.push('vip_level = GREATEST(vip_level, ?)');
      params.push(body.vipDays >= 365 ? 3 : body.vipDays >= 90 ? 2 : 1);
    }
  }
  if (body.vipLevel !== undefined) { sets.push('vip_level = ?'); params.push(body.vipLevel); }
  if (body.vipExpireAt !== undefined) {
    if (body.vipExpireAt === null || body.vipExpireAt === '') {
      sets.push('vip_expire_at = NULL');
    } else {
      const dt = new Date(body.vipExpireAt);
      if (Number.isNaN(dt.getTime())) throw badRequest('到期时间格式不正确');
      const sqlDate = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')} ${String(dt.getHours()).padStart(2, '0')}:${String(dt.getMinutes()).padStart(2, '0')}:00`;
      sets.push('vip_expire_at = ?');
      params.push(sqlDate);
    }
  }
  if (!sets.length) throw badRequest('没有需要更新的字段');
  params.push(req.params.id);
  await query(`UPDATE user_account SET ${sets.join(', ')} WHERE id = ?`, params);
  await writeLog(req, 'update', 'user', req.params.id, { fields: Object.keys(body) });
  const row = await one('SELECT * FROM user_account WHERE id = ?', [req.params.id]);
  return ok(res, userDto(row));
}));

export default router;

