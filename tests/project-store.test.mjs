import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const html = await readFile(new URL('../site/index.html', import.meta.url), 'utf8');

const load = () => {
  const block = html.match(/\/\* project-store:start \*\/([\s\S]*?)\/\* project-store:end \*\//);
  assert.ok(block, 'index.html must contain the project-store helpers block');
  return new Function(`${block[1]}\nreturn { PROJ_DB, PROJ_VER, PROJ_META_KEY, normalizeProjectMeta, orderRecords, projectMetaOf, defaultCaption };`)();
};
const lineWith = needle => {
  const line = html.split('\n').find(l => l.includes(needle));
  assert.ok(line, `index.html must contain a line with ${needle}`);
  return line;
};
const fnBody = name => {
  const m = html.match(new RegExp(`(?:async )?function ${name}\\([^)]*\\)[\\s\\S]*?\\n}`));
  assert.ok(m, `index.html must contain function ${name}`);
  return m[0];
};
const statement = (needle, end = '};') => {
  const i = html.indexOf(needle);
  assert.ok(i >= 0, `index.html must contain ${needle}`);
  const j = html.indexOf(end, i);
  return html.slice(i, j < 0 ? undefined : j + end.length);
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

test('persistence hooks: save on every relevant mutation and restore on boot', () => {
  const add = fnBody('addFiles'), samples = fnBody('samples'), restore = fnBody('restoreProject');

  assert.match(add, /persistProject\(\)/, 'adding files persists');
  assert.match(samples, /persistProject\(\)/, 'adding samples persists');
  assert.match(restore, /idbOpen\(\)/, 'restore opens the database');
  assert.match(restore, /URL\.createObjectURL/, 'restore creates fresh object URLs');

  const remove = lineWith("d.querySelector('.x').onclick");
  assert.match(remove, /revokeImg\(/, 'removing an image still revokes its URL');
  assert.match(remove, /persistProject\(\)/, 'removing an image persists');

  assert.match(lineWith("$('#sortName').onclick"), /persistProject\(\)/);
  assert.match(lineWith("$('#reverse').onclick"), /persistProject\(\)/);
  assert.match(statement('d.ondrop'), /persistProject\(\)/, 'drag & drop reorder persists');

  const clear = lineWith("$('#clear').onclick");
  assert.match(clear, /revokeImg/, 'vaciar still revokes every URL');
  assert.match(clear, /clearProjectStorage\(\)/, 'vaciar deletes the persisted project');

  assert.match(lineWith('cp.oninput'), /queueCaptionPersist\(\)/, 'caption edits are persisted (debounced)');
  assert.match(html, /\nproject\.ready = restoreProject\(\)\.then\(/, 'boot kicks off the restore before any save');
});
