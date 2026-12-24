/**
 * 用 Chrome DevTools Protocol 做页面巡检：
 * - 逐路由打开生产站点，收集 console error / 未捕获异常 / HTTP >=400
 * - 断言正文非空、无 Vue 运行时错误
 * - 输出 docs/screenshots/*.png（桌面 1440×1000）
 *
 * 用法：node scripts/cdp-check.mjs [baseUrl]
 * 前置：已 npm run build 且 node server/index.js 在 3210 运行。
 */
import { spawn } from 'node:child_process';
import { mkdir, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';

const BASE = process.argv[2] || 'http://127.0.0.1:3210';
const CHROME = process.env.CHROME_PATH || 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const OUT = path.resolve('docs/screenshots');
const PORT = 9333;
const ONLY = process.env.ONLY ? process.env.ONLY.split(',') : null;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const profile = path.join(os.tmpdir(), `windhub-cdp-${Date.now()}`);
await mkdir(OUT, { recursive: true });

const chrome = spawn(CHROME, [
  '--headless=new', '--hide-scrollbars', '--no-first-run',
  '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist',
  '--disable-extensions', '--mute-audio', `--remote-debugging-port=${PORT}`,
  `--user-data-dir=${profile}`, '--window-size=1440,1000', 'about:blank',
], { stdio: 'ignore' });

const waitFor = async (url, tries = 50) => {
  for (let i = 0; i < tries; i += 1) {
    try { const r = await fetch(url); if (r.ok) return r; } catch { /* retry */ }
    await sleep(200);
  }
  throw new Error(`timeout waiting ${url}`);
};

let ws;
let seq = 0;
const pending = new Map();
const events = [];
let current = [];

const send = (method, params = {}) => new Promise((resolve, reject) => {
  const id = ++seq;
  pending.set(id, { resolve, reject });
  ws.send(JSON.stringify({ id, method, params }));
});

const connect = async () => {
  await waitFor(`http://127.0.0.1:${PORT}/json/version`);
  const list = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json();
  const page = list.find((t) => t.type === 'page');
  ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => { ws.onopen = resolve; ws.onerror = reject; });
  ws.onmessage = (event) => {
    const msg = JSON.parse(event.data);
    if (msg.id) {
      const task = pending.get(msg.id);
      if (!task) return;
      pending.delete(msg.id);
      if (msg.error) task.reject(new Error(msg.error.message)); else task.resolve(msg.result);
      return;
    }
    if (msg.method === 'Runtime.consoleAPICalled' && (msg.params.type === 'error' || msg.params.args.some((a) => String(a.value || '').includes('[scene]') || String(a.value || '').includes('[anatomy]')))) {
      current.push({ kind: 'console', text: msg.params.args.map((a) => a.value ?? a.description ?? '').join(' ') });
    }
    if (msg.method === 'Runtime.exceptionThrown') {
      const d = msg.params.exceptionDetails;
      current.push({ kind: 'exception', text: d.exception?.description || d.text });
    }
    if (msg.method === 'Network.responseReceived' && msg.params.response.status >= 400) {
      const { url, status } = msg.params.response;
      if (!url.endsWith('/favicon.ico')) current.push({ kind: 'http', text: `${status} ${url}` });
    }
    events.push(msg);
  };
  await send('Page.enable');
  await send('Runtime.enable');
  await send('Network.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 1000, deviceScaleFactor: 1, mobile: false });
};

const goto = async (route, wait = 4200) => {
  current = [];
  const loaded = new Promise((resolve) => {
    const timer = setTimeout(resolve, 12000);
    const check = setInterval(() => {
      if (events.some((e) => e.method === 'Page.loadEventFired' && e.sessionId === undefined)) {
        clearInterval(check); clearTimeout(timer); resolve();
      }
    }, 100);
  });
  await send('Page.navigate', { url: BASE + route });
  await loaded;
  await sleep(wait);
};

const textInfo = async () => {
  const r = await send('Runtime.evaluate', {
    expression: `(() => ({ title: document.title, text: (document.querySelector('#app')?.innerText || '').trim(), body: document.body.innerText.length, h1: document.querySelector('h1')?.innerText || '', dialog: !!document.querySelector('.el-message--error') }))()`,
    returnByValue: true,
  });
  return r.result.value;
};

const shoot = async (name) => {
  const r = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false });
  await writeFile(path.join(OUT, `${name}.png`), Buffer.from(r.data, 'base64'));
};

