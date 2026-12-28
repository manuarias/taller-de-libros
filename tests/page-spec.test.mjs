import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const html = await readFile(new URL('../site/index.html', import.meta.url), 'utf8');
const block = html.match(/\/\* page-spec:start \*\/([\s\S]*?)\/\* page-spec:end \*\//);
assert.ok(block, 'index.html must contain the shared page-spec block');

const { pageSpec, pageDims, grid, isLight, FONTS, LOWRES_DPI } =
  new Function(`${block[1]}\nreturn { pageSpec, pageDims, grid, isLight, FONTS, LOWRES_DPI };`)();

const near = (actual, expected, msg = '') => {
  assert.ok(Math.abs(actual - expected) < 1e-9, `${msg} expected ${expected}, got ${actual}`);
};
const box = (actual, expected, msg = '') => {
  for (const k of ['x', 'y', 'w', 'h']) near(actual[k], expected[k], `${msg}.${k}`);
};

const state = (over = {}) => ({
  size: 'a5', orient: 'portrait', margin: 12, bleed: 3, layout: 'single', fit: 'contain', gap: 5,
  pageBg: '#ffffff', coverBg: '#1c1915', coverStyle: 'full', captions: false, pageNumbers: true,
  guides: true, title: 'Cuaderno de imágenes', subtitle: '', author: '', font: 'display', ...over,
});
const content = (n = 1, captions = ['Lámina 1']) => ({ type: 'content',
  imgs: Array.from({ length: n }, (_, i) => ({ caption: captions[i] ?? `Lámina ${i + 1}` })) });

test('page dimensions follow page size and orientation', () => {
  assert.deepEqual(pageDims(state()), { W: 148, H: 210 });
  assert.deepEqual(pageDims(state({ orient: 'landscape' })), { W: 210, H: 148 });
  assert.deepEqual(pageDims(state({ size: 'sq21', orient: 'landscape' })), { W: 210, H: 210 });
  assert.deepEqual(pageDims(state({ size: 'trade', orient: 'portrait' })), { W: 152.4, H: 228.6 });
});

test('content grid boxes: single page with margins and bleed', () => {
  const sp = pageSpec(content(), 1, 3, state());
  assert.equal(sp.PW, 154);
  assert.equal(sp.PH, 216);
  assert.equal(sp.background, '#ffffff');
  assert.equal(sp.slots.length, 1);
  box(sp.slots[0], { x: 15, y: 15, w: 124, h: 186 }, 'single slot');
  assert.equal(sp.slots[0].index, 0);
  assert.equal(sp.slots[0].fit, 'contain');
  assert.equal(sp.slots[0].caption, null);
});

test('content grid boxes: duo and quad honor gap, margins and row-major order', () => {
  const duo = pageSpec(content(2), 1, 3, state({ layout: 'duo' }));
  assert.equal(duo.slots.length, 2);
  box(duo.slots[0], { x: 15, y: 15, w: 124, h: 90.5 }, 'duo 0');
  box(duo.slots[1], { x: 15, y: 110.5, w: 124, h: 90.5 }, 'duo 1');
  assert.deepEqual(duo.slots.map(s => s.index), [0, 1]);

  const quad = pageSpec(content(4), 1, 3, state({ layout: 'quad' }));
  assert.equal(quad.slots.length, 4);
  box(quad.slots[0], { x: 15, y: 15, w: 59.5, h: 90.5 }, 'quad 0');
  box(quad.slots[1], { x: 79.5, y: 15, w: 59.5, h: 90.5 }, 'quad 1');
  box(quad.slots[2], { x: 15, y: 110.5, w: 59.5, h: 90.5 }, 'quad 2');
  box(quad.slots[3], { x: 79.5, y: 110.5, w: 59.5, h: 90.5 }, 'quad 3');
});

test('content grid boxes: landscape duo swaps columns and rows', () => {
  const sp = pageSpec(content(2), 1, 0, state({ orient: 'landscape', layout: 'duo' }));
  assert.deepEqual(grid('duo', 210, 148), [2, 1]);
  assert.equal(sp.PW, 210);
  assert.equal(sp.PH, 148);
  // cw = 210 - 24 = 186, ch = 148 - 24 = 124; sw = (186 - 5) / 2 = 90.5
  box(sp.slots[0], { x: 12, y: 12, w: 90.5, h: 124 }, 'landscape duo 0');
  box(sp.slots[1], { x: 107.5, y: 12, w: 90.5, h: 124 }, 'landscape duo 1');
});

test('content full-bleed layout fills the whole page with cover fit', () => {
  const sp = pageSpec(content(1), 1, 3, state({ layout: 'full', captions: true }));
  assert.equal(sp.slots.length, 1);
  box(sp.slots[0], { x: 0, y: 0, w: 154, h: 216 }, 'full slot');
  assert.equal(sp.slots[0].fit, 'cover');
  assert.equal(sp.slots[0].caption, null);
});

test('caption height is max(5mm, 3.5% of page width) and shrinks the image slot', () => {
  const sp = pageSpec(content(2), 1, 3, state({ layout: 'duo', captions: true }));
  const capH = Math.max(5, 148 * .035);
  near(capH, 5.18, 'capH');
  assert.equal(sp.slots[0].h, 90.5 - capH);
  assert.equal(sp.slots[1].h, 90.5 - capH);
  const cap = sp.slots[0].caption;
  assert.ok(cap, 'caption spec present');
  near(cap.fs, Math.min(3.4, 148 * .02), 'caption font size');
  near(cap.lh, 1.2, 'caption line-height');
  near(cap.h, capH * .75, 'caption box height');
  box(cap, { x: 15, y: 15 + 90.5 - capH + capH * .25, w: 124, h: capH * .75 }, 'caption box');
  near(cap.baselineY, cap.y + cap.fs, 'caption baseline');
  assert.equal(cap.color, '#1c1915');
  assert.equal(sp.slots[1].caption.text, 'Lámina 2');

  const noCaps = pageSpec(content(2), 1, 3, state({ layout: 'duo', captions: false }));
  box(noCaps.slots[0], { x: 15, y: 15, w: 124, h: 90.5 }, 'no caption slot');
  assert.equal(noCaps.slots[0].caption, null);
});

test('caption color flips on dark page backgrounds to match the PDF', () => {
  const sp = pageSpec(content(1), 1, 0, state({ captions: true, pageBg: '#1c1915' }));
  assert.equal(sp.slots[0].caption.color, '#fff');
});

test('page number position, size and colors', () => {
  const sp = pageSpec(content(1), 7, 3, state());
  const pn = sp.pageNumber;
  const fs = Math.min(3.2, 148 * .02), pos = Math.max(12 / 2 - fs / 2, 2.5);
  near(pn.fs, fs, 'page number font size');
  near(pn.pos, pos, 'page number offset');
  near(pn.x, 154 / 2, 'page number center x');
  near(pn.baselineY, 3 + 210 - pos, 'page number baseline');
  box(pn.box, { x: 0, y: 3 + 210 - pos - fs, w: 154, h: fs * 1.3 }, 'page number box');
  assert.equal(pn.text, '7');
  assert.equal(pn.color, '#1c1915');
  assert.equal(pn.shadow, null);
});

test('page number offset clamps to 2.5mm with small margins and supports dark/full pages', () => {
  const small = pageSpec(content(1), 2, 0, state({ margin: 0 }));
  near(small.pageNumber.pos, 2.5, 'clamped offset');
  near(small.pageNumber.baselineY, 210 - 2.5, 'baseline with zero bleed');

  const dark = pageSpec(content(1), 2, 0, state({ pageBg: '#1c1915' }));
  assert.equal(dark.pageNumber.color, '#fff');

  const full = pageSpec(content(1), 3, 0, state({ layout: 'full' }));
  assert.equal(full.pageNumber.color, '#fff');
  assert.deepEqual(full.pageNumber.shadow,
    { css: '0 0 1mm rgba(0,0,0,.6)', color: 'rgba(0,0,0,.6)', blur: 1 });

  assert.equal(pageSpec(content(1), 3, 0, state({ pageNumbers: false })).pageNumber, null);
  assert.equal(pageSpec({ type: 'blank' }, 3, 0, state()).pageNumber, null);
});

test('cover typography sizes and gaps are derived from page width', () => {
  const st = state({ subtitle: 'Notas de taller', author: 'Ana Pérez', font: 'body' });
  const sp = pageSpec({ type: 'cover', img: { caption: '' } }, 0, 3, st);
  const blocks = sp.text.blocks;
  assert.deepEqual(blocks.map(b => b.kind), ['title', 'subtitle', 'author']);
  const W = 148;
  near(blocks[0].size, W * .1, 'cover title');
  near(blocks[0].lh, .95, 'cover title lh');
  assert.equal(blocks[0].gap, 0);
  near(blocks[1].size, W * .038, 'cover subtitle');
  near(blocks[1].lh, 1.2, 'cover subtitle lh');
  near(blocks[1].gap, W * .02, 'cover subtitle gap');
  near(blocks[2].size, W * .022, 'cover author');
  near(blocks[2].lh, 1.3, 'cover author lh');
  near(blocks[2].gap, W * .04, 'cover author gap');
  assert.equal(blocks[2].text, 'ANA PÉREZ');
  assert.equal(blocks[2].raw, 'Ana Pérez');
  assert.equal(blocks[0].font, `${W * .1}px ${FONTS.body}`);
  assert.equal(blocks[1].font, `italic ${W * .038}px ${FONTS.body}`);
  assert.equal(blocks[2].font, `${W * .022}px ${FONTS.body}`);
  box(sp.image, { x: 0, y: 0, w: 154, h: 216 }, 'cover full image');
  box(sp.text, { x: 15, y: 15, w: 124, h: 186 }, 'cover text box');
  assert.equal(sp.text.color, '#fff');
  assert.equal(sp.text.valign, 'bottom');
  assert.equal(sp.text.halign, 'left');
  near(sp.shade.y, 216 * .45, 'cover shade y');
  near(sp.shade.h, 216 * .55, 'cover shade h');
});

test('framed cover and title page block geometry', () => {
  const framed = pageSpec({ type: 'cover', img: { caption: '' } }, 0, 3,
    state({ coverStyle: 'framed', coverBg: '#f2ece0', subtitle: 'Sub', author: 'Ana' }));
  const ih = 186 * .66;
  box(framed.image, { x: 15, y: 15, w: 124, h: ih }, 'framed cover image');
  near(framed.text.y, 15 + ih + 12 * .6, 'framed cover text y');
  near(framed.text.h, 186 - ih - 12 * .6, 'framed cover text h');
  assert.equal(framed.text.valign, 'top');
  assert.equal(framed.text.color, '#1c1915');
  assert.equal(framed.shade, null);

  const title = pageSpec({ type: 'title' }, 2, 3,
    state({ subtitle: 'Sub', author: 'Ana' }));
  const blocks = title.text.blocks;
  const W = 148;
  assert.deepEqual(blocks.map(b => b.kind), ['title', 'subtitle', 'rule', 'author']);
  near(blocks[0].size, W * .075, 'title size');
  near(blocks[0].lh, .95, 'title lh');
  near(blocks[1].size, W * .032, 'title subtitle size');
  near(blocks[1].gap, W * .025, 'title subtitle gap');
  near(blocks[2].w, W * .08, 'title rule width');
  near(blocks[2].size, .4, 'title rule height');
  near(blocks[2].gap, W * .05, 'title rule gap');
  assert.equal(blocks[2].color, '#d2452b');
  near(blocks[3].size, W * .02, 'title author size');
  near(blocks[3].gap, W * .05, 'title author gap');
  assert.equal(blocks[3].text, 'ANA');
  box(title.text, { x: 15, y: 15, w: 124, h: 186 }, 'title text box');
  assert.equal(title.text.color, '#1c1915');
  assert.equal(title.text.valign, 'center');
  assert.equal(title.text.halign, 'center');

  const minimal = pageSpec({ type: 'title' }, 2, 0, state());
  assert.deepEqual(minimal.text.blocks.map(b => b.kind), ['title', 'rule']);
});

test('text page: centered body block inside the page margins with contrast color', () => {
  const dedication = 'Para Ana,\npor el verano.';
  const sp = pageSpec({ type: 'text' }, 3, 3, state({ dedication, pageBg: '#ffffff' }));
  assert.equal(sp.text.valign, 'center');
  assert.equal(sp.text.halign, 'center');
  assert.equal(sp.text.color, '#1c1915');
  box(sp.text, { x: 15, y: 15, w: 124, h: 186 }, 'text box');
  assert.equal(sp.text.blocks.length, 1);
  const b = sp.text.blocks[0];
  assert.equal(b.kind, 'text');
  assert.equal(b.text, dedication);
  assert.equal(b.raw, dedication);
  assert.equal(b.family, 'body');
  assert.equal(b.font, `${148 * .038}px ${FONTS.body}`);
  assert.ok(b.size > 0, 'positive font size');
  assert.ok(b.lh > 0, 'positive line height');
  assert.equal(b.gap, 0);

  const dark = pageSpec({ type: 'text' }, 3, 3, state({ dedication, pageBg: '#1c1915' }));
  assert.equal(dark.text.color, '#fff');
});

test('back cover author and page background colors', () => {
  const dark = pageSpec({ type: 'back' }, 0, 0, state({ author: 'Ana' }));
  assert.equal(dark.background, '#1c1915');
  assert.equal(dark.backAuthor.text, 'ANA');
  assert.equal(dark.backAuthor.color, 'rgba(255,255,255,.75)');
  near(dark.backAuthor.x, 148 / 2, 'back author x');
  near(dark.backAuthor.baselineY, 210 - 12, 'back author baseline');
  near(dark.backAuthor.size, 2.8, 'back author size');
  box(dark.backAuthor.box, { x: 0, y: 210 - 12 - 4, w: 148, h: 5 }, 'back author box');

  const light = pageSpec({ type: 'back' }, 0, 0, state({ author: 'Ana', coverBg: '#f2ece0' }));
  assert.equal(light.backAuthor.color, '#1c1915');
  assert.equal(pageSpec({ type: 'back' }, 0, 0, state()).backAuthor, null);
  assert.equal(isLight('#f2ece0'), true);
  assert.equal(isLight('#1c1915'), false);
});

test('preview guides: trim, margin, visibility and low-res threshold', () => {
  const contentSp = pageSpec(content(1), 1, 3, state());
  assert.equal(contentSp.guides.enabled, true);
  assert.equal(contentSp.guides.lowresDpi, LOWRES_DPI);
  assert.equal(LOWRES_DPI, 150);
  box(contentSp.guides.trim, { x: 3, y: 3, w: 148, h: 210 }, 'trim guide');
  box(contentSp.guides.margin, { x: 15, y: 15, w: 124, h: 186 }, 'margin guide');

  assert.equal(pageSpec(content(1), 1, 0, state()).guides.trim, null);
  box(pageSpec(content(1), 1, 0, state()).guides.margin, { x: 12, y: 12, w: 124, h: 186 }, 'no-bleed margin');

  const blank = pageSpec({ type: 'blank' }, 2, 3, state());
  box(blank.guides.trim, { x: 3, y: 3, w: 148, h: 210 }, 'blank trim');
  assert.equal(blank.guides.margin, null);

  const back = pageSpec({ type: 'back' }, 0, 3, state());
  assert.equal(back.guides.margin, null);

  assert.equal(pageSpec(content(1), 1, 3, state({ guides: false })).guides.enabled, false);
});

test('cover defaults match explicit coverPos, coverAlign and coverTitleSize', () => {
  const cover = { type: 'cover', img: { caption: '' } };
  const implicit = pageSpec(cover, 0, 3, state());
  const explicit = pageSpec(cover, 0, 3, state({
    coverPos: 'bottom', coverAlign: 'left', coverTitleSize: 'normal',
  }));
  assert.equal(implicit.text.valign, explicit.text.valign);
  assert.equal(implicit.text.halign, explicit.text.halign);
  assert.deepEqual(implicit.text, explicit.text);
});

test('coverPos sets vertical alignment on cover text for full and framed styles', () => {
  for (const pos of ['top', 'center', 'bottom']) {
    const full = pageSpec({ type: 'cover', img: { caption: '' } }, 0, 3, state({ coverPos: pos }));
    assert.equal(full.text.valign, pos, `full ${pos}`);
    box(full.text, { x: 15, y: 15, w: 124, h: 186 }, `full ${pos} box`);
    const framed = pageSpec({ type: 'cover', img: { caption: '' } }, 0, 3,
      state({ coverStyle: 'framed', coverPos: pos }));
    assert.equal(framed.text.valign, pos, `framed ${pos}`);
    assert.ok(framed.text.y >= 0 && framed.text.y + framed.text.h <= framed.PH + 1e-9, 'framed text inside page');
  }
});

test('coverAlign controls horizontal alignment on cover text and back author', () => {
  const aligns = ['left', 'center', 'right'];
  const covers = aligns.map(a => pageSpec({ type: 'cover', img: { caption: '' } }, 0, 3, state({ coverAlign: a })));
  assert.deepEqual(covers.map(sp => sp.text.halign), aligns);
  const bands = aligns.map(a => pageSpec({ type: 'cover', img: { caption: '' } }, 0, 3,
    state({ coverStyle: 'band', coverAlign: a })));
  assert.deepEqual(bands.map(sp => sp.text.halign), aligns);
  const backs = aligns.map(a => pageSpec({ type: 'back' }, 0, 3, state({ author: 'Ana', coverAlign: a })).backAuthor);
  assert.deepEqual(backs.map(a => a.halign), aligns);
  assert.ok(backs[0].x < backs[1].x && backs[1].x < backs[2].x, 'back author x follows alignment');
});

test('coverTitleSize scales only the title block', () => {
  const W = 148;
  const make = coverTitleSize => pageSpec({ type: 'cover', img: { caption: '' } }, 0, 3,
    state({ coverTitleSize, subtitle: 'Sub', author: 'Ana', font: 'body' }));
  const small = make('small'), normal = make('normal'), large = make('large');
  const titles = [small, normal, large].map(sp => sp.text.blocks[0]);
  near(titles[0].size, W * .1 * .8, 'small title');
  near(titles[1].size, W * .1, 'normal title');
  near(titles[2].size, W * .1 * 1.25, 'large title');
  assert.equal(titles[0].font, `${W * .1 * .8}px ${FONTS.body}`);
  assert.equal(titles[1].font, `${W * .1}px ${FONTS.body}`);
  assert.equal(titles[2].font, `${W * .1 * 1.25}px ${FONTS.body}`);
  for (const [i, sp] of [small, normal, large].entries()) {
    assert.equal(sp.text.blocks[1].size, W * .038, `subtitle ${i}`);
    assert.equal(sp.text.blocks[2].size, W * .022, `author ${i}`);
  }
});

test('band cover style: full-bleed image, coverBg band and text inside it', () => {
  const cover = { type: 'cover', img: { caption: '' } };
  const dark = pageSpec(cover, 0, 3, state({ coverStyle: 'band', coverBg: '#1c1915' }));
  box(dark.image, { x: 0, y: 0, w: 154, h: 216 }, 'band image');
  assert.equal(dark.image.fit, 'cover');
  assert.equal(dark.shade, null);
  assert.ok(dark.band, 'band box present');
  assert.equal(dark.band.color, '#1c1915');
  near(dark.band.x, 0, 'band x');
  near(dark.band.y, 216 - 216 * .36, 'band y bottom default');
  near(dark.band.w, 154, 'band w');
  near(dark.band.h, 216 * .36, 'band h');
  assert.equal(dark.text.color, '#fff');
  assert.ok(dark.text.x >= dark.band.x && dark.text.y >= dark.band.y);
  assert.ok(dark.text.x + dark.text.w <= dark.band.x + dark.band.w + 1e-9);
  assert.ok(dark.text.y + dark.text.h <= dark.band.y + dark.band.h + 1e-9);
  assert.equal(dark.text.valign, 'center');
  assert.deepEqual(dark.text.blocks.map(b => b.kind), ['title']);

  const light = pageSpec(cover, 0, 3,
    state({ coverStyle: 'band', coverBg: '#f2ece0', coverPos: 'center', subtitle: 'Sub' }));
  assert.equal(light.text.color, '#1c1915');
  near(light.band.y, (216 - 216 * .36) / 2, 'band y center');
  assert.ok(light.text.y >= light.band.y && light.text.y + light.text.h <= light.band.y + light.band.h + 1e-9);
});

test('band coverPos moves band and contained text top, center and bottom', () => {
  const cover = { type: 'cover', img: { caption: '' } };
  const make = pos => pageSpec(cover, 0, 3, state({ coverStyle: 'band', coverPos: pos }));
  const top = make('top'), center = make('center'), bottom = make('bottom');
  const h = 216 * .36;
  near(top.band.y, 0, 'band top');
  near(center.band.y, (216 - h) / 2, 'band center');
  near(bottom.band.y, 216 - h, 'band bottom');
  for (const sp of [top, center, bottom]) {
    assert.ok(sp.text.y >= sp.band.y && sp.text.y + sp.text.h <= sp.band.y + sp.band.h + 1e-9);
    assert.equal(sp.text.valign, 'center');
  }
});

test('back author follows coverPos and coverAlign while keeping its size', () => {
  const make = (coverPos, coverAlign) => pageSpec({ type: 'back' }, 0, 3,
    state({ author: 'Ana', coverPos, coverAlign })).backAuthor;
  const topLeft = make('top', 'left');
  const centerCenter = make('center', 'center');
  const bottomRight = make('bottom', 'right');
  assert.deepEqual([topLeft.valign, centerCenter.valign, bottomRight.valign], ['top', 'center', 'bottom']);
  assert.deepEqual([topLeft.halign, centerCenter.halign, bottomRight.halign], ['left', 'center', 'right']);
  assert.ok(topLeft.baselineY < centerCenter.baselineY && centerCenter.baselineY < bottomRight.baselineY);
  assert.ok(topLeft.x < centerCenter.x && centerCenter.x < bottomRight.x);
  for (const a of [topLeft, centerCenter, bottomRight]) {
    near(a.size, 2.8, 'back author size');
    assert.ok(a.box.y >= 0 && a.box.y + a.box.h <= 216 + 1e-9, 'back author box inside page');
  }
});

test('title page ignores cover layout keys', () => {
  const st = state({ subtitle: 'Sub', author: 'Ana' });
  const base = pageSpec({ type: 'title' }, 2, 3, st);
  const changed = pageSpec({ type: 'title' }, 2, 3,
    state({ subtitle: 'Sub', author: 'Ana', coverPos: 'top', coverAlign: 'right', coverTitleSize: 'large', coverStyle: 'band' }));
  assert.deepEqual(changed, base);
});
