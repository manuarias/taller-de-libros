import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const html = await readFile(new URL('../site/index.html', import.meta.url), 'utf8');

test('corrupt stored settings fall back to {} and valid objects pass through', () => {
  const block = html.match(/\/\* settings:start \*\/([\s\S]*?)\/\* settings:end \*\//);
  assert.ok(block, 'index.html must contain the safe settings loader block');
  const { safeStoredRaw, SETTINGS_VER, settingsPayload } =
    new Function(`${block[1]}\nreturn { safeStoredRaw, SETTINGS_VER, settingsPayload };`)();
  assert.equal(SETTINGS_VER, 1);
  const st = { size: 'a4', margin: 15, title: 'x' };
  const payload = JSON.parse(settingsPayload(st));
  assert.equal(payload.v, SETTINGS_VER);
  assert.deepEqual(payload, { size: 'a4', margin: 15, title: 'x', v: 1 });
  assert.equal(st.v, undefined, 'settingsPayload must not mutate the settings object');

  assert.equal(safeStoredRaw('{corrupto'), '{}');
  assert.equal(safeStoredRaw(''), '{}');
  assert.equal(safeStoredRaw(null), '{}');
  assert.equal(safeStoredRaw(undefined), '{}');
  assert.equal(safeStoredRaw('null'), '{}');
  assert.equal(safeStoredRaw('[]'), '{}');
  assert.equal(safeStoredRaw('[1,2]'), '{}');
  assert.equal(safeStoredRaw('"texto"'), '{}');
  assert.equal(safeStoredRaw('12'), '{}');
  assert.equal(safeStoredRaw('{"size":"a4"}'), '{"size":"a4"}');
  assert.deepEqual(JSON.parse(safeStoredRaw('{"size":"a4","margin":15}')), { size: 'a4', margin: 15 });
});

test('corrupt localStorage boots the migration block with defaults', () => {
  const m = html.match(/const stored = JSON\.parse[\s\S]*?delete s\.booklet;/);
  assert.ok(m, 'boot block present in index.html');
  const DEF = { size: 'a5', margin: 12, imposition: 'single' };
  const run = raw => new Function('localStorage', 'DEF', `${m[0]}\nreturn s;`)(
    { getItem: () => raw, setItem: () => {} }, DEF);
  assert.deepEqual(run('{corrupto'), DEF);
  assert.deepEqual(run(null), DEF);
  assert.deepEqual(run('[]'), DEF);
  assert.equal(run('{"booklet":true}').imposition, 'booklet');
});

test('settings version field is discarded on boot', () => {
  const m = html.match(/const stored = JSON\.parse[\s\S]*?delete s\.booklet;/);
  assert.ok(m, 'boot block present in index.html');
  const DEF = { size: 'a5', margin: 12, imposition: 'single', title: 'Cuaderno de imágenes' };
  const run = raw => new Function('localStorage', 'DEF', `${m[0]}\nreturn s;`)(
    { getItem: () => raw, setItem: () => {} }, DEF);
  const s = run('{"title":"x","v":1}');
  assert.equal(s.title, 'x');
  assert.equal('v' in s, false);
});

test('clampNum clamps to min/max and tolerates non-numeric input', () => {
  const block = html.match(/\/\* robustness:start \*\/([\s\S]*?)\/\* robustness:end \*\//);
  assert.ok(block, 'index.html must contain the robustness helpers block');
  const { clampNum, canvasPlan, MAX_CANVAS_PX } =
    new Function(`${block[1]}\nreturn { clampNum, canvasPlan, MAX_CANVAS_PX };`)();

  assert.equal(clampNum(999, 0, 60), 60);
  assert.equal(clampNum(-5, 0, 60), 0);
  assert.equal(clampNum(37, 0, 60), 37);
  assert.equal(clampNum('999', 0, 10), 10);
  assert.equal(clampNum(9.5, 0, 10), 9.5);
  assert.equal(clampNum(3, 0, 10), 3);
  assert.equal(clampNum('abc', 0, 60), 0);
  assert.equal(clampNum(NaN, 0, 60), 0);
  assert.equal(clampNum('', 0, 60), 0);
  assert.equal(clampNum(Infinity, 0, 60), 60);
  assert.equal(clampNum(-Infinity, 0, 60), 0);
  assert.equal(clampNum(999, null, 60), 60);
  assert.equal(clampNum(-5, null, 60), -5);
  assert.equal(clampNum(999, 0, null), 999);
  assert.equal(clampNum(0.5, 0, 10), 0.5);
  assert.equal(MAX_CANVAS_PX, 16777216);
});

test('canvasPlan leaves normal sizes untouched and caps oversized canvases', () => {
  const block = html.match(/\/\* robustness:start \*\/([\s\S]*?)\/\* robustness:end \*\//);
  assert.ok(block, 'index.html must contain the robustness helpers block');
  const { canvasPlan, MAX_CANVAS_PX } =
    new Function(`${block[1]}\nreturn { canvasPlan, MAX_CANVAS_PX };`)();

  const a4 = canvasPlan(210, 297, 300);
  assert.equal(a4.reduced, false);
  assert.equal(a4.w, 2480);
  assert.equal(a4.h, 3508);
  assert.equal(a4.dpi, 300);
  assert.equal(a4.requestedDpi, 300);
  assert.equal(a4.w * a4.h <= MAX_CANVAS_PX, true);

  const a3 = canvasPlan(297, 420, 300);
  assert.equal(a3.reduced, true);
  assert.ok(a3.w * a3.h <= MAX_CANVAS_PX, `A3 capped: ${a3.w * a3.h} <= ${MAX_CANVAS_PX}`);
  assert.ok(a3.w * a3.h > MAX_CANVAS_PX * 0.99, 'cap used close to the limit');
  assert.equal(a3.requestedDpi, 300);
  assert.equal(a3.dpi, Math.floor(Math.min(a3.w / (297 / 25.4), a3.h / (420 / 25.4))));
  assert.ok(a3.dpi >= 290 && a3.dpi < 300, `effective dpi ~294, got ${a3.dpi}`);
  assert.ok(Math.abs(a3.w / a3.h - 297 / 420) < 0.01, 'aspect ratio preserved');

  assert.equal(canvasPlan(297, 420, 150).reduced, false);
  assert.equal(canvasPlan(154, 216, 300).reduced, false);

  const custom = canvasPlan(100, 160, 300, 1000000);
  assert.equal(custom.reduced, true);
  assert.ok(custom.w * custom.h <= 1000000);
  assert.equal(custom.dpi, Math.floor(Math.min(custom.w / (100 / 25.4), custom.h / (160 / 25.4))));
});
