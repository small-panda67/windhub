import { spawn } from 'node:child_process';
import os from 'node:os';
import path from 'node:path';

const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const PORT = 9444;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const profile = path.join(os.tmpdir(), `windhub-probe-${Date.now()}`);
const chrome = spawn(CHROME, ['--headless=new', '--no-first-run', '--use-angle=swiftshader',
  '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-extensions', '--mute-audio',
  `--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`, '--window-size=1440,1000', 'about:blank'], { stdio: 'ignore' });

for (let i = 0; i < 50; i += 1) {
  try { const r = await fetch(`http://127.0.0.1:${PORT}/json/version`); if (r.ok) break; } catch {}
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
await send('Page.navigate', { url: 'http://127.0.0.1:3210/anatomy' });
await sleep(4500);
const result = await send('Runtime.evaluate', { expression: `(() => {
  const a = window.__anatomy;
  if (!a) return { missing: true };
  const box = new a.THREE.Box3().setFromObject(a.parts.get('blade').group);
  const c = box.getCenter(new a.THREE.Vector3()).project(a.camera);
  return {
    children: a.scene.children.length,
    calls: a.renderer.info.render.calls,
    tris: a.renderer.info.render.triangles,
    size: [a.renderer.domElement.width, a.renderer.domElement.height],
    css: [a.renderer.domElement.clientWidth, a.renderer.domElement.clientHeight],
    camera: a.camera.position.toArray().map((n) => +n.toFixed(1)),
    target: a.controls.target.toArray().map((n) => +n.toFixed(1)),
    parts: a.parts.size,
    bladeVisible: a.parts.get('blade').group.visible,
    box: [box.min.toArray().map((n) => +n.toFixed(1)), box.max.toArray().map((n) => +n.toFixed(1))],
    ndc: c.toArray().map((n) => +n.toFixed(2)),
  };
})()`, returnByValue: true });
console.log(JSON.stringify(result.result.value, null, 2));
ws.close();
chrome.kill();

