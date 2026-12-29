import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, access } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { createHash } from 'node:crypto';

const siteDir = fileURLToPath(new URL('../site/', import.meta.url));
const sitePath = rel => join(siteDir, rel);

const readSite = rel => readFile(sitePath(rel), 'utf8');
const [html, sw, manifestRaw, manifestEnRaw] = await Promise.all([
  readSite('index.html'),
  readSite('sw.js').catch(() => ''),
  readSite('manifest.webmanifest').catch(() => ''),
  readSite('manifest.en.webmanifest').catch(() => ''),
]);

const PNG_SIG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
async function pngDimensions(rel) {
  const buf = await readFile(sitePath(rel));
  assert.ok(buf.length > 24, `${rel} must be a real PNG`);
  assert.ok(buf.subarray(0, 8).equals(PNG_SIG), `${rel} must have a PNG signature`);
  assert.equal(buf.toString('ascii', 12, 16), 'IHDR', `${rel} must carry an IHDR chunk`);
  return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20), bytes: buf.length };
}

const parseManifest = (raw, name) => {
  assert.ok(raw, `site/${name} must exist`);
  return JSON.parse(raw);
};

test('manifests are valid JSON with the required PWA fields and distinct descriptions per language', () => {
  const manifest = parseManifest(manifestRaw, 'manifest.webmanifest');
  const manifestEn = parseManifest(manifestEnRaw, 'manifest.en.webmanifest');
  for (const [m, lang] of [[manifest, 'es'], [manifestEn, 'en']]) {
    assert.equal(m.name, 'Taller de Libros');
    assert.equal(m.short_name, 'Taller de Libros');
    assert.equal(m.lang, lang);
    assert.equal(m.dir, 'ltr');
    assert.equal(m.start_url, '/');
    assert.equal(m.scope, '/');
    assert.equal(m.display, 'standalone');
    assert.equal(m.background_color, '#f2ece0');
    assert.equal(m.theme_color, '#f2ece0');
    assert.equal(typeof m.description, 'string');
    assert.ok(m.description.trim().length > 0, `manifest.${lang} description must not be empty`);
  }
  assert.notEqual(manifest.description, manifestEn.description, 'manifest descriptions must differ by language');
  const metaDesc = html.match(/<meta name="description" content="([^"]*)">/);
  assert.ok(metaDesc, 'index.html must keep its meta description');
  assert.equal(manifest.description, metaDesc[1]);
  assert.equal(manifestEn.description, 'Build a print-ready book from your images: imposition, booklet, cut and stack, cover and PDF. All in your browser, nothing is uploaded.');
  assert.deepEqual(manifestEn.icons, manifest.icons, 'both manifests must share icons');
});

test('manifest icons exist with real PNG dimensions matching sizes and a maskable one', async () => {
  for (const [m, name] of [[parseManifest(manifestRaw, 'manifest.webmanifest'), 'es'], [parseManifest(manifestEnRaw, 'manifest.en.webmanifest'), 'en']]) {
    assert.ok(Array.isArray(m.icons) && m.icons.length >= 3, `${name} manifest must declare icons`);
    let maskable = 0;
    for (const icon of m.icons) {
      assert.equal(icon.type, 'image/png', `${icon.src} must be image/png`);
      assert.match(icon.src, /^icons\//, `${icon.src} must use a manifest-relative path`);
      const mSize = icon.sizes.match(/^(\d+)x(\d+)$/);
      assert.ok(mSize, `invalid sizes on ${icon.src}: ${icon.sizes}`);
      const dims = await pngDimensions(icon.src);
      assert.equal(dims.width, Number(mSize[1]), `${icon.src} width`);
      assert.equal(dims.height, Number(mSize[2]), `${icon.src} height`);
      if (String(icon.purpose || '').split(/\s+/).includes('maskable')) maskable++;
    }
    assert.ok(maskable >= 1, 'at least one icon must declare purpose maskable');
    const matchable = m.icons.some(i => i.sizes === '192x192');
    const big = m.icons.some(i => i.sizes === '512x512' && !String(i.purpose || '').includes('maskable'));
    assert.ok(matchable && big, 'manifest must declare 192 and 512 any icons');
  }
});

test('apple-touch-icon.png is a real 180x180 PNG', async () => {
  const dims = await pngDimensions('icons/apple-touch-icon.png');
  assert.equal(dims.width, 180);
  assert.equal(dims.height, 180);
});

test('index.html links both manifests by id and apple-touch-icon, and registers the service worker', () => {
  assert.match(html, /<link id="manifestLink" rel="manifest" href="manifest\.webmanifest">/);
  assert.match(html, /manifest\.en\.webmanifest/, 'the app script must switch to the English manifest');
  assert.match(html, /<link rel="apple-touch-icon" href="icons\/apple-touch-icon\.png">/);
  assert.match(html, /navigator\.serviceWorker\.register\('sw\.js'\)/);
});

test('service worker precache config is versioned and every entry exists in site/', async () => {
  assert.ok(sw, 'site/sw.js must exist');
  const block = sw.match(/\/\* sw-config:start \*\/([\s\S]*?)\/\* sw-config:end \*\//);
  assert.ok(block, 'sw.js must contain the sw-config block');
  const { SW_CACHE, SW_PRECACHE } = new Function(`${block[1]}\nreturn { SW_CACHE, SW_PRECACHE };`)();
  assert.match(SW_CACHE, /^taller-libros-v\d+$/);
  assert.ok(Array.isArray(SW_PRECACHE));
  for (const route of SW_PRECACHE) {
    const rel = route === '/' ? 'index.html' : route.replace(/^\//, '');
    await access(sitePath(rel));
  }
  const required = new Set([
    '/', '/index.html', '/core.mjs', '/404.html', '/favicon.svg', '/favicon.ico',
    '/manifest.webmanifest', '/manifest.en.webmanifest',
    '/fonts/bodoni-moda-latin.woff2', '/fonts/bodoni-moda-italic-latin.woff2',
    '/fonts/eb-garamond-latin.woff2', '/fonts/eb-garamond-italic-latin.woff2', '/fonts/jost-latin.woff2',
    '/icons/icon-192.png', '/icons/icon-512.png', '/icons/maskable-512.png', '/icons/apple-touch-icon.png',
  ]);
  for (const route of required) assert.ok(SW_PRECACHE.includes(route), `precache must include ${route}`);
});

test('service worker skips waiting, claims clients and falls back offline to /index.html', () => {
  assert.match(sw, /skipWaiting\s*\(/);
  assert.match(sw, /clients\.claim\s*\(/);
  assert.match(sw, /caches?\.match\(['"]\/index\.html['"]\)/);
});

test('CSP hashes stay in sync with the current inline scripts', async () => {
  const headers = await readFile(sitePath('_headers'), 'utf8');
  for (const rel of ['index.html', '404.html']) {
    const source = rel === 'index.html' ? html : await readSite('404.html');
    const script = source.match(/<script[^>]*>([\s\S]*?)<\/script>/)[1];
    const hash = createHash('sha256').update(script, 'utf8').digest('base64');
    assert.ok(headers.includes(`'sha256-${hash}'`), `_headers script-src hash must match the current inline script in ${rel}`);
  }
});
