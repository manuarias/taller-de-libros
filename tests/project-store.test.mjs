import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const html = await readFile(new URL('../site/index.html', import.meta.url), 'utf8');

const load = () => {
  const block = html.match(/\/\* project-store:start \*\/([\s\S]*?)\/\* project-store:end \*\//);
  assert.ok(block, 'index.html must contain the project-store helpers block');
  return new Function(`${block[1]}\nreturn { PROJ_DB, PROJ_VER, PROJ_META_KEY, normalizeProjectMeta, orderRecords, projectMetaOf, defaultCaption,
    projectPersistOps: typeof projectPersistOps === 'function' ? projectPersistOps : null,
    projectRestorePlan: typeof projectRestorePlan === 'function' ? projectRestorePlan : null,
    storeWarningText: typeof storeWarningText === 'function' ? storeWarningText : null };`)();
};

test('normalizeProjectMeta tolerates absent or corrupt data and cleans ids and captions', () => {
  const { normalizeProjectMeta } = load();

  for (const raw of [null, undefined, '', 'texto', 12, true, [], [1, 2], { order: 'x', captions: [] }]) {
    assert.deepEqual(normalizeProjectMeta(raw), { order: [], captions: {} }, `raw=${JSON.stringify(raw)}`);
  }

  const meta = normalizeProjectMeta({
    order: [3, '1', 3, 'x', null, '', 2.5, -1, '  7  ', {}],
    captions: { 3: 'Hola', 1: 7, '2': '', 4: null, 5: ['x'], '-1': 'última', x: 'no' },
  });
  assert.deepEqual(meta.order, [3, 1, -1, 7]);
  assert.deepEqual(meta.captions, { 3: 'Hola', '2': '', '-1': 'última' });

  const kept = normalizeProjectMeta({ order: [1], captions: { 1: 'A' }, extra: 'ignorado' });
  assert.deepEqual(kept, { order: [1], captions: { 1: 'A' } });
});

test('orderRecords applies the saved order, appends unknown records and drops unknown ids', () => {
  const { orderRecords } = load();
  const records = [{ id: 1, name: 'a' }, { id: 2, name: 'b' }, { id: 3, name: 'c' }];
  const ids = list => list.map(r => r.id);

  assert.deepEqual(ids(orderRecords(records, [3, 1])), [3, 1, 2]);
  assert.deepEqual(ids(orderRecords(records, [9, 2])), [2, 1, 3]);
  assert.deepEqual(ids(orderRecords(records, [2, 2, 1])), [2, 1, 3]);
  assert.deepEqual(ids(orderRecords(records, [])), [1, 2, 3]);
  assert.deepEqual(ids(orderRecords(records, null)), [1, 2, 3]);
  assert.deepEqual(ids(orderRecords(records)), [1, 2, 3]);
  assert.deepEqual(ids(orderRecords([{ id: '2', name: 'b' }, { id: '1', name: 'a' }], [1, 2])), [1, 2]);
  assert.deepEqual(orderRecords(null, [1]), []);
  assert.deepEqual(orderRecords([null, { id: 1 }, undefined], [1]).map(r => r.id), [1]);
  assert.notEqual(orderRecords(records, [1, 2, 3]), records, 'returns a new array');
  assert.deepEqual(ids(records), [1, 2, 3], 'does not mutate the input');
});

test('projectMetaOf stores the image order and the caption of every image id', () => {
  const { projectMetaOf } = load();
  assert.deepEqual(projectMetaOf([]), { order: [], captions: {} });
  assert.deepEqual(
    projectMetaOf([{ id: 4, caption: 'Lámina 4' }, { id: 2, caption: '' }, { id: 7 }]),
    { order: [4, 2, 7], captions: { 4: 'Lámina 4', 2: '' } },
  );
  assert.deepEqual(projectMetaOf([{ id: 1, caption: 5 }, { id: 2, caption: null }]), { order: [1, 2], captions: {} });
});

test('defaultCaption derives a caption from the file name', () => {
  const { defaultCaption } = load();
  assert.equal(defaultCaption('Lámina 1.jpg'), 'Lámina 1');
  assert.equal(defaultCaption('mi_foto-2.JPG'), 'mi foto 2');
  assert.equal(defaultCaption('sin-extension'), 'sin extension');
  assert.equal(defaultCaption(''), '');
  assert.equal(defaultCaption(null), '');
  assert.equal(defaultCaption(undefined), '');
});

test('project-store declares the L4 database and its two stores', () => {
  const { PROJ_DB, PROJ_VER, PROJ_META_KEY } = load();
  assert.equal(PROJ_DB, 'taller-libros');
  assert.equal(PROJ_VER, 1);
  assert.equal(PROJ_META_KEY, 'project');
  assert.match(html, /createObjectStore\('meta'\)/);
  assert.match(html, /createObjectStore\('images',\s*\{\s*keyPath:\s*'id'\s*\}\)/);
});

test('projectPersistOps: keeps blobs, puts new ids and deletes stored ids no longer present', () => {
  const { projectPersistOps } = load();
  assert.equal(typeof projectPersistOps, 'function', 'projectPersistOps helper must exist');

  const images = [
    { id: 1, name: 'a.jpg', blob: 'blob-a' },
    { id: 2, name: 'sin-blob.jpg', blob: null },
    { id: 3, name: 'c.jpg', blob: 'blob-c' },
  ];
  const ops = projectPersistOps(images, new Set([1, 2, 4]));
  assert.deepEqual([...ops.keep], [1, 3]);
  assert.deepEqual(ops.puts, [{ id: 3, name: 'c.jpg', blob: 'blob-c' }]);
  assert.deepEqual(ops.deletes, [2, 4]);

  const empty = projectPersistOps([], new Set([9]));
  assert.deepEqual([...empty.keep], []);
  assert.deepEqual(empty.puts, []);
  assert.deepEqual(empty.deletes, [9]);
});

test('projectRestorePlan: normalizes records, applies saved order and counts dropped ones', () => {
  const { projectRestorePlan } = load();
  assert.equal(typeof projectRestorePlan, 'function', 'projectRestorePlan helper must exist');

  const records = [
    { id: '2', name: 'dos', blob: 'B' },
    null,
    { id: 1, name: 'uno', blob: 'A' },
    { id: 'x', name: 'malo', blob: 'X' },
    { id: 3, name: 'sin blob' },
    { id: 4, name: null, blob: 'C' },
  ];
  const plan = projectRestorePlan(records, { order: [1, 4] });
  assert.deepEqual(plan.recs.map(r => r.id), [1, 4, 2]);
  assert.deepEqual(plan.recs[0], { id: 1, name: 'uno', blob: 'A' });
  assert.deepEqual(plan.recs[1], { id: 4, name: '', blob: 'C' });
  assert.equal(plan.dropped, records.length - plan.recs.length);
  assert.equal(plan.dropped, 3);

  const noMeta = projectRestorePlan([{ id: 2, name: 'b', blob: 'B' }, { id: 1, name: 'a', blob: 'A' }], null);
  assert.deepEqual(noMeta.recs.map(r => r.id), [2, 1]);
  assert.equal(noMeta.dropped, 0);

  for (const raw of [null, undefined, [], 'basura', 12, {}]) {
    const p = projectRestorePlan(raw, null);
    assert.deepEqual(p, { recs: [], dropped: 0 }, `raw=${JSON.stringify(raw)}`);
  }
});

test('storeWarningText: reports unavailability, restore gaps and save failures with precedence', () => {
  const { storeWarningText } = load();
  assert.equal(typeof storeWarningText, 'function', 'storeWarningText helper must exist');

  assert.equal(storeWarningText({ unavailable: true }),
    'No se pudo usar el guardado local: el proyecto no se conserva al recargar.');
  assert.equal(storeWarningText({ restoreFailed: 1 }),
    'No se pudieron restaurar 1 imagen guardada.');
  assert.equal(storeWarningText({ restoreFailed: 3 }),
    'No se pudieron restaurar 3 imágenes guardadas.');
  assert.equal(storeWarningText({ saveFailed: true }),
    'No se pudo guardar el proyecto en este navegador.');
  assert.equal(storeWarningText({}), '');
  assert.equal(storeWarningText({ unavailable: false, restoreFailed: 0, saveFailed: false }), '');
  assert.equal(storeWarningText({ unavailable: true, restoreFailed: 2, saveFailed: true }),
    'No se pudo usar el guardado local: el proyecto no se conserva al recargar.');
  assert.equal(storeWarningText({ restoreFailed: 2, saveFailed: true }),
    'No se pudieron restaurar 2 imágenes guardadas.');
});
