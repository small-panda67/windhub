import { Router } from 'express';
import { z } from 'zod';
import { one, query } from '../db.js';
import { config } from '../config.js';
import {
  asyncHandler, created, notFound, ok, parseJson, parsePagination, likeKeyword,
} from '../utils.js';
import {
  alarmDto, articleDto, categoryDto, exhibitDto, modelDto, partDto, recordDto, siteDto,
} from '../dto.js';
import { simulateFarm } from '../../shared/simulation.js';
import { optionalAuth } from '../middleware/optional-auth.js';

const router = Router();

const LINE_CAPACITY = { A: 6600, B: 6600, C: 8000 };
const LINE_NAMES = { A: '集电线路 A', B: '集电线路 B', C: '集电线路 C' };

async function getSettings() {
  const rows = await query('SELECT setting_key, setting_value FROM site_setting');
  return Object.fromEntries(rows.map((r) => [r.setting_key, r.setting_value]));
}

async function loadSimulationData() {
  const [modelRows, siteRows] = await Promise.all([
    query('SELECT * FROM turbine_model WHERE status = 1 ORDER BY id'),
    query('SELECT * FROM turbine_site ORDER BY sort_order, code'),
  ]);
  const models = modelRows.map(modelDto);
  const sites = siteRows.map((s) => siteDto(s, models.find((m) => m.id === s.model_id)));
  return { models, sites };
}

router.get('/health', asyncHandler(async (_req, res) => {
  let db = 'down';
  try {
    await query('SELECT 1');
    db = 'ok';
  } catch {
    db = 'down';
  }
  return ok(res, { status: db === 'ok' ? 'ok' : 'degraded', db, version: config.version, time: new Date().toISOString() });
}));

router.get('/site/summary', asyncHandler(async (_req, res) => {
  const settings = await getSettings();
  const [[stats], [alarmCount]] = await Promise.all([
    query(`SELECT
      (SELECT COUNT(*) FROM turbine_site WHERE enabled = 1) AS turbine_count,
      (SELECT COUNT(*) FROM exhibit WHERE status = 'published') AS exhibit_count,
      (SELECT COUNT(*) FROM knowledge_article WHERE status = 'published') AS article_count,
      (SELECT COALESCE(SUM(m.rated_power_kw), 0) FROM turbine_site s JOIN turbine_model m ON m.id = s.model_id WHERE s.enabled = 1) AS capacity_kw`),
    query("SELECT COUNT(*) AS c FROM alarm_log WHERE status = 'active'"),
  ]);
  return ok(res, {
    name: settings['site.name'] || '风枢 WindHub',
    slogan: settings['site.slogan'] || '让每一阵风，被看见。',
    subtitle: settings['site.subtitle'] || '风力电场数字孪生与科普交互平台',
    turbineCount: Number(stats.turbine_count),
    installedCapacityMw: Number((Number(stats.capacity_kw) / 1000).toFixed(2)),
    exhibitCount: Number(stats.exhibit_count),
    articleCount: Number(stats.article_count),
    activeAlarms: Number(alarmCount.c),
    defaultWindSpeed: Number(settings['sim.defaultWindSpeed'] || 8),
    defaultWindDir: Number(settings['sim.defaultWindDir'] || 270),
    defaultQuality: settings['ui.defaultQuality'] || 'medium',
    particlesEnabled: settings['ui.particlesEnabled'] !== 'false',
    dayNight: settings['ui.dayNight'] || 'day',
  });
}));

router.get('/categories', asyncHandler(async (_req, res) => {
  const rows = await query(`SELECT c.*, COUNT(e.id) AS count
    FROM category c
    LEFT JOIN exhibit e ON e.category_id = c.id AND e.status = 'published'
    WHERE c.status = 1
    GROUP BY c.id
    ORDER BY c.sort_order, c.id`);
  return ok(res, rows.map(categoryDto));
}));

router.get('/exhibits', asyncHandler(async (req, res) => {
  const { page, pageSize, offset } = parsePagination(req.query, 9, 50);
  const where = ["e.status = 'published'"];
  const params = [];
  if (req.query.category) {
    where.push('c.slug = ?');
    params.push(String(req.query.category));
  }
  if (req.query.featured === '1' || req.query.featured === 'true') where.push('e.featured = 1');
  if (req.query.q) {
    where.push('(e.title LIKE ? OR e.summary LIKE ? OR e.tags LIKE ?)');
    const kw = likeKeyword(req.query.q);
    params.push(kw, kw, kw);
  }
  const whereSql = `WHERE ${where.join(' AND ')}`;
  const [[countRow]] = await Promise.all([
    query(`SELECT COUNT(*) AS total FROM exhibit e JOIN category c ON c.id = e.category_id ${whereSql}`, params),
  ]);
  const rows = await query(`SELECT e.*, c.name AS category_name, c.slug AS category_slug,
      c.en_name AS category_en_name, c.icon_key AS category_icon_key
    FROM exhibit e JOIN category c ON c.id = e.category_id
    ${whereSql}
    ORDER BY e.featured DESC, e.published_at DESC, e.id DESC
    LIMIT ? OFFSET ?`, [...params, pageSize, offset]);
  return ok(res, rows.map(exhibitDto), { page, pageSize, total: Number(countRow.total) });
}));

