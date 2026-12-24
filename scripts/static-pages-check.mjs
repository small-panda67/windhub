import { spawn } from 'node:child_process';
import os from 'node:os';
import path from 'node:path';
import { rm } from 'node:fs/promises';

const chromePath = process.env.CHROME_PATH || 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const base = process.env.PAGES_BASE || '';
const origin = process.env.PAGES_ORIGIN || 'http://127.0.0.1:4173';
const port = 9344;
const profile = path.join(os.tmpdir(), `windhub-pages-${Date.now()}`);
const chrome = spawn(chromePath, [
  '--headless=new', '--no-first-run', '--disable-extensions', '--mute-audio',
  '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist',
  `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, '--window-size=1440,1000', 'about:blank',
], { stdio: 'ignore' });

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
for (let i = 0; i < 50; i += 1) {
  try { if ((await fetch(`http://127.0.0.1:${port}/json/version`)).ok) break; } catch { /* retry */ }
  await sleep(200);
}
const page = (await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()).find((item) => item.type === 'page');
const ws = new WebSocket(page.webSocketDebuggerUrl);
await new Promise((resolve, reject) => { ws.onopen = resolve; ws.onerror = reject; });
let sequence = 0;
const pending = new Map();
const runtimeErrors = [];
ws.onmessage = (event) => {
  const message = JSON.parse(event.data);
  if (message.method === 'Runtime.exceptionThrown') {
    runtimeErrors.push(message.params.exceptionDetails?.exception?.description || message.params.exceptionDetails?.text || 'runtime exception');
  }
  if (message.method === 'Runtime.consoleAPICalled' && message.params.type === 'error') {
    runtimeErrors.push(message.params.args?.map((item) => item.value ?? item.description ?? '').join(' ') || 'console error');
  }
  const task = pending.get(message.id);
  if (!task) return;
  pending.delete(message.id);
  message.error ? task.reject(new Error(message.error.message)) : task.resolve(message.result);
};
const send = (method, params = {}) => new Promise((resolve, reject) => {
  const id = ++sequence;
  pending.set(id, { resolve, reject });
  ws.send(JSON.stringify({ id, method, params }));
});
await send('Runtime.enable');
for (const route of ['/', '/exhibition', '/knowledge', '/anatomy', '/lab']) {
  runtimeErrors.length = 0;
  await send('Page.navigate', { url: `${origin}${base}${route}` });
  await sleep(route === '/lab' || route === '/anatomy' ? 6000 : 4000);
  const result = await send('Runtime.evaluate', {
    expression: `({ title: document.title, h1: document.querySelector('h1')?.innerText || '', text: document.body.innerText.length, html: document.querySelector('#app')?.innerHTML.slice(0, 160) || '', href: location.href })`,
    returnByValue: true,
  });
  const info = result.result.value;
  if (!info.text || info.text < 50) throw new Error(`${route} rendered too little text ${JSON.stringify(info)}`);
  if (runtimeErrors.length) throw new Error(`${route} browser errors: ${runtimeErrors.join(' | ')}`);
  console.log(`${route} · ${info.h1 || info.title} · ${info.text} chars`);
}
ws.close();
chrome.kill();
await rm(profile, { recursive: true, force: true }).catch(() => {});
