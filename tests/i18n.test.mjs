import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { LANGS, DEFAULT_LANG, MESSAGES, t } from '../site/i18n.mjs';
import { DEF, storeWarningText } from '../site/core.mjs';

const html = await readFile(new URL('../site/index.html', import.meta.url), 'utf8');
const html404 = await readFile(new URL('../site/404.html', import.meta.url), 'utf8');

test('i18n dictionaries declare both languages with identical, non-empty string keys', () => {
  assert.deepEqual(LANGS, ['es', 'en']);
  assert.equal(DEFAULT_LANG, 'es');
  for (const lang of LANGS) {
    assert.ok(MESSAGES[lang] && typeof MESSAGES[lang] === 'object', `MESSAGES.${lang} must exist`);
  }
  const esKeys = Object.keys(MESSAGES.es).sort();
  const enKeys = Object.keys(MESSAGES.en).sort();
  assert.deepEqual(esKeys, enKeys, 'es and en must have the exact same keys');
  for (const lang of LANGS) {
    for (const [key, value] of Object.entries(MESSAGES[lang])) {
      assert.equal(typeof value, 'string', `${lang}.${key} must be a string`);
      assert.ok(value.trim().length > 0, `${lang}.${key} must not be empty`);
    }
  }
});

test('t interpolates {n}/{name} vars and falls back to es and to the key', () => {
  assert.equal(t('es', 'stats.images'), 'imágenes');
  assert.equal(t('en', 'stats.images'), 'images');
  assert.equal(t('es', 'sample.name', { n: 3 }), 'Lámina 3');
  assert.equal(t('en', 'sample.name', { n: 3 }), 'Plate 3');
  assert.equal(t('es', 'templates.saved', { name: 'A5' }), 'Plantilla guardada: A5');
  assert.equal(t('en', 'templates.saved', { name: 'A5' }), 'Template saved: A5');
  assert.equal(t('es', 'templates.limit', { max: 50 }), 'Ya hay 50 plantillas guardadas: eliminá una para guardar otra.');
  assert.equal(t('es', 'templates.saved', { name: 'x', extra: 'y' }), 'Plantilla guardada: x');

  assert.equal(t('fr', 'stats.images'), 'imágenes', 'unknown lang falls back to es');
  assert.equal(t(undefined, 'stats.images'), 'imágenes');
  assert.equal(t('es', 'no.such.key'), 'no.such.key', 'unknown key returns the key');
  assert.equal(t('en', 'no.such.key'), 'no.such.key');
  assert.equal(t('fr', 'no.such.key'), 'no.such.key');
  assert.equal(t('es', 'no.such.key', { n: 1 }), 'no.such.key');
});

test('storeWarningText keeps the exact Spanish messages and translates to English', () => {
  assert.equal(DEF.lang, 'es');
  assert.equal(storeWarningText({ unavailable: true }),
    'No se pudo usar el guardado local: el proyecto no se conserva al recargar.');
  assert.equal(storeWarningText({ restoreFailed: 1 }),
    'No se pudieron restaurar 1 imagen guardada.');
  assert.equal(storeWarningText({ restoreFailed: 3 }),
    'No se pudieron restaurar 3 imágenes guardadas.');
  assert.equal(storeWarningText({ saveFailed: true }),
    'No se pudo guardar el proyecto en este navegador.');
  assert.equal(storeWarningText({}, 'en'), '');

  for (const st of [{ unavailable: true }, { restoreFailed: 1 }, { restoreFailed: 4 }, { saveFailed: true }]) {
    const es = storeWarningText(st, 'es');
    const en = storeWarningText(st, 'en');
    assert.ok(es.length > 0 && en.length > 0, `both languages must render ${JSON.stringify(st)}`);
    assert.notEqual(en, es, `English must differ from Spanish for ${JSON.stringify(st)}`);
  }
  assert.equal(storeWarningText({ unavailable: true }, 'en'),
    'Local saving is unavailable: the project will not be kept when you reload.');
  assert.equal(storeWarningText({ restoreFailed: 1 }, 'en'), 'Could not restore 1 saved image.');
  assert.equal(storeWarningText({ restoreFailed: 2 }, 'en'), 'Could not restore 2 saved images.');
  assert.equal(storeWarningText({ saveFailed: true }, 'en'),
    'The project could not be saved in this browser.');
});

test('storeWarningText ignores extra state fields such as html and precedence holds in both languages', () => {
  const plain = { unavailable: true };
  const withHtml = { unavailable: true, html: '<b>hola</b>' };
  assert.equal(storeWarningText(withHtml), storeWarningText(plain));
  assert.equal(storeWarningText(withHtml, 'en'), storeWarningText(plain, 'en'));
  assert.equal(storeWarningText({ unavailable: true, restoreFailed: 2, saveFailed: true }, 'en'),
    storeWarningText({ unavailable: true }, 'en'));
  assert.equal(storeWarningText({ restoreFailed: 2, saveFailed: true }, 'en'),
    storeWarningText({ restoreFailed: 2 }, 'en'));
  for (const lang of LANGS) {
    assert.ok(!storeWarningText({ saveFailed: true, html: '<b>x</b>' }, lang).includes('<b>'),
      'html field must never leak into the warning text');
  }
});

