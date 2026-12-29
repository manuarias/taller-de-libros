import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';

const html = await readFile(new URL('../site/index.html', import.meta.url), 'utf8');
const html404 = await readFile(new URL('../site/404.html', import.meta.url), 'utf8');
const headers = await readFile(new URL('../site/_headers', import.meta.url), 'utf8');

const inlineScript = (source, name) => {
  const match = source.match(/<script[^>]*>([\s\S]*?)<\/script>/);
  assert.ok(match, `${name} must contain the inline script`);
  return match[1];
};
const sha256 = source => createHash('sha256').update(source, 'utf8').digest('base64');
const scriptHash = sha256(inlineScript(html, 'site/index.html'));
const script404Hash = sha256(inlineScript(html404, 'site/404.html'));

const cspLine = headers.split('\n').find(l => l.trim().startsWith('Content-Security-Policy:'));
assert.ok(cspLine, 'site/_headers must declare Content-Security-Policy');

test('CSP: script-src allows the current inline script hashes and self-hosted module, without unsafe-inline', () => {
  const scriptSrc = cspLine.match(/script-src ([^;]+)/);
  assert.ok(scriptSrc, 'CSP must declare script-src');
  assert.match(scriptSrc[1], new RegExp(`'sha256-${scriptHash.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}'`),
    'script-src must carry the sha256 of the current inline index.html script (update _headers after editing it)');
  assert.match(scriptSrc[1], new RegExp(`'sha256-${script404Hash.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}'`),
    'script-src must carry the sha256 of the current inline 404.html script (update _headers after editing it)');
  assert.match(scriptSrc[1], /'self'/, 'script-src must allow the same-origin core module');
  assert.doesNotMatch(scriptSrc[1], /'unsafe-inline'/, 'script-src must not allow unsafe-inline');
  assert.doesNotMatch(scriptSrc[1], /'unsafe-eval'/, 'script-src must not allow unsafe-eval');
});

test('CSP keeps the other directives tight and allows self-hosted fonts and data images', () => {
  assert.match(cspLine, /default-src 'none'/);
  assert.match(cspLine, /font-src 'self'/);
  assert.match(cspLine, /img-src 'self' blob: data:/);
  assert.match(cspLine, /base-uri 'none'/);
  assert.match(cspLine, /form-action 'none'/);
  assert.match(cspLine, /frame-ancestors 'none'/);
  assert.match(cspLine, /style-src 'unsafe-inline'/);
});

test('CSP allows self-hosted manifest and service worker', () => {
  assert.match(cspLine, /manifest-src 'self'/);
  assert.match(cspLine, /worker-src 'self'/);
  assert.match(cspLine, /connect-src 'self'/, 'service worker fetches its precache and navigation over connect-src');
});

test('no inline event handler attributes remain in the app or 404 markup', () => {
  for (const [name, source] of [['site/index.html', html], ['site/404.html', html404]]) {
    const handlers = [...source.matchAll(/\son[a-z]+\s*=\s*["']/g)].map(m => m[0].trim());
    assert.deepEqual(handlers, [], `inline handlers in ${name} would be blocked by the script-src hash: ${handlers.join(', ')}`);
  }
});
