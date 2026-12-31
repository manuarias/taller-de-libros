import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { MESSAGES, LANGS } from '../site/i18n.mjs';

const html = await readFile(new URL('../site/index.html', import.meta.url), 'utf8');

/* extracts the balanced-brace block that follows the first `{` at or after `index` */
const blockFrom = (source, index) => {
  const open = source.indexOf('{', index);
  assert.ok(open >= 0, 'block must open with {');
  let depth = 0;
  for (let i = open; i < source.length; i++) {
    if (source[i] === '{') depth++;
    else if (source[i] === '}' && --depth === 0) return source.slice(open + 1, i);
  }
  throw new Error('unterminated block');
};
const mediaBlock = query => {
  const at = html.indexOf(`@media ${query}`);
  assert.ok(at >= 0, `index.html must declare @media ${query}`);
  return blockFrom(html, at);
};
const fnBody = signature => {
  const at = html.indexOf(signature);
  assert.ok(at >= 0, `index.html must declare ${signature}`);
  return blockFrom(html, at);
};
const mobileCss = () => mediaBlock('(max-width:900px)');
const desktopCss = () => {
  const at = html.indexOf('@media (max-width:900px)');
  assert.ok(at >= 0, 'index.html must declare @media (max-width:900px)');
  return html.slice(0, at);
};
const mainMarkup = () => {
  const start = html.indexOf('<main>');
  const end = html.indexOf('</main>');
  assert.ok(start >= 0 && end > start, 'index.html must keep its <main> container');
  return html.slice(start, end);
};

test('mobile preview panel: the preview and sheet views live inside a labelled modal panel with a scrim', () => {
  const main = mainMarkup();
  const panel = main.match(/<div id="previewPanel"[^>]*>/);
  assert.ok(panel, 'main must contain the #previewPanel container');
  assert.match(panel[0], /role="region"/, 'the static panel must be a plain labelled landmark');
  assert.doesNotMatch(panel[0], /role="dialog"/, 'the static markup must not declare a dialog');
  assert.doesNotMatch(panel[0], /aria-modal/, 'the static markup must not declare aria-modal');
  assert.match(panel[0], /data-i18n-aria-label="preview\.title"/, 'the panel label must come from i18n');

  const panelSlice = main.slice(main.indexOf('id="previewPanel"'));
  assert.match(panelSlice, /id="preview"/, '#preview must live inside the panel');
  assert.match(panelSlice, /id="sheetView"/, '#sheetView must live inside the panel');
  assert.ok(main.indexOf('id="preview"') > main.indexOf('id="previewPanel"'), '#preview must not precede the panel');

  assert.match(main, /id="previewScrim"[^>]*class="preview-scrim"|class="preview-scrim"[^>]*id="previewScrim"/, 'main must render the scrim');
  const close = main.match(/<button[^>]*id="previewClose"[^>]*>/);
  assert.ok(close, 'the panel header must carry the close button');
  assert.match(close[0], /data-i18n-aria-label="preview\.close"/, 'the close button label must come from i18n');
  assert.match(main, /id="panelCtl"/, 'the panel header must carry the shared tabs/zoom container');
  assert.ok(main.indexOf('class="panel-head"') > main.indexOf('id="previewPanel"'), 'the panel header must live inside the panel');
});

test('mobile preview panel: off-canvas CSS lives in the mobile media query', () => {
  const css = mobileCss();
  assert.match(css, /\.preview-panel\{[^}]*position:fixed/, 'the panel must be fixed on mobile');
  assert.match(css, /\.preview-panel\{[^}]*height:100vh;height:100dvh/, 'the panel must use 100dvh with a 100vh fallback');
  assert.match(css, /\.preview-panel\{[^}]*width:min\(92vw,\s*420px\)/, 'the panel width must leave a scrim sliver');
  assert.match(css, /\.preview-panel\{[^}]*transform:translateX\(100%\)/, 'the closed panel must sit off-screen');
  assert.match(css, /body\.panel-open \.preview-panel\{[^}]*transform:translateX\(0\)/, 'the open panel must slide in');
  assert.match(css, /\.preview-panel\{[^}]*transition:transform \.2s/, 'the panel must slide with a short transition');
  assert.match(css, /\.preview-scrim\{[^}]*position:fixed/, 'the scrim must cover the viewport');
  assert.match(css, /\.preview-scrim\{[^}]*opacity:0/, 'the scrim starts hidden');
  assert.match(css, /body\.panel-open \.preview-scrim\{[^}]*opacity:1/, 'the scrim becomes visible when the panel opens');
  assert.match(css, /body\.panel-open\{overflow:hidden\}/, 'the page must not scroll behind the open panel');
  assert.match(css, /\.preview-toggle\{[^}]*display:inline-flex/, 'the toggle shows on mobile');
  assert.match(css, /\.panel-head\{[^}]*display:flex/, 'the panel header shows on mobile');
  assert.match(css, /\.ctlbar\{[^}]*position:fixed/, 'the toggle bar must stay reachable while the controls scroll');
  assert.match(css, /\.ctlbar \.ctl\{display:none\}/, 'the top-bar tabs and zoom move into the panel on mobile');
});