test('every static data-i18n* key and literal t(...) key in index.html and 404.html exists in both dictionaries', () => {
  const keys = new Set();
  for (const source of [html, html404]) {
    for (const m of source.matchAll(/\bdata-i18n(?:-html|-placeholder|-aria-label|-title)?\s*=\s*"([^"]+)"/g)) {
      keys.add(m[1]);
    }
    // (?<![\w$]) keeps the match on the real t(...) helper, not on identifiers ending in "t(" (e.g. storeWarningText(...))
    for (const m of source.matchAll(/(?<![\w$])t\([^,()]+,\s*['"]([A-Za-z0-9_.-]+)['"]/g)) keys.add(m[1]);
    for (const m of source.matchAll(/(?<![\w$])t\([^,()]+,\s*[^,()]+\?\s*['"]([^'"]+)['"]\s*:\s*['"]([^'"]+)['"]/g)) {
      keys.add(m[1]);
      keys.add(m[2]);
    }
  }
  assert.ok(keys.size >= 100, `expected a substantial set of i18n keys, got ${keys.size}`);
  for (const key of [...keys].sort()) {
    for (const lang of LANGS) {
      assert.ok(Object.prototype.hasOwnProperty.call(MESSAGES[lang], key),
        `missing i18n key "${key}" in ${lang}`);
    }
  }
});

test('i18n dictionaries cover the drawn-language words used by the dynamic UI', () => {
  // keys that must exist so the UI can switch completely (literal names to keep the check stable)
  const required = [
    'app.title', 'app.description', 'app.noscript', 'app.privacy',
    'a11y.language', 'a11y.love', 'brand.tagline', 'brand.jump', 'credit.made', 'credit.by',
    'templates.heading', 'templates.save', 'templates.note', 'templates.empty', 'templates.apply',
    'templates.remove', 'templates.applied', 'templates.saved', 'templates.limit',
    'templates.confirmRemove', 'templates.confirmReplace', 'templates.storeFailed',
    'section1.heading', 'section1.dropTitle', 'section1.fileWarn.one', 'section1.fileWarn.other',
    'section2.heading', 'section3.heading', 'section4.heading', 'section5.heading',
    'button.prepare', 'button.prepareAgain', 'button.savePdf', 'button.print', 'button.openPdf',
    'stats.images', 'stats.pages', 'stats.sheets', 'stats.duplex', 'stats.singleSide', 'stats.mmTrim',
    'stats.lowres', 'tabs.pages', 'tabs.sheets', 'zoom.label', 'lowres.badge',
    'empty.title', 'empty.text', 'empty.pick', 'empty.sample',
    'pages.cover', 'pages.back', 'pages.title', 'pages.text', 'pages.blank',
    'thumbs.remove', 'thumbs.moveBefore', 'thumbs.moveAfter', 'thumbs.cover', 'thumbs.lowres',
    'sample.name', 'sheets.badge', 'sheets.cardHead', 'sheets.noBack', 'sheets.legend',
    'faces.bookletA', 'faces.bookletB', 'faces.stackA', 'faces.stackB', 'faces.singleA', 'faces.singleB',
    'sheetRole.single', 'sheetRole.bookletOnly', 'sheetRole.bookletOuter', 'sheetRole.bookletCenter',
    'sheetRole.bookletInner', 'sheetRole.stackTop', 'sheetRole.stackUnder',
    'guide.card1Home', 'guide.card1Press', 'guide.card2', 'guide.card3',
    'guide.warnPrinter', 'guide.warnBleed', 'guide.warnMargin', 'guide.warnFix',
    'assembly.booklet.1', 'assembly.booklet.2', 'assembly.booklet.3', 'assembly.booklet.4',
    'assembly.stack.1', 'assembly.stack.5', 'assembly.single.1', 'assembly.single.3',
    'wiz.prev', 'wiz.next', 'wiz.sheetOf', 'wiz.printA', 'wiz.printB', 'wiz.printedAgain',
    'wiz.doneSheet', 'wiz.afterSheet', 'wiz.doneLast', 'wiz.afterLast', 'wiz.control',
    'flip.sideA', 'flip.sideB', 'flip.noBack', 'flip.topEdge', 'flip.sameTopEdge', 'flip.turn',
    'imp.note.booklet', 'imp.note.stack', 'imp.note.single', 'imp.note.noFit', 'imp.note.fitsHome',
    'imp.note.pdf', 'imp.note.fold', 'imp.note.cut', 'imp.orient.horizontal', 'imp.orient.vertical',
    'print.flip.short', 'print.flip.long', 'print.orient.landscape', 'print.orient.portrait',
    'print.note.impossible', 'print.note.home.two', 'print.note.home.one', 'print.note.press.two',
    'print.note.press.one', 'print.scale.real', 'print.scale.reduced', 'print.note.marks',
    'print.mode.booklet', 'print.mode.stack', 'print.note.bleed',
    'ready.info', 'ready.sheetsHome', 'ready.sheets', 'ready.extra.two', 'ready.extra.scaled', 'ready.dpi',
    'pdf.preparing', 'pdf.error.noFit', 'pdf.error.noCanvas', 'pdf.error.noImage', 'pdf.error.prepare',
    'pdf.error.blockedTab', 'pdf.name.booklet', 'pdf.name.stack', 'pdf.defaultName',
    'confirm.clearAll', 'store.unavailable', 'store.restoreFailed.one', 'store.restoreFailed.other',
    'store.saveFailed',
    'e404.title', 'e404.aria', 'e404.stamp', 'e404.kick', 'e404.sub', 'e404.cta',
    'e404.foot', 'e404.made', 'e404.love', 'e404.by',
  ];
  for (const key of required) {
    for (const lang of LANGS) {
      assert.ok(Object.prototype.hasOwnProperty.call(MESSAGES[lang], key), `missing required key "${key}" in ${lang}`);
    }
  }
});