router.get('/exhibits/:slug', asyncHandler(async (req, res) => {
  const row = await one(`SELECT e.*, c.name AS category_name, c.slug AS category_slug,
      c.en_name AS category_en_name, c.icon_key AS category_icon_key
    FROM exhibit e JOIN category c ON c.id = e.category_id
    WHERE e.slug = ? AND e.status = 'published'`, [req.params.slug]);
  if (!row) throw notFound('展项不存在或尚未发布');
  await query('UPDATE exhibit SET view_count = view_count + 1 WHERE id = ?', [row.id]).catch(() => {});
  const [related, prev, next] = await Promise.all([
    query(`SELECT e.id,e.slug,e.title,e.summary,e.cover_key,e.cover_palette,e.read_minutes
      FROM exhibit e WHERE e.category_id = ? AND e.id <> ? AND e.status='published'
      ORDER BY e.featured DESC, e.published_at DESC LIMIT 2`, [row.category_id, row.id]),
    one(`SELECT slug,title FROM exhibit WHERE status='published'
      AND (published_at < ? OR (published_at = ? AND id < ?))
      ORDER BY published_at DESC, id DESC LIMIT 1`, [row.published_at, row.published_at, row.id]),
    one(`SELECT slug,title FROM exhibit WHERE status='published'
      AND (published_at > ? OR (published_at = ? AND id > ?))
      ORDER BY published_at ASC, id ASC LIMIT 1`, [row.published_at, row.published_at, row.id]),
  ]);
  const data = exhibitDto(row);
  data.related = related.map((r) => ({
    slug: r.slug, title: r.title, summary: r.summary,
    coverKey: r.cover_key, coverPalette: r.cover_palette, readMinutes: r.read_minutes,
  }));
  data.prev = prev || null;
  data.next = next || null;
  return ok(res, data);
}));

router.get('/knowledge', asyncHandler(async (req, res) => {
  const { page, pageSize, offset } = parsePagination(req.query, 10, 50);
  const where = ["a.status = 'published'"];
  const params = [];
  if (req.query.category) {
    where.push('c.slug = ?');
    params.push(String(req.query.category));
  }
  if (req.query.q) {
    where.push('(a.title LIKE ? OR a.summary LIKE ? OR a.tags LIKE ?)');
    const kw = likeKeyword(req.query.q);
    params.push(kw, kw, kw);
  }
  const whereSql = `WHERE ${where.join(' AND ')}`;
  const countRow = await one(`SELECT COUNT(*) AS total FROM knowledge_article a
    JOIN category c ON c.id = a.category_id ${whereSql}`, params);
  const rows = await query(`SELECT a.*, c.name AS category_name, c.slug AS category_slug,
      c.en_name AS category_en_name, c.icon_key AS category_icon_key
    FROM knowledge_article a JOIN category c ON c.id = a.category_id
    ${whereSql} ORDER BY a.published_at DESC, a.id DESC LIMIT ? OFFSET ?`, [...params, pageSize, offset]);
  return ok(res, rows.map(articleDto), { page, pageSize, total: Number(countRow.total) });
}));

router.get('/knowledge/:slug', asyncHandler(async (req, res) => {
  const row = await one(`SELECT a.*, c.name AS category_name, c.slug AS category_slug,
      c.en_name AS category_en_name, c.icon_key AS category_icon_key
    FROM knowledge_article a JOIN category c ON c.id = a.category_id
    WHERE a.slug = ? AND a.status = 'published'`, [req.params.slug]);
  if (!row) throw notFound('文章不存在或尚未发布');
  await query('UPDATE knowledge_article SET view_count = view_count + 1 WHERE id = ?', [row.id]).catch(() => {});
  const related = await query(`SELECT slug,title,summary,cover_key,cover_palette,read_minutes
    FROM knowledge_article WHERE category_id = ? AND id <> ? AND status='published'
    ORDER BY published_at DESC LIMIT 2`, [row.category_id, row.id]);
  const data = articleDto(row);
  data.related = related.map((r) => ({
    slug: r.slug, title: r.title, summary: r.summary,
    coverKey: r.cover_key, coverPalette: r.cover_palette, readMinutes: r.read_minutes,
  }));
  return ok(res, data);
}));

router.get('/parts', asyncHandler(async (_req, res) => {
  const rows = await query('SELECT * FROM turbine_part WHERE status = 1 ORDER BY sort_order, id');
  return ok(res, rows.map(partDto));
}));

router.get('/parts/:code', asyncHandler(async (req, res) => {
  const row = await one('SELECT * FROM turbine_part WHERE code = ? AND status = 1', [req.params.code]);
  if (!row) throw notFound('部件不存在');
  return ok(res, partDto(row));
}));

