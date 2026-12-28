import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const html = await readFile(new URL('../site/index.html', import.meta.url), 'utf8');

const extract = name => {
  const m = html.match(new RegExp(`/\\* ${name}:start \\*/([\\s\\S]*?)/\\* ${name}:end \\*/`));
  assert.ok(m, `index.html must contain the ${name} block`);
  return m[1];
};

const pageSpecBlock = html.match(/\/\* page-spec:start \*\/([\s\S]*?)\/\* page-spec:end \*\//);
assert.ok(pageSpecBlock, 'index.html must contain the page-spec block');
const { grid, pageDims } =
  new Function(`${pageSpecBlock[1]}\nreturn { grid, pageDims };`)();

const impositionSrc = html.match(/\/\* imposition:start \*\/([\s\S]*?)\/\* imposition:end \*\//);
assert.ok(impositionSrc, 'index.html must contain the imposition block');
const fnFrom = (src, name) => {
  const m = src.match(new RegExp(`function ${name}\\([^)]*\\)[\\s\\S]*?\\n\\}`));
  assert.ok(m, `index.html must define function ${name}`);
  return m[0];
};
const twoUpFrameSrc = fnFrom(impositionSrc[1], 'twoUpFrame');
const { imposePages: realImposePages } = new Function(`${impositionSrc[1]}\nreturn { imposePages };`)();

const modelSrc = extract('print-model');
const layoutSrc = extract('print-layout');
const pdfSrc = extract('pdf-writer');

const near = (actual, expected, msg = '') => {
  assert.ok(Math.abs(actual - expected) < 1e-9, `${msg} expected ${expected}, got ${actual}`);
};

const printApi = ({
  s,
  images = [],
  geom = () => ({ W: 148, H: 210 }),
  isTwoUp = () => false,
  imposePages = realImposePages,
  grid: gridFn = grid,
}) => new Function(
  's', 'images', 'geom', 'isTwoUp', 'imposePages', 'grid',
  `${modelSrc}\n${twoUpFrameSrc}\n${layoutSrc}\nreturn { PAPERS, MARK_GAP, MARK_LEN, paperLayout, twoUpInfo, buildPages, layoutInfo, faceInfo };`,
)(s, images, geom, isTwoUp, imposePages, gridFn);

test('paperLayout: A4 portrait centers the page at 100% when it fits', () => {
  const api = printApi({ s: { paper: 'a4', marks: true, minMargin: 6 } });
  const L = api.paperLayout(154, 216, 3);
  assert.equal(L.w, 210);
  assert.equal(L.h, 297);
  near(L.k, 1, 'scale');
  near(L.x, (210 - 154) / 2, 'centered x');
  near(L.y, (297 - 216) / 2, 'centered y');
});

test('paperLayout: scales down and centers when the work does not fit', () => {
  const api = printApi({ s: { paper: 'a4', marks: false, minMargin: 6 } });
  const L = api.paperLayout(300, 400, 0);
  assert.equal(L.w, 210);
  assert.equal(L.h, 297);
  near(L.k, 198 / 300, 'scale');
  near(L.x, 6, 'centered x');
  near(L.y, 16.5, 'centered y');
});

test('paperLayout: chooses landscape paper when the work fits better sideways', () => {
  const api = printApi({ s: { paper: 'a4', marks: false, minMargin: 6 } });
  const L = api.paperLayout(300, 150, 0);
  assert.equal(L.w, 297);
  assert.equal(L.h, 210);
  near(L.k, 285 / 300, 'landscape scale');
  near(L.x, (297 - 300 * L.k) / 2, 'centered x');
  near(L.y, (210 - 150 * L.k) / 2, 'centered y');
});

test('paperLayout: marks add MARK_GAP + MARK_LEN - bleed of extra margin', () => {
  const marked = printApi({ s: { paper: 'a4', marks: true, minMargin: 0 } });
  const plain = printApi({ s: { paper: 'a4', marks: false, minMargin: 0 } });
  const withMarks = marked.paperLayout(208, 287, 0);
  const noMarks = plain.paperLayout(208, 287, 0);
  near(withMarks.k, (210 - 2 * (marked.MARK_GAP + marked.MARK_LEN)) / 208, 'marcas');
  near(noMarks.k, 1, 'sin marcas');
  // when the bleed already covers the marks, no extra margin is needed
  const covered = marked.paperLayout(208, 287, marked.MARK_GAP + marked.MARK_LEN);
  const plainCovered = plain.paperLayout(208, 287, marked.MARK_GAP + marked.MARK_LEN);
  near(covered.k, plainCovered.k, 'bleed covers the marks');
});

test('paperLayout: minMargin shrinks the available area', () => {
  const zero = printApi({ s: { paper: 'a4', marks: false, minMargin: 0 } });
  const ten = printApi({ s: { paper: 'a4', marks: false, minMargin: 10 } });
  near(zero.paperLayout(210, 297, 0).k, 1, 'minMargin 0');
  near(ten.paperLayout(210, 297, 0).k, (210 - 20) / 210, 'minMargin 10');
});

test('paperLayout: letter/legal/a3 papers come from PAPERS', () => {
  for (const paper of ['letter', 'legal', 'a3']) {
    const api = printApi({ s: { paper, marks: false, minMargin: 0 } });
    const L = api.paperLayout(100, 100, 0);
    assert.equal(L.w, api.PAPERS[paper][0], `${paper} width`);
    assert.equal(L.h, api.PAPERS[paper][1], `${paper} height`);
    near(L.k, 1, `${paper} scale`);
    near(L.x, (L.w - 100) / 2, `${paper} x`);
    near(L.y, (L.h - 100) / 2, `${paper} y`);
  }
});

const buildFor = (over = {}, images = [], twoUp = false) => {
  const s = {
    cover: true, coverFromFirst: true, endpapers: true, titlePage: false,
    layout: 'single', pad4: false, ...over,
  };
  return printApi({
    s,
    images,
    geom: () => ({ W: 148, H: 210 }),
    isTwoUp: () => twoUp,
    grid,
  }).buildPages();
};

test('buildPages: without cover only content pages are emitted', () => {
  const images = [{ id: 1 }, { id: 2 }];
  const pages = buildFor({ cover: false, titlePage: false }, images);
  assert.deepEqual(pages.map(p => p.type), ['content', 'content']);
  assert.deepEqual(pages[0].imgs, [images[0]]);
  assert.deepEqual(pages[1].imgs, [images[1]]);
  assert.equal(pages.some(p => ['cover', 'back', 'blank'].includes(p.type)), false);
});

test('buildPages: cover consumes the first image and endpapers add blank pages plus a back cover', () => {
  const images = [{ id: 1 }, { id: 2 }];
  const pages = buildFor({ cover: true, coverFromFirst: true, endpapers: true }, images);
  assert.deepEqual(pages.map(p => p.type), ['cover', 'blank', 'content', 'blank', 'back']);
  assert.equal(pages[0].img, images[0], 'cover uses the first image');
  assert.deepEqual(pages[2].imgs, [images[1]]);

  const noFirst = buildFor({ cover: true, coverFromFirst: false, endpapers: true }, images);
  assert.deepEqual(noFirst.map(p => p.type), ['cover', 'blank', 'content', 'content', 'blank', 'back']);
  assert.equal(noFirst[0].img, null, 'cover placeholder without image');

  const noEndpapers = buildFor({ cover: true, coverFromFirst: true, endpapers: false }, images);
  assert.deepEqual(noEndpapers.map(p => p.type), ['cover', 'content', 'back']);
  assert.equal(noEndpapers[1].imgs.length, 1);
  assert.equal(noEndpapers[1].imgs[0], images[1], 'cover consumed the first image');
});

test('buildPages: titlePage inserts the title page before the content', () => {
  const images = [{ id: 1 }, { id: 2 }];
  const pages = buildFor({ cover: true, coverFromFirst: true, endpapers: true, titlePage: true }, images);
  assert.deepEqual(pages.map(p => p.type), ['cover', 'blank', 'title', 'content', 'blank', 'back']);
});

test('buildPages: dedication inserts a text page after the title page', () => {
  const images = [{ id: 1 }, { id: 2 }];
  const pages = buildFor({ cover: true, coverFromFirst: true, endpapers: true, titlePage: true,
    dedication: 'Para Ana,\npor el verano.' }, images);
  assert.deepEqual(pages.map(p => p.type), ['cover', 'blank', 'title', 'text', 'content', 'blank', 'back']);
});

test('buildPages: empty or whitespace dedication emits no text page', () => {
  const images = [{ id: 1 }, { id: 2 }];
  const expected = ['cover', 'blank', 'title', 'content', 'blank', 'back'];
  const spaced = buildFor({ cover: true, coverFromFirst: true, endpapers: true, titlePage: true,
    dedication: '  \n\t ' }, images);
  assert.deepEqual(spaced.map(p => p.type), expected);
  const absent = buildFor({ cover: true, coverFromFirst: true, endpapers: true, titlePage: true }, images);
  assert.deepEqual(absent.map(p => p.type), expected);
});

test('buildPages: dedication is the first page when there is no cover or title page', () => {
  const images = [{ id: 1 }, { id: 2 }];
  const pages = buildFor({ cover: false, titlePage: false, dedication: 'Para Ana' }, images);
  assert.deepEqual(pages.map(p => p.type), ['text', 'content', 'content']);
});

test('buildPages: pad4 and two-up count the dedication page for the multiple of 4', () => {
  const padded = buildFor({ cover: false, titlePage: false, dedication: 'Para Ana', pad4: true }, [{ id: 1 }]);
  assert.deepEqual(padded.map(p => p.type), ['text', 'content', 'blank', 'blank']);
  assert.equal(padded.length % 4, 0);

  const twoUp = buildFor({ cover: true, coverFromFirst: true, endpapers: true, titlePage: true,
    dedication: 'Para Ana' }, [{ id: 1 }, { id: 2 }], true);
  assert.equal(twoUp.length % 4, 0);
  assert.deepEqual(twoUp.map(p => p.type), ['cover', 'blank', 'title', 'text', 'content', 'blank', 'blank', 'back']);
});

test('buildPages: multi-image layouts use grid columns and rows per page', () => {
  const images = [1, 2, 3, 4, 5].map(id => ({ id }));
  const pages = buildFor({ cover: false, titlePage: false, layout: 'quad' }, images);
  assert.deepEqual(pages.map(p => p.type), ['content', 'content']);
  assert.deepEqual(pages[0].imgs, images.slice(0, 4));
  assert.deepEqual(pages[1].imgs, images.slice(4));
});

test('buildPages: pad4 and two-up modes pad the total to a multiple of 4', () => {
  const one = [{ id: 1 }];
  const padded = buildFor({ cover: false, titlePage: false, pad4: true }, one);
  assert.equal(padded.length % 4, 0);
  assert.deepEqual(padded.map(p => p.type), ['content', 'blank', 'blank', 'blank']);

  const twoUp = buildFor({ cover: true, endpapers: true }, [{ id: 1 }, { id: 2 }], true);
  assert.equal(twoUp.length % 4, 0);
  assert.equal(twoUp[0].type, 'cover');
  assert.equal(twoUp[twoUp.length - 1].type, 'back');

  const twoUpNoCover = buildFor({ cover: false, titlePage: false }, one, true);
  assert.equal(twoUpNoCover.length, 4);
  assert.equal(twoUpNoCover[0].type, 'content');
  assert.deepEqual(twoUpNoCover.slice(1).map(p => p.type), ['blank', 'blank', 'blank']);
});

test('layoutInfo: home single uses paperLayout for the paper box and scale', () => {
  const s = { target: 'home', imposition: 'single', bleed: 3, marks: true, paper: 'a4', minMargin: 6 };
  const api = printApi({ s, geom: () => ({ W: 148, H: 210 }), isTwoUp: () => false });
  const model = api.layoutInfo([{}, {}]);
  assert.equal(model.invalid, false);
  assert.equal(model.two, false);
  assert.equal(model.home, true);
  assert.equal(model.b, 3);
  assert.equal(model.contentW, 154);
  assert.equal(model.contentH, 216);
  assert.equal(model.L.w, 210);
  assert.equal(model.L.h, 297);
  near(model.L.k, 1, 'scale');
  near(model.L.x, 28, 'x');
  near(model.L.y, 40.5, 'y');
  assert.equal(model.outW, model.L.w);
  assert.equal(model.outH, model.L.h);
  assert.deepEqual(model.sheets, [{ A: [0], B: [1] }]);
});

test('layoutInfo: press single keeps bleed, has no paper layout and outputs content size', () => {
  const s = { target: 'press', imposition: 'single', bleed: 3, marks: true, paper: 'a4', minMargin: 6 };
  const api = printApi({ s, geom: () => ({ W: 148, H: 210 }), isTwoUp: () => false });
  const model = api.layoutInfo([{}, {}]);
  assert.equal(model.invalid, false);
  assert.equal(model.two, false);
  assert.equal(model.home, false);
  assert.equal(model.b, 3);
  assert.equal(model.contentW, 154);
  assert.equal(model.contentH, 216);
  assert.equal(model.L, null);
  assert.equal(model.outW, 154);
  assert.equal(model.outH, 216);
  assert.deepEqual(model.sheets, [{ A: [0], B: [1] }]);
});

test('layoutInfo: two-up booklet on press is 2W wide with no bleed and imposed sheets', () => {
  const s = { target: 'press', imposition: 'booklet', bleed: 3, marks: true, paper: 'a4', minMargin: 6 };
  const api = printApi({ s, geom: () => ({ W: 148, H: 210 }), isTwoUp: () => true });
  const pages = Array.from({ length: 8 }, (_, i) => ({ i }));
  const model = api.layoutInfo(pages);
  assert.equal(model.invalid, false);
  assert.equal(model.two, true);
  assert.equal(model.home, false);
  assert.equal(model.b, 0);
  assert.equal(model.contentW, 296);
  assert.equal(model.contentH, 210);
  assert.equal(model.L, null);
  assert.equal(model.outW, 296);
  assert.equal(model.outH, 210);
  assert.deepEqual(model.sheets, realImposePages(8, 'booklet'));
});

test('layoutInfo: two-up on home paper centers the pair at 100% when it fits', () => {
  const s = { target: 'home', imposition: 'booklet', bleed: 3, marks: true, paper: 'a4', minMargin: 6 };
  const api = printApi({ s, geom: () => ({ W: 148, H: 210 }), isTwoUp: () => true });
  const model = api.layoutInfo(Array.from({ length: 4 }, (_, i) => ({ i })));
  assert.equal(model.invalid, false);
  assert.equal(model.two, true);
  assert.equal(model.home, true);
  assert.equal(model.b, 0);
  assert.equal(model.contentW, 296);
  assert.equal(model.contentH, 210);
  assert.equal(model.L.w, 297);
  assert.equal(model.L.h, 210);
  assert.equal(model.L.k, 1);
  near(model.L.x, 0.5, 'x');
  near(model.L.y, 0, 'y');
  assert.equal(model.outW, 297);
  assert.equal(model.outH, 210);
});

test('layoutInfo: invalid when two pages side by side do not fit on the chosen paper', () => {
  const s = { target: 'home', imposition: 'booklet', bleed: 3, marks: true, paper: 'letter', minMargin: 6 };
  const api = printApi({ s, geom: () => ({ W: 148, H: 210 }), isTwoUp: () => true });
  const model = api.layoutInfo(Array.from({ length: 4 }, (_, i) => ({ i })));
  assert.equal(model.invalid, true);
  assert.equal(model.two, true);
  assert.equal(model.home, true);
  assert.equal(model.b, 0);
  assert.equal(model.contentW, 296);
  assert.equal(model.contentH, 210);
  assert.equal('L' in model, false);
});

const pdfApi = new Function(`${pdfSrc}\nreturn { pdfText, buildPDF };`)();

const pdfPage = (jpeg = [0xFF, 0xD8, 0xFF, 0xD9]) => ({
  wmm: 154, hmm: 216, trim: 3, px: 10, py: 20, jpeg: new Uint8Array(jpeg),
});

const blobText = async blob => {
  const bytes = new Uint8Array(await blob.arrayBuffer());
  return String.fromCharCode(...bytes);
};

const decodePdfHex = hex => {
  let h = hex.toUpperCase();
  if (h.startsWith('FEFF')) h = h.slice(4);
  const units = [];
  for (let i = 0; i < h.length; i += 4) units.push(parseInt(h.slice(i, i + 4), 16));
  return String.fromCharCode(...units);
};

test('buildPDF: header, page count, xref offsets, trailer and Info object', async () => {
  const pages = [pdfPage(), pdfPage([0xFF, 0xD8, 1, 2, 3, 4, 0xFF, 0xD9])];
  const n = pages.length;
  const blob = pdfApi.buildPDF(pages, { title: 'Cuadernos de Ñandú 🎓', author: 'Ana Pérez' });
  assert.equal(blob.type, 'application/pdf');
  const text = await blobText(blob);

  assert.ok(text.startsWith('%PDF-1.4'), 'PDF header');
  assert.ok(text.includes('%%EOF'), 'PDF EOF');
  assert.ok(text.includes(`/Count ${n}`), 'page count');

  const sx = text.match(/startxref\n(\d+)\n%%EOF\s*$/);
  assert.ok(sx, 'startxref section');
  const xrefOff = Number(sx[1]);
  assert.equal(text.slice(xrefOff, xrefOff + 4), 'xref', 'startxref points at xref');

  const table = text.slice(xrefOff).match(/^xref\n0 (\d+)\n([\s\S]*?)trailer\n/);
  assert.ok(table, 'xref table');
  const total = Number(table[1]);
  const entries = table[2].split('\n').filter(Boolean);
  assert.equal(entries.length, total);
  assert.match(entries[0], /^0000000000 65535 f/);
  for (let i = 1; i < total; i++) {
    const entry = entries[i];
    const off = Number(entry.slice(0, 10));
    assert.match(entry.slice(10), /^ 00000 n/, `xref entry ${i} in use`);
    assert.equal(text.slice(off, off + `${i} 0 obj`.length), `${i} 0 obj`, `object ${i} offset`);
  }

  const infoObj = total - 1;
  assert.equal(infoObj, 3 + n * 3, 'Info is the last object');
  const trailer = text.slice(text.indexOf('trailer\n'));
  assert.ok(trailer.includes(`/Size ${total}`), 'trailer size');
  assert.ok(trailer.includes('/Root 1 0 R'), 'trailer root');
  assert.ok(trailer.includes(`/Info ${infoObj} 0 R`), 'trailer info');
  const ids = [...text.slice(0, xrefOff).matchAll(/(\d+) 0 obj\n/g)].map(m => Number(m[1]));
  assert.equal(ids[ids.length - 1], infoObj, 'Info object is the last one');
});

test('buildPDF: Title and Author are UTF-16BE hex with accents and surrogate pairs', async () => {
  const title = 'Cuadernos de Ñandú 🎓', author = 'Ana Pérez';
  const text = await blobText(pdfApi.buildPDF([pdfPage()], { title, author }));
  const titleHex = text.match(/\/Title <([0-9A-F]+)>/);
  const authorHex = text.match(/\/Author <([0-9A-F]+)>/);
  assert.ok(titleHex, 'Title present');
  assert.ok(authorHex, 'Author present');
  assert.ok(titleHex[1].startsWith('FEFF'), 'UTF-16BE BOM');
  assert.ok(titleHex[1].includes('D83CDF93'), 'surrogate pair for the emoji');
  assert.equal(decodePdfHex(titleHex[1]), title);
  assert.equal(decodePdfHex(authorHex[1]), author);
  assert.ok(text.includes('/Creator (Taller de Libros)'));
  assert.ok(text.includes('/Producer (Taller de Libros)'));
});

test('buildPDF: Title and Author are omitted when meta is empty or missing', async () => {
  for (const meta of [undefined, {}, { title: '', author: '' }, { title: '   ', author: null }]) {
    const text = await blobText(pdfApi.buildPDF([pdfPage()], meta));
    assert.equal(/\/Title\b/.test(text), false, `no Title for ${JSON.stringify(meta)}`);
    assert.equal(/\/Author\b/.test(text), false, `no Author for ${JSON.stringify(meta)}`);
    assert.ok(text.includes('/Creator (Taller de Libros)'));
    assert.ok(text.includes('/Producer (Taller de Libros)'));
    assert.match(text, /\/Info \d+ 0 R/);
  }
});

test('buildPDF: every stream /Length matches the bytes until endstream', async () => {
  const pages = [pdfPage(), pdfPage([0xFF, 0xD8, 0xAA, 0xBB, 0xCC, 0xFF, 0xD9])];
  const text = await blobText(pdfApi.buildPDF(pages));
  const re = /\/Length (\d+) >>\nstream\n/g;
  const streams = [];
  let m;
  while ((m = re.exec(text))) {
    const len = Number(m[1]);
    const start = m.index + m[0].length;
    assert.equal(text.slice(start + len, start + len + '\nendstream'.length), '\nendstream', `stream ${streams.length} length`);
    streams.push(text.slice(start, start + len));
  }
  assert.equal(streams.length, pages.length * 2);
  const content = streams.filter(s => s.startsWith('q '));
  const images = streams.filter(s => !s.startsWith('q '));
  assert.equal(content.length, pages.length);
  assert.equal(images.length, pages.length);
  images.forEach((s, i) => {
    assert.deepEqual([...s].map(c => c.charCodeAt(0)), [...pages[i].jpeg], `image stream ${i}`);
  });
});

test('buildPDF: page boxes convert mm to points rounded to 3 decimals', async () => {
  const pt = mm => +(mm * 72 / 25.4).toFixed(3);
  const p = pdfPage();
  const text = await blobText(pdfApi.buildPDF([p]));
  const w = pt(p.wmm), h = pt(p.hmm), t = pt(p.trim);
  const page = text.match(/\d+ 0 obj\n<< \/Type \/Page [^\n]+/);
  assert.ok(page, 'page object present');
  assert.ok(page[0].includes(`/MediaBox [0 0 ${w} ${h}]`), 'MediaBox in points');
  assert.ok(page[0].includes(`/BleedBox [0 0 ${w} ${h}]`), 'BleedBox in points');
  assert.ok(page[0].includes(`/TrimBox [${t} ${t} ${+(w - t).toFixed(3)} ${+(h - t).toFixed(3)}]`), 'TrimBox inset by trim');
});

test('buildPDF: catalog, pages, resources, image object and content stream', async () => {
  const text = await blobText(pdfApi.buildPDF([pdfPage()]));
  const w = +(154 * 72 / 25.4).toFixed(3), h = +(216 * 72 / 25.4).toFixed(3);
  assert.ok(text.includes('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj'), 'catalog');
  assert.ok(text.includes('2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj'), 'pages tree');
  assert.ok(text.includes(`3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${w} ${h}]`), 'page parent and box');
  assert.ok(text.includes('/Resources << /XObject << /Im0 5 0 R >> >> /Contents 4 0 R >>'), 'page resources and contents');
  assert.ok(text.includes('5 0 obj\n<< /Type /XObject /Subtype /Image /Width 10 /Height 20 /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length 4 >>'), 'image object');
  const cs = `q ${w} 0 0 ${h} 0 0 cm /Im0 Do Q`;
  assert.ok(text.includes(`4 0 obj\n<< /Length ${cs.length} >>\nstream\n${cs}\nendstream`), 'content stream exact');
});

test('pdfText: UTF-16BE hex with BOM for ASCII, accents and surrogate pairs', () => {
  assert.equal(pdfApi.pdfText('A'), '<FEFF0041>');
  assert.equal(pdfApi.pdfText('ñ'), '<FEFF00F1>');
  const cp = 0x1F393; // 🎓 U+1F393
  const offset = cp - 0x10000;
  const high = 0xD800 + (offset >> 10);
  const low = 0xDC00 + (offset & 0x3FF);
  const expected = `<FEFF${high.toString(16).toUpperCase()}${low.toString(16).toUpperCase()}>`;
  assert.equal(pdfApi.pdfText('🎓'), expected);
  assert.equal(pdfApi.pdfText('🎓'), '<FEFFD83CDF93>');
});

test('buildPDF: empty page list emits a valid zero-page document', async () => {
  const text = await blobText(pdfApi.buildPDF([]));
  assert.ok(text.startsWith('%PDF-1.4'), 'PDF header');
  assert.ok(text.includes('%%EOF'), 'PDF EOF');
  assert.ok(text.includes('/Count 0'), 'zero page count');
  assert.ok(text.includes('/Kids []'), 'empty kids array');
  assert.ok(text.includes('/Info 3 0 R'), 'info reference');
  assert.ok(text.includes('/Size 4'), 'trailer size');
  const sx = text.match(/startxref\n(\d+)\n%%EOF\s*$/);
  assert.ok(sx, 'startxref section');
  const xrefOff = Number(sx[1]);
  assert.equal(text.slice(xrefOff, xrefOff + 4), 'xref', 'startxref points at xref');
  const table = text.slice(xrefOff).match(/^xref\n0 (\d+)\n([\s\S]*?)trailer\n/);
  assert.ok(table, 'xref table');
  assert.equal(Number(table[1]), 4, 'xref has 4 entries (free + 3 objects)');
  const entries = table[2].split('\n').filter(Boolean);
  assert.equal(entries.length, 4);
  assert.match(entries[0], /^0000000000 65535 f/);
  for (let i = 1; i < 4; i++) {
    const off = Number(entries[i].slice(0, 10));
    assert.match(entries[i].slice(10), /^ 00000 n/, `xref entry ${i} in use`);
    assert.equal(text.slice(off, off + `${i} 0 obj`.length), `${i} 0 obj`, `object ${i} offset`);
  }
  const trailer = text.slice(text.indexOf('trailer\n'));
  assert.ok(trailer.includes('/Root 1 0 R'), 'trailer root');
  assert.ok(trailer.includes('/Info 3 0 R'), 'trailer info');
});
