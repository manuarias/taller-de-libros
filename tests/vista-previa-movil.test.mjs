import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { MESSAGES, LANGS } from '../site/i18n.mjs';
import {
  focusTrapTarget, previewWidthFor, MOBILE_BREAKPOINT,
  focusTrapElement, previewWidthFromElement, panelAria
} from '../site/core.mjs';

const html = await readFile(new URL('../site/index.html', import.meta.url), 'utf8');
const coreSrc = await readFile(new URL('../site/core.mjs', import.meta.url), 'utf8');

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
const coreFnBody = signature => {
  const at = coreSrc.indexOf(signature);
  assert.ok(at >= 0, `core.mjs must declare ${signature}`);
  return blockFrom(coreSrc, at);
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

test('mobile preview panel: the fixed bar height is measured at runtime and the page reserves it', () => {
  const css = mobileCss();
  const appRule = css.match(/\.app\{[^}]*\}/);
  assert.ok(appRule, 'the mobile query must style .app');
  assert.match(appRule[0], /padding-bottom:var\(--ctlbar-h, 58px\)/,
    'the page must reserve the measured bar height with the 58px fallback');
  assert.doesNotMatch(appRule[0], /env\(/,
    'the measured bar height already includes the safe area, so .app must not add env() a second time');
  assert.match(css, /\.ctlbar\{[^}]*padding:8px 12px calc\(8px \+ env\(safe-area-inset-bottom\)\)/,
    'the fixed bar must pad for the bottom safe area so its measured height includes it');
  assert.doesNotMatch(css, /--ctlbar-h:\s*\d+px/, 'no hand-maintained --ctlbar-h literal may remain in CSS');

  const sync = fnBody('function syncCtlbarHeight()');
  assert.match(sync, /#ctlbar/, 'the measured element must be the fixed bar');
  assert.match(sync, /getBoundingClientRect\(\)\.height/, 'the height must come from the rendered bar');
  assert.match(sync, /setProperty\('--ctlbar-h'/, 'mobile must write the measured height into --ctlbar-h');
  assert.match(sync, /removeProperty\('--ctlbar-h'\)/, 'desktop must drop the variable');
  assert.match(sync, /matchMedia\(`\(max-width:\$\{MOBILE_BREAKPOINT\}px\)`\)/,
    'the mobile check must reuse MOBILE_BREAKPOINT');
  assert.match(fnBody('function renderStats(pages, low)'), /syncCtlbarHeight\(\)/,
    'every bar render must re-measure the bar');
  assert.match(fnBody("addEventListener('resize', () =>"), /syncCtlbarHeight\(\)/,
    'a resize must re-measure the bar');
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
  assert.match(width, /previewWidthFromElement\(/, 'previewWidth must delegate to the pure helper in core.mjs');
  assert.match(width, /previewPanel/, 'the mobile width must come from the panel');
  assert.match(coreSrc, /panel && panel\.clientWidth/, 'the helper must measure the panel element');
});

test('mobile preview panel: toggle keeps aria-expanded/aria-controls and controls stay shared without duplicate ids', () => {
  assert.match(html, /data-preview-toggle[^`]*aria-controls="previewPanel"[^`]*aria-expanded="\$\{panelOpen/,
    'the toggle must point at the panel and render the current expanded state');
  assert.match(html, /querySelectorAll\('\[data-preview-toggle\]'\)/, 'aria-expanded must stay in sync after each render');
  assert.match(fnBody('function renderStats(pages, low)'), /wirePreviewControls\(\);/,
    'the render must wire the preview controls through wirePreviewControls');
  assert.doesNotMatch(html, /wireViewControls/, 'the old wireViewControls name must be gone');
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
  assert.match(open, /querySelectorAll\('\[data-preview-toggle\]'\)\.forEach\(b => b\.setAttribute\('aria-expanded', String\(panelOpen\)\)\)/,
    'setPanelOpen must sync aria-expanded once on the existing toggles, after the optional renderMain');
  assert.equal((open.match(/setAttribute\('aria-expanded'/g) || []).length, 1, 'aria-expanded must be written in one place only');
  assert.doesNotMatch(open, /const mark/, 'no duplicated mark() sync may remain');
  assert.match(open, /renderMain\(\)/, 'the preview is re-rendered when the panel opens');
  assert.match(open, /\.focus\(\)/, 'focus must move into the panel and back to the toggle');
  assert.match(html, /\$\('#previewClose'\)\.onclick = \(\) => setPanelOpen\(false\)/, 'the × button must close the panel');
  assert.match(html, /\$\('#previewScrim'\)\.onclick = \(\) => setPanelOpen\(false\)/, 'tapping the scrim must close the panel');
  assert.match(html, /addEventListener\('keydown', onPanelKeydown\)/, 'the panel keydown handler must be registered');
});

test('mobile preview panel: dialog and modal semantics only apply while the drawer is open', () => {
  const semantics = fnBody('function applyPanelSemantics()');
  assert.match(semantics, /panelAria\(panelOpen\)/, 'the DOM semantics must come from the pure mapping');
  assert.match(semantics, /setAttribute\('role',/, 'the mapped role must be applied');
  assert.match(semantics, /setAttribute\('aria-modal',/, 'an open panel must apply aria-modal');
  assert.match(semantics, /removeAttribute\('aria-modal'\)/, 'closing must drop aria-modal');

  const open = fnBody('function setPanelOpen(open');
  assert.match(open, /applyPanelSemantics\(\)/, 'every open/close must refresh the panel semantics');
  assert.match(html, /if \(panelOpen && w > MOBILE_BREAKPOINT\) setPanelOpen\(false, false\)/,
    'resizing to desktop while open must drop the modal semantics without stealing focus');
});

test('mobile preview panel: Tab and Shift+Tab stay inside the open panel and Escape still closes it', () => {
  const handler = fnBody('function onPanelKeydown(e)');
  assert.match(handler, /if \(!panelOpen\) return/, 'the trap must be inactive while the panel is closed');
  assert.match(handler, /'Escape'/, 'Escape must be handled by the panel keydown');
  assert.match(handler, /setPanelOpen\(false\)/, 'Escape must close the panel');
  assert.match(handler, /'Tab'/, 'Tab must be intercepted inside the panel');
  assert.match(handler, /focusTrapElement\(/, 'the wrap target must come from the pure focusTrapElement helper');
  assert.match(handler, /panelFocusables\(\)/, 'the candidate list must come from panelFocusables');
  assert.match(handler, /document\.activeElement/, 'the active element must be the one looked up in the list');
  assert.match(handler, /e\.shiftKey/, 'Shift+Tab must be handled too');
  assert.match(handler, /preventDefault\(\)/, 'the wrap must stop the native Tab that would leave the panel');
  assert.match(handler, /\.focus\(\)/, 'the wrap must move focus to the returned element');

  const focusables = fnBody('function panelFocusables()');
  assert.match(focusables, /#previewPanel|previewPanel/, 'focusables must come from the panel');
  assert.match(focusables, /\[contenteditable\]/, 'editable captions count as focusable inside the panel');
  assert.match(focusables, /!el\.disabled/, 'disabled controls must be skipped');
});

test('mobile preview panel: the jump link is wired on every render instead of a one-shot binding', () => {
  const wire = fnBody('function wirePreviewControls()');
  assert.match(wire, /querySelectorAll\('\.jump'\)/, 'the render-time wiring must bind every .jump link');
  assert.match(wire, /preventDefault\(\)/, 'the jump link must not navigate to #top');
  assert.match(wire, /setPanelOpen\(true\)/, 'the jump link must open the panel');
  assert.doesNotMatch(html, /\$\('\.jump'\)\.onclick/, 'no one-shot module-scope jump binding may remain');
  assert.match(mobileCss(), /\.jump\{display:inline-flex/, 'the jump link stays mobile-only');
});

test('mobile preview panel: the jump link copy carries no down arrow in ES, EN or the HTML fallback', () => {
  assert.doesNotMatch(MESSAGES.es['brand.jump'], /↓/, 'the ES jump label must not show a down arrow');
  assert.doesNotMatch(MESSAGES.en['brand.jump'], /↓/, 'the EN jump label must not show a down arrow');
  const anchor = html.match(/<a class="jump"[^>]*data-i18n="brand\.jump"[^>]*>([^<]*)<\/a>/);
  assert.ok(anchor, 'index.html must keep the static .jump anchor as the brand.jump fallback');
  assert.doesNotMatch(anchor[1], /↓/, 'the static .jump fallback text must not show a down arrow');
});

test('MOBILE_BREAKPOINT: one constant ties the CSS media query to the width formula', () => {
  assert.equal(MOBILE_BREAKPOINT, 900, 'the mobile breakpoint must stay 900px');
  const media = html.match(/@media \(max-width:(\d+)px\)/);
  assert.ok(media, 'index.html must declare its mobile max-width media query');
  assert.equal(Number(media[1]), MOBILE_BREAKPOINT, 'the mobile media query width must equal MOBILE_BREAKPOINT');
  assert.match(html, new RegExp(`@media \\(max-width:${MOBILE_BREAKPOINT}px\\)\\{\\s*/\\*[^*]*MOBILE_BREAKPOINT`),
    'the mobile media query must carry a comment pointing at MOBILE_BREAKPOINT');
  assert.equal((coreSrc.match(/900/g) || []).length, 1, 'the bare 900 literal may appear only in the MOBILE_BREAKPOINT definition');
  assert.match(coreFnBody('function previewWidthFor(cw, panelWidth, extra)'), /cw <= MOBILE_BREAKPOINT/,
    'previewWidthFor must compare against the shared constant');
  assert.equal(previewWidthFor(MOBILE_BREAKPOINT, 360, 0), 360 - 16, 'the breakpoint itself is still mobile');
  assert.equal(previewWidthFor(MOBILE_BREAKPOINT + 1, 420, 0), MOBILE_BREAKPOINT + 1 - (360 + 56), 'one px past is desktop');
});

test('focusTrapElement: returns the element to focus, or null to let the native Tab run', () => {
  const a = {id:'a'}, b = {id:'b'}, c = {id:'c'};
  const items = [a, b, c];
  assert.equal(focusTrapElement(items, c, false), a, 'Tab on the last element wraps to the first element');
  assert.equal(focusTrapElement(items, a, true), c, 'Shift+Tab on the first element wraps to the last element');
  assert.equal(focusTrapElement(items, b, false), null, 'Tab in the middle lets the browser move focus');
  assert.equal(focusTrapElement(items, b, true), null, 'Shift+Tab in the middle lets the browser move focus');
  assert.equal(focusTrapElement(items, {id:'outside'}, false), a, 'focus outside the panel captures the first element');
  assert.equal(focusTrapElement(items, {id:'outside'}, true), c, 'Shift+Tab from outside captures the last element');
  assert.equal(focusTrapElement(items, null, false), a, 'a null activeElement captures the first element');
  const only = {id:'only'};
  assert.equal(focusTrapElement([only], only, false), only, 'a single item wraps to itself');
  assert.equal(focusTrapElement([only], only, true), only, 'a single item wraps to itself backwards');
  assert.equal(focusTrapElement([], a, false), null, 'no items means nothing to focus');
  assert.equal(focusTrapElement([], a, true), null, 'no items means nothing to focus backwards');
  assert.equal(focusTrapElement(null, a, false), null, 'a missing item list means nothing to focus');
});

test('previewWidthFromElement: measures the panel only on mobile and delegates to previewWidthFor', () => {
  assert.equal(previewWidthFromElement(390, {clientWidth:360}, 0), previewWidthFor(390, 360, 0),
    'mobile must use the measured panel width');
  assert.equal(previewWidthFromElement(390, {clientWidth:360}, 32), previewWidthFor(390, 360, 32),
    'mobile forwards extra to the formula');
  assert.equal(previewWidthFromElement(1280, {clientWidth:360}, 0), previewWidthFor(1280, 360, 0),
    'desktop ignores the panel width');
  assert.equal(previewWidthFromElement(1280, null, 0), 1280 - (360 + 56), 'a null panel still yields the desktop formula');
  assert.equal(previewWidthFromElement(390, null, 0), previewWidthFor(390, undefined, 0),
    'a null panel falls back to the CSS panel width on mobile');
  assert.equal(previewWidthFromElement(390, undefined, undefined), previewWidthFor(390, undefined, undefined),
    'an undefined panel falls back too');
  assert.equal(previewWidthFromElement(390, {clientWidth:0}, 0), Math.max(0, Math.min(390 * 0.92, 420) - 16),
    'a zero-width closed panel falls back to min(92vw,420px)');
});

test('panelAria: open maps to a modal dialog and closed to a plain labelled region', () => {
  assert.deepEqual(panelAria(true), {role:'dialog', modal:'true'}, 'open maps to role=dialog + aria-modal=true');
  assert.deepEqual(panelAria(false), {role:'region', modal:null}, 'closed maps to role=region without aria-modal');
});

test('focusTrapTarget: wraps Tab and Shift+Tab inside the panel and lets the default run otherwise', () => {
  assert.equal(focusTrapTarget(-1, 5, false), 0, 'Tab from outside the panel enters at the first item');
  assert.equal(focusTrapTarget(-1, 5, true), 4, 'Shift+Tab from outside the panel enters at the last item');
  assert.equal(focusTrapTarget(4, 5, false), 0, 'Tab on the last item wraps to the first');
  assert.equal(focusTrapTarget(0, 5, true), 4, 'Shift+Tab on the first item wraps to the last');
  assert.equal(focusTrapTarget(2, 5, false), null, 'Tab in the middle proceeds natively');
  assert.equal(focusTrapTarget(2, 5, true), null, 'Shift+Tab in the middle proceeds natively');
  assert.equal(focusTrapTarget(0, 1, false), 0, 'a single item wraps to itself on Tab');
  assert.equal(focusTrapTarget(0, 1, true), 0, 'a single item wraps to itself on Shift+Tab');
  assert.equal(focusTrapTarget(-1, 0, false), null, 'no items means nothing to focus');
  assert.equal(focusTrapTarget(0, 0, true), null, 'no items means nothing to focus');
  assert.equal(focusTrapTarget(5, 5, false), 0, 'index==count is outside the panel -> first');
  assert.equal(focusTrapTarget(5, 5, true), 4, 'index==count is outside the panel -> last');
  assert.equal(focusTrapTarget(0, -1, false), null, 'negative count -> null');
  assert.equal(focusTrapTarget(-2, 3, false), 0, 'far-outside index still captures the first');
});

test('previewWidthFor: desktop formula, mobile panel, CSS fallback, extra and clamp', () => {
  assert.equal(previewWidthFor(1280, 420, 0), 1280 - (360 + 56), 'desktop subtracts the sidebar and gutter');
  assert.equal(previewWidthFor(1280, 420, 32), 1280 - (360 + 56) - 32, 'desktop subtracts extra too');
  assert.equal(previewWidthFor(1280, 420), 1280 - (360 + 56), 'missing extra defaults to zero');
  assert.equal(previewWidthFor(900, 360, 0), 360 - 16, '900px is still mobile: panel width minus the 16px of the two 8px side paddings');
  assert.equal(previewWidthFor(901, 420, 0), 901 - (360 + 56), '901px is desktop');
  assert.equal(previewWidthFor(390, 360, 32), 360 - 16 - 32, 'mobile subtracts extra as well');
  assert.equal(previewWidthFor(390, 0, 0), Math.max(0, Math.min(390 * 0.92, 420) - 16),
    'missing panel width falls back to the CSS min(92vw,420px)');
  assert.equal(previewWidthFor(600, 0, 0), Math.max(0, Math.min(600 * 0.92, 420) - 16),
    'the fallback caps at 420px');
  assert.equal(previewWidthFor(390, 10, 0), 0, 'mobile width clamps at zero');
  assert.equal(previewWidthFor(1280, 999, 0), 864, 'desktop must ignore the panel width entirely');
  assert.equal(previewWidthFor(390, undefined, undefined), Math.min(390 * 0.92, 420) - 16,
    'undefined panel/extra fall back');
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
  assert.match(coreSrc, /Math\.min\(cw \* 0\.92, 420\)/,
    'the pure fallback must mirror the CSS min(92vw,420px)');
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
