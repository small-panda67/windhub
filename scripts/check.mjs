/**
 * 交付前自检：数据库、静态构建、公开接口、后台鉴权与仿真标定。
 * 用法：node scripts/check.mjs
 * 前置：MySQL 已导入 database/schema.sql；已在 .env 配置数据库；已 npm run build。
 */
import 'dotenv/config';
import { existsSync } from 'node:fs';
import path from 'node:path';
import mysql from 'mysql2/promise';
import { simulateFarm } from '../shared/simulation.js';

const BASE = process.env.CHECK_BASE || `http://127.0.0.1:${process.env.PORT || 3210}`;
const results = [];
const check = async (name, fn) => {
  try {
    const detail = await fn();
    results.push({ ok: true, name, detail });
  } catch (error) {
    results.push({ ok: false, name, detail: error.message });
  }
};

const assert = (condition, message) => {
  if (!condition) throw new Error(message);
};

console.log(`WindHub 自检 · ${BASE}`);
console.log(`Node ${process.version} · ${process.platform}`);

// 1. 静态构建
await check('前端构建产物存在', () => {
  assert(existsSync(path.resolve('client/dist/index.html')), '缺少 client/dist/index.html，请先 npm run build');
  assert(existsSync(path.resolve('client/dist/assets')), '缺少 dist/assets');
  return 'client/dist/index.html';
});

// 2. 数据库
const connection = await mysql.createConnection({
  host: process.env.DB_HOST || process.env.MYSQL_HOST || '127.0.0.1',
  port: Number(process.env.DB_PORT || process.env.MYSQL_PORT) || 3306,
  user: process.env.DB_USER || process.env.MYSQL_USER || 'root',
  password: process.env.DB_PASSWORD || process.env.MYSQL_PASSWORD || '',
  database: process.env.DB_NAME || process.env.MYSQL_DATABASE || 'windhub',
});

await check('数据库连接与种子数据', async () => {
  const [rows] = await connection.query("SHOW TABLES LIKE 'exhibit'");
  assert(rows.length === 1, `数据库 ${process.env.DB_NAME || 'windhub'} 中缺少 exhibit 表`);
  const [[counts]] = await connection.query(`SELECT
    (SELECT COUNT(*) FROM exhibit) AS exhibits,
    (SELECT COUNT(*) FROM knowledge_article) AS articles,
    (SELECT COUNT(*) FROM turbine_site) AS sites,
    (SELECT COUNT(*) FROM turbine_model) AS models`);
  assert(counts.exhibits >= 12, `展项数量不足：${counts.exhibits}`);
  assert(counts.sites === 9, `机位数量应为 9，实际 ${counts.sites}`);
  return `${counts.exhibits} 展项 / ${counts.articles} 文章 / ${counts.sites} 机位 / ${counts.models} 机型`;
});

// 3. HTTP 接口
const getJson = async (url, options) => {
  const response = await fetch(`${BASE}${url}`, options);
  const body = await response.json().catch(() => null);
  return { status: response.status, body };
};

await check('健康检查接口', async () => {
  const { status, body } = await getJson('/api/health');
  assert(status === 200 && body?.ok, `GET /api/health 返回 ${status}`);
  return 'GET /api/health 200';
});

await check('公开首页汇总接口', async () => {
  const { status, body } = await getJson('/api/site/summary');
  assert(status === 200 && body?.data, `GET /api/site/summary 返回 ${status}`);
  assert(body.data.turbineCount === 9, 'summary.turbineCount 应为 9');
  return `${body.data.turbineCount} 台 / ${body.data.installedCapacityMw} MW`;
});

await check('展项、知识与机位接口', async () => {
  const [exhibits, articles, farm] = await Promise.all([
    getJson('/api/exhibits?pageSize=50'),
    getJson('/api/knowledge?pageSize=50'),
    getJson('/api/sites'),
  ]);
  assert(exhibits.status === 200 && exhibits.body?.data?.length >= 12, '展项列表异常');
  assert(articles.status === 200 && articles.body?.data?.length >= 10, '知识列表异常');
  assert(farm.status === 200 && farm.body?.data?.sites?.length === 9, '机位列表异常');
  return `${exhibits.body.data.length} 展项 / ${articles.body.data.length} 文章 / ${farm.body.data.sites.length} 机位`;
});

await check('后台登录与鉴权接口', async () => {
  const login = await getJson('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: 'admin', password: 'Wind@2027' }),
  });
  assert(login.status === 200 && login.body?.data?.token, `登录失败（${login.status}）`);
  const dashboard = await getJson('/api/admin/dashboard', {
    headers: { Authorization: `Bearer ${login.body.data.token}` },
  });
  assert(dashboard.status === 200 && dashboard.body?.data, '仪表盘接口拒绝 token');
  return `admin 登录成功，仪表盘 ${dashboard.body.data.stats.exhibits} 展项`;
});

// 4. 仿真标定：复现种子记录 1（T05 齿轮箱过热，9 m/s 西风）
await check('仿真标定复现种子记录 1', async () => {
  const [models] = await connection.query(
    `SELECT id, code, name, rated_power_kw AS ratedPower, rotor_diameter_m AS rotorDiameter,
            hub_height_m AS hubHeight, cut_in_ms AS cutInSpeed, rated_wind_ms AS ratedWindSpeed,
            cut_out_ms AS cutOutSpeed, rpm_rated AS ratedSpeed, power_curve AS powerCurve
     FROM turbine_model WHERE status = 1`,
  );
  const [sites] = await connection.query(
    `SELECT code, model_id AS modelId, line_code AS lineId, x_m AS x, z_m AS z, enabled
     FROM turbine_site ORDER BY sort_order`,
  );
  const result = simulateFarm({
    sites: sites.map((s) => ({ ...s, x: Number(s.x), z: Number(s.z), enabled: Boolean(s.enabled) })),
    models,
    windSpeed: 9,
    windDir: 270,
    turbineOverrides: { T05: { faultCode: 'gearbox-overheat' } },
    lines: [
      { id: 'A', name: 'A 线', capacity: 6600 },
      { id: 'B', name: 'B 线', capacity: 6600 },
      { id: 'C', name: 'C 线', capacity: 8000 },
    ],
  });
  const t2 = result.turbines.find((t) => t.siteId === 'T02');
  const t5 = result.turbines.find((t) => t.siteId === 'T05');
  const t9 = result.turbines.find((t) => t.siteId === 'T09');
  assert(Math.abs(result.farmPower - 17457) < 1, `全场功率 ${result.farmPower} ≠ 17457`);
  assert(Math.abs(t2.wakeLoss - 0.0945) < 0.001, `T02 尾流 ${t2.wakeLoss} ≠ 0.0945`);
  assert(t5.power === 0 && t5.state === 'fault', 'T05 未进入故障停机');
  assert(Math.abs(t9.power - 3457) < 1, `T09 功率 ${t9.power} ≠ 3457`);
  return `全场 ${result.farmPower} kW · T02 尾流 ${(t2.wakeLoss * 100).toFixed(2)}% · T09 ${t9.power} kW`;
});

await connection.end();

const failed = results.filter((r) => !r.ok);
for (const item of results) {
  console.log(`${item.ok ? '✓' : '✗'} ${item.name}：${item.detail}`);
}
console.log(failed.length ? `\n${failed.length} 项未通过。` : `\n全部 ${results.length} 项通过。`);
process.exit(failed.length ? 1 : 0);