test('mobile preview panel: reduced motion drops the transition and print still hides the app', () => {
  const reduce = mediaBlock('(prefers-reduced-motion:reduce)');
  assert.match(reduce, /\.preview-panel\{[^}]*transition:none/, 'the panel must not animate with reduced motion');
  assert.match(reduce, /\.preview-scrim\{[^}]*transition:none/, 'the scrim must not animate with reduced motion');

  const print = mediaBlock('print');
  assert.match(print, /\.app\{display:none!important\}/, 'print must still hide the whole app');
  assert.match(print, /#print\{display:block\}/, 'print must still show the print container');
  assert.doesNotMatch(print, /preview-panel|preview-scrim|panel-head/, 'print must not carry panel rules');
});

test('mobile preview panel: desktop keeps the grid, the inline preview and a hidden toggle and its width formula', () => {
  const desktop = desktopCss();
  assert.match(desktop, /\.app\{display:grid;grid-template-columns:360px minmax\(0,1fr\);/, 'the desktop grid must stay');
  assert.match(desktop, /\.panel-head,\.preview-scrim,\.preview-toggle\{display:none\}/, 'panel chrome is hidden on desktop');
  assert.doesNotMatch(desktop, /\.preview-panel\{[^}]*position:fixed/, 'the panel stays in normal flow on desktop');

  const width = fnBody('function previewWidth(extra)');
  assert.match(width, /return cw - \(360 \+ 56\) - \(extra \|\| 0\)/, 'the desktop preview width formula must stay');
  assert.match(width, /cw <= 900/, 'the mobile branch must use the same breakpoint as the CSS');
  assert.match(width, /previewPanel/, 'the mobile width must come from the panel');
  assert.match(width, /clientWidth/, 'the mobile width must measure the panel');
});

test('mobile preview panel: toggle keeps aria-expanded/aria-controls and controls stay shared without duplicate ids', () => {
  assert.match(html, /data-preview-toggle[^`]*aria-controls="previewPanel"[^`]*aria-expanded="\$\{panelOpen/,
    'the toggle must point at the panel and render the current expanded state');
  assert.match(html, /querySelectorAll\('\[data-preview-toggle\]'\)/, 'aria-expanded must stay in sync after each render');
  assert.match(html, /data-view="pages"/, 'tabs are shared by data-view');
  assert.match(html, /data-zoom/, 'zoom inputs are shared by data-zoom');
  assert.doesNotMatch(html, /id="zoomR"/, 'zoom must not rely on a duplicated id');
  assert.match(html, /querySelectorAll\('\[data-zoom\]'\)/, 'every zoom input must follow the same state');

  const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map(m => m[1]);
  const duplicates = [...new Set(ids.filter((id, i) => ids.indexOf(id) !== i))];
  assert.deepEqual(duplicates, [], 'the document must not declare duplicate ids');
});

test('mobile preview panel: closes from the × button, the scrim and Escape and manages focus', () => {
  const open = fnBody('function setPanelOpen(open');
  assert.match(open, /classList\.toggle\('panel-open'/, 'the body class drives the drawer and the scroll lock');
  assert.match(open, /aria-expanded/, 'toggle aria-expanded must follow the state');
  assert.match(open, /renderMain\(\)/, 'the preview is re-rendered when the panel opens');
  assert.match(open, /\.focus\(\)/, 'focus must move into the panel and back to the toggle');
  assert.match(html, /\$\('#previewClose'\)\.onclick = \(\) => setPanelOpen\(false\)/, 'the × button must close the panel');
  assert.match(html, /\$\('#previewScrim'\)\.onclick = \(\) => setPanelOpen\(false\)/, 'tapping the scrim must close the panel');
  assert.match(html, /addEventListener\('keydown', onPanelKeydown\)/, 'the panel keydown handler must be registered');
});

test('mobile preview panel: dialog and modal semantics only apply while the drawer is open', () => {
  const semantics = fnBody('function applyPanelSemantics()');
  assert.match(semantics, /setAttribute\('role', 'dialog'\)/, 'opening must turn the panel into a dialog');
  assert.match(semantics, /setAttribute\('aria-modal', 'true'\)/, 'opening must apply aria-modal');
  assert.match(semantics, /setAttribute\('role', 'region'\)/, 'closing must restore the plain region');
  assert.match(semantics, /removeAttribute\('aria-modal'\)/, 'closing must drop aria-modal');

  const open = fnBody('function setPanelOpen(open');
  assert.match(open, /applyPanelSemantics\(\)/, 'every open/close must refresh the panel semantics');
  assert.match(html, /if \(panelOpen && w > 900\) setPanelOpen\(false, false\)/,
    'resizing to desktop while open must drop the modal semantics without stealing focus');
});

test('mobile preview panel: Tab and Shift+Tab stay inside the open panel and Escape still closes it', () => {
  const handler = fnBody('function onPanelKeydown(e)');
  assert.match(handler, /if \(!panelOpen\) return/, 'the trap must be inactive while the panel is closed');
  assert.match(handler, /'Escape'/, 'Escape must be handled by the panel keydown');
  assert.match(handler, /setPanelOpen\(false\)/, 'Escape must close the panel');
  assert.match(handler, /'Tab'/, 'Tab must be intercepted inside the panel');
  assert.match(handler, /e\.shiftKey/, 'Shift+Tab must be handled too');
  assert.match(handler, /preventDefault\(\)/, 'the wrap must stop the native Tab that would leave the panel');
  assert.match(handler, /\.focus\(\)/, 'the wrap must move focus to the first/last element');

  const focusables = fnBody('function panelFocusables()');
  assert.match(focusables, /#previewPanel|previewPanel/, 'focusables must come from the panel');
  assert.match(focusables, /\[contenteditable\]/, 'editable captions count as focusable inside the panel');
  assert.match(focusables, /!el\.disabled/, 'disabled controls must be skipped');
});

test('mobile preview panel: the jump link opens the panel instead of scrolling', () => {
  const at = html.indexOf("$('.jump')");
  assert.ok(at >= 0, 'the jump link must be wired to the panel');
  const chunk = html.slice(at, at + 160);
  assert.match(chunk, /preventDefault\(\)/, 'the jump link must not navigate to #top');
  assert.match(chunk, /setPanelOpen\(true\)/, 'the jump link must open the panel');
  assert.match(mobileCss(), /\.jump\{display:inline-flex/, 'the jump link stays mobile-only');
});

test('mobile preview panel: i18n keys exist in both languages', () => {
  for (const key of ['preview.open', 'preview.title', 'preview.close']) {
    for (const lang of LANGS) {
      assert.ok(Object.prototype.hasOwnProperty.call(MESSAGES[lang], key), `missing i18n key "${key}" in ${lang}`);
      assert.ok(MESSAGES[lang][key].trim().length > 0, `${lang}.${key} must not be empty`);
    }
    assert.notEqual(MESSAGES.es[key], MESSAGES.en[key], `${key} must be translated`);
  }
});

test('mobile preview panel: previewWidth fallback matches the CSS panel width (S1)', () => {
  assert.match(fnBody('function previewWidth(extra)'), /Math\.min\(cw \* 0\.92, 420\)/,
    'the JS fallback must mirror the CSS min(92vw,420px)');
  assert.match(mobileCss(), /\.preview-panel\{[^}]*width:min\(92vw,\s*420px\)/,
    'the CSS panel width must stay in sync with the JS fallback');
});

test('mobile preview panel: zoom inputs keep an implicit label association (S2)', () => {
  const m = html.match(/<label class="zoom">[\s\S]*?<input[^>]*data-zoom[^>]*>/);
  assert.ok(m, 'each zoom input must live inside its <label> (no for=/id pair since the id was dropped)');
  assert.doesNotMatch(html, /for="zoomR"/, 'no stale for="zoomR" reference may remain');
});

test('mobile preview panel: the desktop bar keeps its baseline rule with the wrapped controls (S3)', () => {
  const desktop = desktopCss();
  assert.match(desktop, /\.ctlbar\{display:flex;align-items:center;gap:18px;margin-left:auto\}/,
    'the desktop .ctlbar rule must stay byte-identical to the baseline');
  assert.match(desktop, /\.ctl\{display:flex;align-items:center;gap:18px\}/,
    'the new .ctl wrapper must keep the baseline 18px gap');
});
