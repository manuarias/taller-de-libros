import { spawn } from 'node:child_process';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const outDir = join(here, 'storyboard');
mkdirSync(outDir, { recursive: true });
const CHROME = process.env.CHROME || [
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/Applications/Chromium.app/Contents/MacOS/Chromium',
  '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser',
].find(p => existsSync(p));
if (!CHROME) throw new Error('No encontré Chrome. Pasá CHROME=/ruta/a/chrome.');
const PORT = 9341;
const profileDir = mkdtempSync(join(tmpdir(), 'libros-storyboard-'));
const chrome = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${PORT}`, `--user-data-dir=${profileDir}`,
  '--no-first-run', '--no-default-browser-check', '--disable-gpu', '--hide-scrollbars', 'about:blank'], { stdio: 'ignore' });
const sleep = ms => new Promise(r => setTimeout(r, ms));
let ws;
try {
  let wsUrl;
  for (let i = 0; i < 120 && !wsUrl; i++) {
    try { const l = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json(); wsUrl = l.find(t => t.type === 'page')?.webSocketDebuggerUrl; } catch {}
    if (!wsUrl) await sleep(100);
  }
  if (!wsUrl) throw new Error('Chrome no inició CDP');
  ws = new WebSocket(wsUrl);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  let id = 1; const pending = new Map(); const errors = [];
  ws.onmessage = ev => {
    const m = JSON.parse(ev.data);
    if (m.id) { const p = pending.get(m.id); pending.delete(m.id); m.error ? p.reject(new Error(JSON.stringify(m.error))) : p.resolve(m.result); return; }
    if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text);
  };
  const send = (method, params = {}) => new Promise((resolve, reject) => { const i = id++; pending.set(i, { resolve, reject }); ws.send(JSON.stringify({ id: i, method, params })); });
  const evalJs = async e => { const r = await send('Runtime.evaluate', { expression: e, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text); return r.result.value; };
  await send('Runtime.enable'); await send('Page.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 1920, height: 1080, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url: pathToFileURL(join(here, 'storyboard.html')).href });
  await evalJs(`new Promise(r => document.readyState === 'complete' ? r(true) : addEventListener('load', () => r(true)))`);
  await evalJs(`document.fonts ? document.fonts.ready.then(() => true) : true`);
  const n = await evalJs('showFrame(1)');
  for (let i = 1; i <= n; i++) {
    await evalJs(`showFrame(${i}); new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => r(true))))`);
    const shot = await send('Page.captureScreenshot', { format: 'png', clip: { x: 0, y: 0, width: 1920, height: 1080, scale: 1 } });
    writeFileSync(join(outDir, `frame-${String(i).padStart(2, '0')}.png`), Buffer.from(shot.data, 'base64'));
    console.log('frame', i);
  }
  if (errors.length) throw new Error(errors.join('; '));
  console.log('Listo:', outDir);
} finally {
  try { ws?.close(); } catch {}
  chrome.kill('SIGKILL');
  try { rmSync(profileDir, { recursive: true, force: true, maxRetries: 6, retryDelay: 120 }); } catch {}
}