router.get('/sites', asyncHandler(async (_req, res) => {
  const { models, sites } = await loadSimulationData();
  const lines = ['A', 'B', 'C'].map((id) => ({
    id,
    name: LINE_NAMES[id],
    capacity: LINE_CAPACITY[id],
    turbineIds: sites.filter((s) => s.lineId === id && s.enabled).map((s) => s.code),
  }));
  return ok(res, {
    models,
    sites,
    lines,
    substation: { x: 720, z: 0, name: '110 kV 升压站' },
    boundary: { minX: -800, maxX: 800, minZ: -800, maxZ: 800, size: 4000 },
    totalCapacityKw: sites.filter((s) => s.enabled).reduce((sum, s) => sum + (s.model?.ratedPower || 0), 0),
  });
}));

router.get('/stats/overview', asyncHandler(async (_req, res) => {
  const [total, today, active, top] = await Promise.all([
    one('SELECT COUNT(*) AS c FROM simulation_record'),
    one("SELECT COUNT(*) AS c FROM simulation_record WHERE DATE(created_at) = CURDATE()"),
    one("SELECT COUNT(*) AS c FROM alarm_log WHERE status = 'active'"),
    one(`SELECT scenario_code, COUNT(*) AS c FROM simulation_record
      WHERE scenario_code IS NOT NULL GROUP BY scenario_code ORDER BY c DESC LIMIT 1`),
  ]);
  return ok(res, {
    todaySimulations: Number(today.c),
    totalRecords: Number(total.c),
    activeAlarms: Number(active.c),
    topScenario: top ? { code: top.scenario_code, count: Number(top.c) } : null,
  });
}));

router.get('/alarms/active', asyncHandler(async (req, res) => {
  const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 5));
  const rows = await query(`SELECT * FROM alarm_log WHERE status='active'
    ORDER BY FIELD(level,'critical','warning','info'), occurred_at DESC LIMIT ?`, [limit]);
  return ok(res, rows.map(alarmDto));
}));

const recordSchema = z.object({
  scenarioCode: z.string().max(40).optional().nullable(),
  title: z.string().trim().min(1, '标题不能为空').max(80),
  windSpeed: z.number().min(0).max(60),
  windDir: z.number().min(0).max(360),
  airDensity: z.number().min(0.8).max(1.4).optional().default(1.225),
  alpha: z.number().min(0).max(0.5).optional().default(0.14),
  timeFactor: z.number().int().optional().default(1),
  params: z.object({
    turbines: z.array(z.object({
      code: z.string(),
      enabled: z.boolean().optional().default(true),
      faultCode: z.string().nullable().optional(),
    })).optional(),
    lineCapacityOverride: z.record(z.number()).optional(),
  }).optional().default({}),
});

router.post('/records', optionalAuth, asyncHandler(async (req, res) => {
  const settings = await getSettings();
  if (!req.user && settings['sim.allowVisitorRecord'] === 'false') {
    return res.status(403).json({ ok: false, error: { code: 'FORBIDDEN', message: '访客保存已关闭，请登录后操作' } });
  }
  const body = recordSchema.parse(req.body);
  const { models, sites } = await loadSimulationData();
  const overrides = {};
  for (const t of body.params?.turbines || []) {
    overrides[t.code] = { enabled: t.enabled !== false, faultCode: t.faultCode || null };
  }
  const result = simulateFarm({
    windSpeed: body.windSpeed,
    windDir: body.windDir,
    airDensity: body.airDensity,
    alpha: body.alpha,
    sites,
    models,
    turbineOverrides: overrides,
    lineCapacityOverride: body.params?.lineCapacityOverride || {},
  });
  const params = {
    turbines: sites.map((s) => ({
      code: s.code,
      enabled: overrides[s.code]?.enabled ?? s.enabled,
      faultCode: overrides[s.code]?.faultCode ?? s.faultCode,
    })),
    lineCapacityOverride: body.params?.lineCapacityOverride || {},
  };
  const source = req.user ? 'admin' : 'visitor';
  const insert = await query(`INSERT INTO simulation_record
    (scenario_code,title,wind_speed,wind_dir,air_density,alpha,time_factor,params,result,farm_power_kw,capacity_factor,energy_kwh,operator_id,source)
    VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)`, [
    body.scenarioCode || null, body.title, body.windSpeed, Math.round(body.windDir),
    body.airDensity, body.alpha, body.timeFactor, JSON.stringify(params), JSON.stringify(result),
    result.farmPower, result.capacityFactor, result.energyKwh, req.user?.id || null, source,
  ]);
  const recordId = insert.insertId;
  for (const alarm of result.alarms) {
    if (alarm.level === 'info') continue;
    await query(`INSERT INTO alarm_log (level,type,target,message,detail,record_id,status)
      VALUES (?,?,?,?,?,?,'active')`, [
      alarm.level, alarm.type, alarm.target, alarm.message.slice(0, 200),
      JSON.stringify({ windSpeed: body.windSpeed, windDir: body.windDir }), recordId,
    ]).catch((err) => console.warn('[windhub] alarm insert failed:', err.message));
  }
  return created(res, { id: recordId, farmPower: result.farmPower, capacityFactor: result.capacityFactor, energyKwh: result.energyKwh });
}));

export default router;
export { getSettings, loadSimulationData, LINE_CAPACITY, LINE_NAMES };
