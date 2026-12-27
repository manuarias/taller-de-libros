import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const html = await readFile(new URL('../site/index.html', import.meta.url), 'utf8');
const block = html.match(/\/\* imposition:start \*\/([\s\S]*?)\/\* imposition:end \*\//);
assert.ok(block, 'index.html must contain the imposition core block');

const { imposePages, twoUpFrame } = new Function(`${block[1]}\nreturn { imposePages, twoUpFrame };`)();

const pages = sheets => sheets.map(sh => ({
  A: sh.A.map(i => i + 1),
  B: sh.B ? sh.B.map(i => i + 1) : null,
}));

test('booklet imposition puts outer pages on sheet 1 and nests in order', () => {
  assert.deepEqual(pages(imposePages(8, 'booklet')), [
    { A: [8, 1], B: [2, 7] },
    { A: [6, 3], B: [4, 5] },
  ]);
  assert.deepEqual(pages(imposePages(4, 'booklet')), [
    { A: [4, 1], B: [2, 3] },
  ]);
  assert.deepEqual(pages(imposePages(12, 'booklet')), [
    { A: [12, 1], B: [2, 11] },
    { A: [10, 3], B: [4, 9] },
    { A: [8, 5], B: [6, 7] },
  ]);
});

test('cut-and-stack imposition pairs each leaf front and back', () => {
  assert.deepEqual(pages(imposePages(8, 'stack')), [
    { A: [1, 3], B: [4, 2] },
    { A: [5, 7], B: [8, 6] },
  ]);
  assert.deepEqual(pages(imposePages(4, 'stack')), [
    { A: [1, 3], B: [4, 2] },
  ]);
  assert.deepEqual(pages(imposePages(12, 'stack')), [
    { A: [1, 3], B: [4, 2] },
    { A: [5, 7], B: [8, 6] },
    { A: [9, 11], B: [12, 10] },
  ]);
});

test('single-page mode pairs facing sides and leaves an odd last back empty', () => {
  assert.deepEqual(pages(imposePages(5, 'single')), [
    { A: [1], B: [2] },
    { A: [3], B: [4] },
    { A: [5], B: null },
  ]);
});

test('every page appears exactly once on 2-up sheets', () => {
  for (const mode of ['booklet', 'stack']) {
    for (const n of [4, 8, 12, 40]) {
      const flat = imposePages(n, mode).flatMap(sh => [...sh.A, ...(sh.B || [])]).sort((a, b) => a - b);
      assert.deepEqual(flat, Array.from({ length: n }, (_, i) => i), `${mode} n=${n}`);
      assert.equal(flat.length, n, `${mode} n=${n} has no duplicate pages`);
    }
  }
});

test('two A5 pages fit side by side on A4 and legal landscape, not on Letter', () => {
  assert.deepEqual(twoUpFrame(148, 210, [210, 297]), { w: 296, h: 210, pw: 297, ph: 210 });
  assert.deepEqual(twoUpFrame(148, 210, [215.9, 355.6]), { w: 296, h: 210, pw: 355.6, ph: 215.9 });
  assert.equal(twoUpFrame(148, 210, [215.9, 279.4]), null);
  assert.equal(twoUpFrame(210, 297, [210, 297]), null);
});

test('2-up layout keeps exact A5 size and centers the pair on A4', () => {
  const info = twoUpFrame(148, 210, [210, 297]);
  assert.equal(info.w, 296);
  assert.equal(info.h, 210);
  assert.equal(info.pw, 297);
  assert.equal(info.ph, 210);
  assert.deepEqual(twoUpFrame(210, 148, [210, 297]), null);
});

test('2-up rejects a page count that is not a multiple of 4 instead of duplicating pages', () => {
  assert.throws(() => imposePages(6, 'booklet'), /múltiplo de 4/);
  assert.throws(() => imposePages(6, 'stack'), /múltiplo de 4/);
});

test('every Cara B is the left-right page-flip mirror of Cara A', () => {
  const backs = {
    booklet: sh => [sh.A[1] + 1, sh.A[0] - 1],
    stack: sh => [sh.A[1] + 1, sh.A[0] + 1],
  };
  for (const mode of ['booklet', 'stack']) {
    for (const n of [8, 12, 40]) {
      imposePages(n, mode).forEach(sh => assert.deepEqual(sh.B, backs[mode](sh), `${mode} n=${n}`));
    }
  }
});

test('2-up boundaries: A5 on A4/A3 accepted; Carta, A4-on-A4 and 2x sq15 rejected', () => {
  assert.equal(twoUpFrame(148, 210, [215.9, 279.4]), null);
  assert.equal(twoUpFrame(210, 297, [210, 297]), null);
  assert.equal(twoUpFrame(150, 150, [210, 297]), null);
  const a4 = twoUpFrame(148, 210, [210, 297]);
  assert.deepEqual([a4.w, a4.h, a4.pw, a4.ph], [296, 210, 297, 210]);
  assert.deepEqual(twoUpFrame(210, 210, [297, 420]), { w: 420, h: 210, pw: 420, ph: 297 });
});

test('legacy stored booklet flag migrates to imposition and is dropped', () => {
  const m = html.match(/const stored = JSON\.parse[\s\S]*?delete s\.booklet;/);
  assert.ok(m, 'migration block present in index.html');
  const run = stored => new Function('localStorage', 'DEF', `${m[0]}\nreturn s;`)(
    { getItem: () => JSON.stringify(stored), setItem: () => {} }, { imposition: 'single' });
  assert.equal(run({ booklet: true }).imposition, 'booklet');
  assert.equal(run({ booklet: false }).imposition, 'single');
  assert.equal(run({ imposition: 'bogus' }).imposition, 'single');
  assert.equal('booklet' in run({ booklet: true }), false);
});
