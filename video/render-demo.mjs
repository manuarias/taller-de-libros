import { spawn, execFileSync } from 'node:child_process';
import { mkdtempSync, writeFileSync, mkdirSync, rmSync, copyFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const htmlName = process.env.DEMO_HTML || 'demo-a5-a4.html';
const outName = process.env.DEMO_OUT || 'demo-a5-a4.mp4';
const posterName = process.env.DEMO_POSTER || 'demo-a5-a4-poster.png';
const htmlPath = join(here, htmlName);
const outPath = join(here, outName);
const posterPath = join(here, posterName);
const fps = 30;
const CHROME = process.env.CHROME || [
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/Applications/Chromium.app/Contents/MacOS/Chromium',
  '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser',
].find(p => existsSync(p));
const FFMPEG = process.env.FFMPEG || 'ffmpeg';
if (!CHROME) throw new Error('No encontré Chrome. Pasá CHROME=/ruta/a/chrome.');

const framesDir = mkdtempSync(join(tmpdir(), 'libros-demo-frames-'));
const profileDir = mkdtempSync(join(tmpdir(), 'libros-demo-chrome-'));
const PORT = 9340;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const chrome = spawn(CHROME, [
  '--headless=new', `--remote-debugging-port=${PORT}`, `--user-data-dir=${profileDir}`,
  '--no-first-run', '--no-default-browser-check', '--disable-gpu', '--hide-scrollbars',
  '--force-device-scale-factor=1', '--allow-file-access-from-files', 'about:blank',
], { stdio: 'ignore' });

let ws;
try {
  let wsUrl;
  for (let i = 0; i < 120 && !wsUrl; i++) {
    try {
      const list = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json();
      wsUrl = list.find(t => t.type === 'page')?.webSocketDebuggerUrl;
    } catch {}
    if (!wsUrl) await sleep(100);
  }
  if (!wsUrl) throw new Error('Chrome no inició el debugger');
  ws = new WebSocket(wsUrl);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  let id = 1;
  const pending = new Map();
  const errors = [];
  ws.onmessage = ev => {
    const m = JSON.parse(ev.data);
    if (m.id) {
      const p = pending.get(m.id); pending.delete(m.id);
      if (m.error) p.reject(new Error(JSON.stringify(m.error))); else p.resolve(m.result);
      return;
    }
    if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text);
    if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') errors.push('console.error');
  };
  const send = (method, params = {}) => new Promise((resolve, reject) => {
    const i = id++; pending.set(i, { resolve, reject });
    ws.send(JSON.stringify({ id: i, method, params }));
  });
  const evalJs = async expression => {
    const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true, userGesture: true });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
    return r.result.value;
  };
  await send('Runtime.enable');
  await send('Page.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 1080, height: 1920, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url: pathToFileURL(htmlPath).href + '?render=1' });
  await evalJs(`new Promise(r => document.readyState === 'complete' ? r(true) : addEventListener('load', () => r(true)))`);
  const duration = await evalJs('window.DURATION');
  const total = Math.round(duration * fps);
  const posterFrame = Math.round(2.94 * fps);
  console.log(`Renderizando ${total} frames (${duration}s a ${fps} fps)…`);
  for (let i = 0; i < total; i++) {
    const t = i / fps;
    await evalJs(`renderAt(${t}); new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => r(true))))`);
    const shot = await send('Page.captureScreenshot', { format: 'png', clip: { x: 0, y: 0, width: 1080, height: 1920, scale: 1 } });
    const file = join(framesDir, `f_${String(i).padStart(4, '0')}.png`);
    writeFileSync(file, Buffer.from(shot.data, 'base64'));
    if (i === posterFrame) copyFileSync(file, posterPath);
    if (i % 30 === 0) process.stdout.write(`  ${i}/${total}\n`);
  }
  if (errors.length) throw new Error('Errores en la página: ' + errors.join('; '));
  console.log('Codificando MP4…');
  execFileSync(FFMPEG, [
    '-y', '-framerate', String(fps), '-i', join(framesDir, 'f_%04d.png'),
    '-c:v', 'libx264', '-preset', 'slow', '-crf', '17', '-pix_fmt', 'yuv420p',
    '-profile:v', 'high', '-level', '4.2', '-movflags', '+faststart', '-an', outPath,
  ], { stdio: 'inherit' });
  console.log('Listo:', outPath);
  console.log('Póster:', posterPath);
} finally {
  try { ws?.close(); } catch {}
  chrome.kill('SIGKILL');
  rmSync(framesDir, { recursive: true, force: true });
  try { rmSync(profileDir, { recursive: true, force: true, maxRetries: 6, retryDelay: 120 }); } catch {}
}