const report = [];
const check = async (name, route, { wait = 4200, shot = true } = {}) => {
  if (ONLY && !ONLY.includes(name)) return;
  await goto(route, wait);
  const info = await textInfo();
  const errors = current.slice();
  report.push({ name, route, ...info, errors });
  if (shot) await shoot(name);
  console.log(`${errors.length ? '✗' : '✓'} ${route.padEnd(28)} text=${String(info.body).padStart(4)} h1=${info.h1.slice(0, 22)} ${errors.length ? errors.map((e) => e.text).join(' | ').slice(0, 220) : ''}`);
};

try {
  await connect();
  await goto('/');
  const api = async (p) => (await (await fetch(BASE + p)).json());
  const exhibits = await api('/api/exhibits?pageSize=1');
  const articles = await api('/api/knowledge?pageSize=1');
  const exhibitSlug = exhibits.data?.[0]?.slug;
  const articleSlug = articles.data?.[0]?.slug;

  await check('home', '/');
  await check('scene', '/scene', { wait: 6000 });
  await check('exhibition', '/exhibition');
  if (exhibitSlug) await check('exhibit-detail', `/exhibition/${exhibitSlug}`);
  await check('about', '/about');
  await check('not-found', '/no-such-page');
  await check('login', '/login?account=13800000002', { wait: 2600 });
  await check('register', '/register', { wait: 2600 });

  // 前台用户登录（演示 VIP 账号）
  await goto('/login');
  const userLogin = await send('Runtime.evaluate', {
    awaitPromise: true, returnByValue: true,
    expression: `(async () => {
      const r = await fetch('/api/user/login/password', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ account: '13800000002', password: 'Test@12345' }) });
      const j = await r.json();
      if (!j.ok) return JSON.stringify(j);
      localStorage.setItem('windhub_user_token', j.data.token);
      localStorage.setItem('windhub_user', JSON.stringify(j.data.user));
      return 'ok';
    })()`,
  });
  if (userLogin.result.value !== 'ok') throw new Error(`user login failed: ${userLogin.result.value}`);
  console.log('· user login ok');

  await check('anatomy', '/anatomy', { wait: 6000 });
  await check('lab', '/lab', { wait: 5000 });
  await check('knowledge', '/knowledge');
  if (articleSlug) await check('article-detail', `/knowledge/${articleSlug}`);
  await check('account', '/account', { wait: 3200 });
  await check('vip', '/vip', { wait: 3200 });

  // 登录后进入后台
  await goto('/admin/login');
  const login = await send('Runtime.evaluate', {
    awaitPromise: true, returnByValue: true,
    expression: `(async () => {
      const r = await fetch('/api/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username: 'admin', password: 'Wind@2027' }) });
      const j = await r.json();
      if (!j.ok) return JSON.stringify(j);
      localStorage.setItem('windhub_admin_token', j.data.token);
      localStorage.setItem('windhub_admin_user', JSON.stringify(j.data.admin));
      return 'ok';
    })()`,
  });
  if (login.result.value !== 'ok') throw new Error(`login failed: ${login.result.value}`);
  console.log('· admin login ok');

  await check('admin-dashboard', '/admin', { wait: 4800 });
  await check('admin-users', '/admin/users', { wait: 3200 });
  await check('admin-exhibits', '/admin/exhibits');
  await check('admin-exhibit-new', '/admin/exhibits/new');
  await check('admin-articles', '/admin/articles');
  await check('admin-article-new', '/admin/articles/new');
  await check('admin-categories', '/admin/categories');
  await check('admin-parts', '/admin/parts');
  await check('admin-records', '/admin/records');
  await check('admin-alarms', '/admin/alarms');
  await check('admin-media', '/admin/media');
  await check('admin-models', '/admin/models');
  await check('admin-sites', '/admin/sites');
  await check('admin-settings', '/admin/settings', { wait: 5200 });

  const bad = report.filter((r) => r.errors.length || !r.body || r.body < 30);
  console.log(`\n${bad.length ? `发现 ${bad.length} 个问题页面` : '全部页面通过（无 console error / 异常 / 4xx-5xx）'}`);
  for (const b of bad) console.log(JSON.stringify(b, null, 2));
  await writeFile(path.join(OUT, 'report.json'), JSON.stringify(report, null, 2));
  process.exitCode = bad.length ? 1 : 0;
} catch (err) {
  console.error('巡检失败：', err);
  process.exitCode = 1;
} finally {
  try { ws?.close(); } catch { /* ignore */ }
  chrome.kill();
  await rm(profile, { recursive: true, force: true }).catch(() => {});
}



