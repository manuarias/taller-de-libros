import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const html = await readFile(new URL('../site/index.html', import.meta.url), 'utf8');

const load = () => {
  const block = html.match(/\/\* templates:start \*\/([\s\S]*?)\/\* templates:end \*\//);
  assert.ok(block, 'index.html must contain the templates helpers block');
  return new Function(`${block[1]}\nreturn { TEMPLATE_KEYS, templateConfig, normalizeTemplates, applyTemplateConfig };`)();
};

const defMatch = html.match(/const DEF = (\{[\s\S]*?\});/);
assert.ok(defMatch, 'index.html must declare DEF');
const DEF = new Function(`return ${defMatch[1]};`)();
const FORMAT_KEYS = Object.keys(DEF).filter(k => !['title', 'subtitle', 'author', 'dedication', 'zoom'].includes(k));

test('TEMPLATE_KEYS lists every format/design/print key and excludes texts and zoom', () => {
  const { TEMPLATE_KEYS } = load();
  assert.ok(Array.isArray(TEMPLATE_KEYS));
  assert.deepEqual(TEMPLATE_KEYS, FORMAT_KEYS);
  for (const k of ['title', 'subtitle', 'author', 'dedication', 'zoom']) {
    assert.ok(!TEMPLATE_KEYS.includes(k), `${k} must not be part of a template`);
  }
  for (const k of ['size', 'orient', 'margin', 'bleed', 'imposition', 'pad4', 'layout', 'fit', 'gap', 'pageBg',
    'captions', 'pageNumbers', 'guides', 'cover', 'coverFromFirst', 'coverStyle', 'font', 'coverBg', 'titlePage',
    'endpapers', 'dpi', 'target', 'paper', 'minMargin', 'marks']) {
    assert.ok(TEMPLATE_KEYS.includes(k), `${k} must be in TEMPLATE_KEYS`);
  }
});

test('templateConfig copies only template keys into a new object', () => {
  const { TEMPLATE_KEYS, templateConfig } = load();
  const st = { ...DEF, extra: 'no', v: 1 };
  const cfg = templateConfig(st);
  assert.notEqual(cfg, st);
  assert.deepEqual(Object.keys(cfg), TEMPLATE_KEYS);
  for (const k of TEMPLATE_KEYS) assert.equal(cfg[k], st[k]);
  assert.equal(cfg.title, undefined);
  assert.equal(cfg.subtitle, undefined);
  assert.equal(cfg.author, undefined);
  assert.equal(cfg.dedication, undefined);
  assert.equal(cfg.zoom, undefined);
  assert.equal(cfg.extra, undefined);

  cfg.margin = 99;
  assert.equal(st.margin, DEF.margin, 'templateConfig must not mutate its input or share references');
});

test('normalizeTemplates tolerates absent, corrupt and non-array data', () => {
  const { normalizeTemplates } = load();
  for (const raw of [null, undefined, '', '   ', 'texto', '{corrupto', '{}', '{"name":"x"}', '12', 'true', 'null']) {
    assert.deepEqual(normalizeTemplates(raw), [], `raw=${JSON.stringify(raw)}`);
  }
});

test('normalizeTemplates drops invalid entries and cleans name and config', () => {
  const { normalizeTemplates } = load();
  const raw = JSON.stringify([
    null,
    42,
    'texto',
    [],
    { config: { margin: 10 } },
    { name: '', config: { margin: 10 } },
    { name: '   ', config: { margin: 10 } },
    { name: 7, config: { margin: 10 } },
    { name: 'Sin config' },
    { name: 'Config null', config: null },
    { name: 'Config array', config: [] },
    { name: 'Config texto', config: 'x' },
    {
      name: '  Libro A5  ',
      config: {
        size: 'a5', margin: 12, pad4: true, extra: 'ignorado',
        title: 'no', nested: { a: 1 }, list: [1], nil: null,
      },
    },
    { name: 'x'.repeat(60), config: { margin: 8 } },
  ]);
  const list = normalizeTemplates(raw);
  assert.equal(list.length, 2);
  assert.deepEqual(list[0], { name: 'Libro A5', config: { size: 'a5', margin: 12, pad4: true } });
  assert.equal(list[1].name.length, 40);
  assert.equal(list[1].name, 'x'.repeat(40));
  assert.deepEqual(list[1].config, { margin: 8 });
});

test('normalizeTemplates dedupes by name keeping the last occurrence and its order', () => {
  const { normalizeTemplates } = load();
  const raw = JSON.stringify([
    { name: 'A', config: { margin: 1 } },
    { name: 'B', config: { margin: 2 } },
    { name: 'C', config: { margin: 3 } },
    { name: 'A', config: { margin: 10 } },
  ]);
  const list = normalizeTemplates(raw);
  assert.deepEqual(list.map(t => t.name), ['B', 'C', 'A']);
  assert.deepEqual(list.find(t => t.name === 'A').config, { margin: 10 });
  assert.deepEqual(list.find(t => t.name === 'B').config, { margin: 2 });
});

test('normalizeTemplates keeps at most the last 50 templates', () => {
  const { normalizeTemplates } = load();
  const entries = Array.from({ length: 55 }, (_, i) => ({ name: `t${i + 1}`, config: { margin: i + 1 } }));
  const list = normalizeTemplates(JSON.stringify(entries));
  assert.equal(list.length, 50);
  assert.equal(list[0].name, 't6');
  assert.equal(list[0].config.margin, 6);
  assert.equal(list[49].name, 't55');
  assert.equal(list[49].config.margin, 55);

  const exact = normalizeTemplates(JSON.stringify(entries.slice(0, 50)));
  assert.equal(exact.length, 50);
});

test('applyTemplateConfig applies valid values and ignores invalid ones without mutating st', () => {
  const { TEMPLATE_KEYS, applyTemplateConfig } = load();
  const st = { ...DEF };
  const cfg = {
    size: 'a4', orient: 'landscape', margin: 20, bleed: 5, imposition: 'booklet', pad4: true,
    layout: 'duo', fit: 'cover', gap: 12, pageBg: '#A1b2C3', captions: true, pageNumbers: false,
    guides: false, cover: false, coverFromFirst: false, coverStyle: 'framed',
    coverPos: 'top', coverAlign: 'right', coverTitleSize: 'large', font: 'body',
    coverBg: '#000000', titlePage: false, endpapers: false, dpi: '150', target: 'press',
    paper: 'a3', minMargin: 10, marks: false,
  };
  const out = applyTemplateConfig(st, cfg, DEF);
  assert.notEqual(out, st);
  for (const k of TEMPLATE_KEYS) assert.equal(out[k], cfg[k], `${k} must be applied`);
  assert.deepEqual(st, DEF, 'st must not be mutated');
});

test('applyTemplateConfig rejects bad types, allowlist values, colors and ignores unknown keys', () => {
  const { applyTemplateConfig } = load();
  const st = { ...DEF };
  const cfg = {
    size: 'a9', orient: 'diagonal', imposition: 'folded', layout: 'trio', fit: 'stretch',
    coverStyle: 'borderless', font: 'comic', dpi: 150, target: 'cloud', paper: 'a5',
    pageBg: '#fff', coverBg: 'red', margin: '20', bleed: null, gap: true,
    pad4: 'true', captions: 1, guides: 0, titlePage: null,
    minMargin: NaN, marks: [],
    unknown: 'x', title: 'cambiado', zoom: 2,
  };
  const out = applyTemplateConfig(st, cfg, DEF);
  assert.deepEqual(out, st);
  assert.equal(out.title, DEF.title);
  assert.equal(out.zoom, DEF.zoom);
  assert.equal('unknown' in out, false);

  const nonFinite = applyTemplateConfig(st, { margin: Infinity, bleed: -Infinity }, DEF);
  assert.deepEqual(nonFinite, st);
});

test('applyTemplateConfig clamps numeric fields to their valid ranges', () => {
  const { applyTemplateConfig } = load();
  const st = { ...DEF };
  const out = applyTemplateConfig(st, { margin: 999, bleed: -3, gap: 50, minMargin: 100 }, DEF);
  assert.equal(out.margin, 60);
  assert.equal(out.bleed, 0);
  assert.equal(out.gap, 30);
  assert.equal(out.minMargin, 25);

  const low = applyTemplateConfig(st, { margin: -1, bleed: 20, gap: 0, minMargin: -2 }, DEF);
  assert.equal(low.margin, 0);
  assert.equal(low.bleed, 10);
  assert.equal(low.gap, 0);
  assert.equal(low.minMargin, 0);
});

test('applyTemplateConfig accepts band cover style and layout keys, rejects invalid values', () => {
  const { applyTemplateConfig } = load();
  const st = { ...DEF };
  const out = applyTemplateConfig(st, {
    coverStyle: 'band', coverPos: 'center', coverAlign: 'center', coverTitleSize: 'small',
  }, DEF);
  assert.equal(out.coverStyle, 'band');
  assert.equal(out.coverPos, 'center');
  assert.equal(out.coverAlign, 'center');
  assert.equal(out.coverTitleSize, 'small');
  assert.equal(out.font, st.font);

  const invalid = applyTemplateConfig(st, {
    coverStyle: 'borderless', coverPos: 'left', coverAlign: 'top', coverTitleSize: 'huge',
  }, DEF);
  assert.deepEqual(invalid, st);

  const wrongTypes = applyTemplateConfig(st, {
    coverStyle: 1, coverPos: null, coverAlign: true, coverTitleSize: ['large'],
  }, DEF);
  assert.deepEqual(wrongTypes, st);
});

test('applyTemplateConfig tolerates null or missing cfg and keeps st values', () => {
  const { applyTemplateConfig } = load();
  const st = { ...DEF, margin: 17 };
  for (const cfg of [null, undefined, {}, 'texto', [], 7]) {
    const out = applyTemplateConfig(st, cfg, DEF);
    assert.deepEqual(out, st, `cfg=${JSON.stringify(cfg)}`);
    assert.notEqual(out, st, 'always returns a new object');
  }
});
