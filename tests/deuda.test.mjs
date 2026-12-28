import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const html = await readFile(new URL('../site/index.html', import.meta.url), 'utf8');

const extract = name => {
  const m = html.match(new RegExp(`/\\* ${name}:start \\*/([\\s\\S]*?)/\\* ${name}:end \\*/`));
  assert.ok(m, `index.html must contain the ${name} block`);
  return m[1];
};

const sleep = ms => new Promise(r => setTimeout(r, ms));

const { debounce } = new Function(`${extract('debounce')}\nreturn { debounce };`)();

test('debounce collapses rapid calls and runs with the latest arguments', async () => {
  const calls = [];
  const fn = debounce((...args) => calls.push(args), 25);
  fn('a', 1);
  fn('b', 2);
  fn('c', 3);
  assert.deepEqual(calls, [], 'nothing runs before the delay');
  await sleep(60);
  assert.deepEqual(calls, [['c', 3]]);
});

test('debounce reschedules a pending call when another one arrives', async () => {
  const calls = [];
  const fn = debounce(v => calls.push(v), 40);
  fn(1);
  await sleep(20);
  fn(2);
  await sleep(20);
  assert.deepEqual(calls, [], 'pending call was rescheduled');
  await sleep(50);
  assert.deepEqual(calls, [2]);
});

test('debounce.cancel prevents the pending call', async () => {
  const calls = [];
  const fn = debounce(v => calls.push(v), 20);
  fn('x');
  fn.cancel();
  await sleep(45);
  assert.deepEqual(calls, []);
  fn('y');
  await sleep(45);
  assert.deepEqual(calls, ['y'], 'wrapper still works after cancel');
});

const { esc } = new Function(`${extract('escape')}\nreturn { esc };`)();

test('esc escapes &, <, >, double quotes and single quotes', () => {
  assert.equal(esc('<a href="x">\'&\'</a>'), '&lt;a href=&quot;x&quot;&gt;&#39;&amp;&#39;&lt;/a&gt;');
  assert.equal(esc('texto & más <ok>'), 'texto &amp; más &lt;ok&gt;');
});

test('low-resolution count is not stored as an expando on DOM nodes', () => {
  assert.doesNotMatch(html, /\._low\b/, 'index.html must not use the _low expando anymore');
});
