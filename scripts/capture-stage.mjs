import { spawn } from 'node:child_process';
import { writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const PORT = 9445;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const profile = path.join(os.tmpdir(), `windhub-stage-${Date.now()}`);
const chrome = spawn(CHROME, ['--headless=new', '--hide-scrollbars', '--no-first-run', '--use-angle=swiftshader',
  '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-extensions', '--mute-audio',
  `--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`, '--window-size=1440,1000', 'about:blank'], { stdio: 'ignore' });

for (let i = 0; i < 50; i += 1) {
  try { const r = await fetch(`http://127.0.0.1:${PORT}/json/version`); if (r.ok) break; } catch { /* retry */ }
  await sleep(200);
}
const list = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json();
const page = list.find((t) => t.type === 'page');
const ws = new WebSocket(page.webSocketDebuggerUrl);
await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
let seq = 0;
const pending = new Map();
ws.onmessage = (e) => {
  const m = JSON.parse(e.data);
  if (m.id && pending.has(m.id)) { const p = pending.get(m.id); pending.delete(m.id); m.error ? p.rej(new Error(m.error.message)) : p.res(m.result); }
};
const send = (method, params = {}) => new Promise((res, rej) => { const id = ++seq; pending.set(id, { res, rej }); ws.send(JSON.stringify({ id, method, params })); });
await send('Page.enable');
await send('Runtime.enable');
await send('Page.navigate', { url: 'http://127.0.0.1:3210/scene' });
await sleep(5000);
const info = await send('Runtime.evaluate', { expression: `(() => {
  document.querySelector('#flow-stage')?.scrollIntoView({ block: 'start' });
  const canvas = document.querySelector('.wfv-stage canvas');
  const stage = document.querySelector('#flow-stage');
  return {
    scrollY: window.scrollY,
    stage: stage ? stage.getBoundingClientRect().toJSON() : null,
    canvas: canvas ? canvas.getBoundingClientRect().toJSON() : null,
    title: document.querySelector('h1')?.innerText,
    labels: document.querySelectorAll('.wfv-label').length,
  };
})()`, returnByValue: true });
console.log(JSON.stringify(info.result.value, null, 2));
await sleep(2500);
const shot = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false });
await writeFile('docs/screenshots/scene-stage.png', Buffer.from(shot.data, 'base64'));
ws.close();
chrome.kill();

