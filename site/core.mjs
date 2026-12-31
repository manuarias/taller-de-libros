/* Pure core of Taller de Libros: no DOM, no window/localStorage globals, no dependencies.
   Everything that needs context (state, images, storage) receives it as a parameter. */
import { t, DEFAULT_LANG } from './i18n.mjs';

/* ---------- page-spec ---------- */
const SIZES = {a5:[148,210],a4:[210,297],letter:[215.9,279.4],trade:[152.4,228.6],sq21:[210,210],sq20:[200,200],sq15:[150,150]};
const FONTS = {display:'"Bodoni Moda", "Bodoni 72", Georgia, serif',
  body:'"EB Garamond", "Iowan Old Style", "Palatino", Georgia, serif',
  ui:'Jost, "Avenir Next", "Futura", sans-serif'};
const PAGE_INK = '#1c1915', PAGE_RED = '#d2452b', LOWRES_DPI = 150;
/* perceived brightness (0–255, ITU-R BT.601 weights): above ~150 is a light background */
function isLight(hex){
  const value = parseInt(hex.slice(1), 16);
  const red = value >> 16;
  const green = (value >> 8) & 255;
  const blue = value & 255;
  const luma = (red * 299 + green * 587 + blue * 114) / 1000;
  return luma > 150;
}
function pageDims(st){
  let [W,H] = SIZES[st.size];
  if (W !== H && (st.orient === 'landscape') !== (W > H)) [W,H] = [H,W];
  return {W,H};
}
function grid(layout,W,H){
  return {full:[1,1],single:[1,1],duo:W>H?[2,1]:[1,2],quad:[2,2],six:W>H?[3,2]:[2,3]}[layout];
}
const upper = t => String(t).toUpperCase();
/* one source of truth: boxes, colors and typography for one page (all in mm) */
function pageSpec(p, num, b, st){
  const {W,H} = pageDims(st);
  const m = st.margin, PW = W+2*b, PH = H+2*b, F = FONTS[st.font];
  const dark = p.type === 'cover' || p.type === 'back';
  const ink = PAGE_INK, white = '#fff';
  const spec = {
    type: p.type, W, H, m, b, PW, PH,
    dark,
    background: dark ? st.coverBg : st.pageBg,
    image: null,
    shade: null,
    band: null,
    text: null,
    backAuthor: null,
    slots: [],
    pageNumber: null,
    guides: {
      enabled: !!st.guides,
      lowresDpi: LOWRES_DPI,
      trim: b > 0 ? { x:b, y:b, w:W, h:H } : null,
      margin: (p.type !== 'blank' && p.type !== 'back') ? { x:b+m, y:b+m, w:W-2*m, h:H-2*m } : null
    }
  };
  const coverBlocks = () => {
    const titleScale = st.coverTitleSize === 'small' ? .8 : st.coverTitleSize === 'large' ? 1.25 : 1;
    const titleSize = W*.1*titleScale;
    const blocks = [{kind:'title', text:st.title, raw:st.title, size:titleSize, lh:.95, gap:0,
      family:st.font, font:`${titleSize}px ${F}`}];
    if (st.subtitle) blocks.push({kind:'subtitle', text:st.subtitle, raw:st.subtitle, size:W*.038, lh:1.2, gap:W*.02,
      family:'body', font:`italic ${W*.038}px ${FONTS.body}`});
    if (st.author) blocks.push({kind:'author', text:upper(st.author), raw:st.author, size:W*.022, lh:1.3, gap:W*.04,
      family:st.font, font:`${W*.022}px ${F}`});
    return blocks;
  };
  if (p.type === 'cover'){
    const light = isLight(st.coverBg);
    const textColor = light ? ink : white;
    const style = st.coverStyle;
    // fallbacks keep legacy geometry when the new state keys are absent
    const pos = st.coverPos || (style === 'framed' ? 'top' : 'bottom');
    const align = st.coverAlign || 'left';
    if (p.img && style === 'full'){
      spec.image = { x:0, y:0, w:PW, h:PH, fit:'cover' };
      spec.shade = { x:0, y:PH*.45, w:PW, h:PH*.55,
        css:'linear-gradient(transparent,rgba(0,0,0,.55))',
        stops:[[0,'rgba(0,0,0,0)'],[1,'rgba(0,0,0,.55)']] };
      spec.text = { x:b+m, y:b+m, w:W-2*m, h:H-2*m, color:white, valign:pos, halign:align, blocks:coverBlocks() };
    } else if (p.img && style === 'band'){
      spec.image = { x:0, y:0, w:PW, h:PH, fit:'cover' };
      // full-width solid band (~36% of page height) at top, center or bottom
      const bh = PH*.36;
      const by = pos === 'top' ? 0 : pos === 'center' ? (PH-bh)/2 : PH-bh;
      spec.band = { x:0, y:by, w:PW, h:bh, color:st.coverBg };
      const padX = W*.08, padY = PH*.03;
      spec.text = { x:padX, y:by+padY, w:PW-2*padX, h:bh-2*padY,
        color:light ? ink : white, valign:'center', halign:align, blocks:coverBlocks() };
    } else if (p.img){
      const ih = (H-2*m)*0.66;
      spec.image = { x:b+m, y:b+m, w:W-2*m, h:ih, fit:'cover' };
      spec.text = { x:b+m, y:b+m+ih+m*.6, w:W-2*m, h:H-2*m-ih-m*.6, color:textColor, valign:pos, halign:align, blocks:coverBlocks() };
    } else {
      spec.text = { x:b+m, y:b+m, w:W-2*m, h:H-2*m, color:textColor, valign:pos, halign:align, blocks:coverBlocks() };
    }
  } else if (p.type === 'back'){
    if (st.author){
      // legacy back author sits bottom-center when the new keys are absent
      const pos = st.coverPos || 'bottom';
      const align = st.coverAlign || 'center';
      const baselineY = pos === 'top' ? b+m+4 : pos === 'center' ? (b+H)/2+1.5 : b+H-m;
      const x = align === 'left' ? b+m : align === 'right' ? b+W-m : PW/2;
      const boxX = align === 'center' ? 0 : b+m;
      const boxW = align === 'center' ? PW : W-2*m;
      spec.backAuthor = {
        text: upper(st.author),
        size: 2.8,
        font: `2.8px ${F}`,
        color: isLight(st.coverBg) ? ink : 'rgba(255,255,255,.75)',
        x,
        baselineY,
        box: { x:boxX, y:baselineY-4, w:boxW, h:5 },
        letterSpacing: '.25em',
        valign: pos,
        halign: align
      };
    }
  } else if (p.type === 'title'){
    const blocks = [{kind:'title', text:st.title, raw:st.title, size:W*.075, lh:.95, gap:0,
      family:st.font, font:`${W*.075}px ${F}`}];
    if (st.subtitle) blocks.push({kind:'subtitle', text:st.subtitle, raw:st.subtitle, size:W*.032, lh:1.2, gap:W*.025,
      family:'body', font:`italic ${W*.032}px ${FONTS.body}`});
    blocks.push({kind:'rule', rule:true, w:W*.08, size:.4, gap:W*.05, color:PAGE_RED});
    if (st.author) blocks.push({kind:'author', text:upper(st.author), raw:st.author, size:W*.02, lh:1.3, gap:W*.05,
      family:st.font, font:`${W*.02}px ${F}`});
    spec.text = { x:b+m, y:b+m, w:W-2*m, h:H-2*m, color:ink, valign:'center', halign:'center', blocks };
  } else if (p.type === 'text'){
    const blocks = [{kind:'text', text:st.dedication, raw:st.dedication, size:W*.038, lh:1.45, gap:0,
      family:'body', font:`${W*.038}px ${FONTS.body}`}];
    spec.text = { x:b+m, y:b+m, w:W-2*m, h:H-2*m, color:isLight(st.pageBg) ? ink : white,
      valign:'center', halign:'center', blocks };
  } else if (p.type === 'content'){
    if (st.layout === 'full'){
      spec.slots.push({ index:0, x:0, y:0, w:PW, h:PH, fit:'cover', caption:null });
    } else {
      const [cols,rows] = grid(st.layout, W, H);
      const g = st.gap, capH = st.captions ? Math.max(5, W*.035) : 0;
      const cw = W-2*m, ch = H-2*m;
      const sw = (cw - g*(cols-1))/cols, sh = (ch - g*(rows-1))/rows;
      p.imgs.forEach((im,i)=>{
        const x = b+m+(i%cols)*(sw+g), y = b+m+Math.floor(i/cols)*(sh+g);
        let caption = null;
        if (st.captions){
          const fs = Math.min(3.4, W*.02);
          caption = {
            text: im.caption,
            x, y: y+sh-capH+capH*.25, w:sw, h:capH*.75,
            fs, lh:1.2,
            color: isLight(st.pageBg) ? ink : white,
            font: `italic ${fs}px ${FONTS.body}`,
            baselineY: y+sh-capH+capH*.25+fs
          };
        }
        spec.slots.push({ index:i, x, y, w:sw, h:sh-capH, fit:st.fit, caption });
      });
    }
  }
  if (st.pageNumbers && p.type === 'content'){
    const fs = Math.min(3.2, W*.02), pos = Math.max(m/2 - fs/2, 2.5);
    spec.pageNumber = {
      text: String(num),
      fs, pos,
      x: PW/2,
      baselineY: b+H-pos,
      box: { x:0, y:b+H-pos-fs, w:PW, h:fs*1.3 },
      color: st.layout === 'full' ? white : (isLight(st.pageBg) ? ink : white),
      font: `${fs}px ${FONTS.body}`,
      shadow: st.layout === 'full' ? { css:'0 0 1mm rgba(0,0,0,.6)', color:'rgba(0,0,0,.6)', blur:1 } : null
    };
  }
  return spec;
}

/* ---------- defaults ---------- */
const DEF = {size:'a5',orient:'portrait',margin:12,bleed:3,imposition:'single',pad4:false,layout:'single',fit:'contain',gap:5,
  pageBg:'#ffffff',captions:false,pageNumbers:true,guides:true,cover:true,coverFromFirst:true,coverStyle:'full',
  coverPos:'bottom',coverAlign:'left',coverTitleSize:'normal',
  title:'Cuaderno de imágenes',subtitle:'',author:'',dedication:'',font:'display',coverBg:'#1c1915',titlePage:true,endpapers:true,zoom:1,dpi:'300',target:'home',paper:'a4',minMargin:6,marks:true,lang:'es'};

/* ---------- robustness ---------- */
const MAX_CANVAS_PX = 16777216;
/* clamp a numeric value into [min,max]; empty/NaN → min (or 0) */
function clampNum(v, min, max){
  const lo = min != null && min !== '' && Number.isFinite(+min) ? +min : null;
  const hi = max != null && max !== '' && Number.isFinite(+max) ? +max : null;
  let n = +v;
  if (Number.isNaN(n)) n = lo ?? 0;
  if (lo !== null && n < lo) n = lo;
  if (hi !== null && n > hi) n = hi;
  return n;
}
/* canvas pixels for one PDF face at the requested dpi, capped at maxPx (Safari/iOS ~16.8 MP) */
function canvasPlan(wmm, hmm, dpi, maxPx = MAX_CANVAS_PX){
  const per = dpi/25.4;
  let w = Math.round(wmm*per), h = Math.round(hmm*per);
  if (w*h <= maxPx) return {w, h, dpi, requestedDpi: dpi, reduced: false};
  const k = Math.sqrt(maxPx/(w*h));
  w = Math.max(1, Math.floor(w*k)); h = Math.max(1, Math.floor(h*k));
  while (w*h > maxPx){ if (w >= h) w = Math.max(1, w-1); else h = Math.max(1, h-1); }
  const eff = Math.floor(Math.min(w/(wmm/25.4), h/(hmm/25.4)));
  return {w, h, dpi: eff, requestedDpi: dpi, reduced: true};
}

/* ---------- settings ---------- */
const SETTINGS_VER = 1;
function settingsPayload(st){ return JSON.stringify({...st, v: SETTINGS_VER}); }
/* raw settings text that JSON.parse can always handle: corrupt or non-object → '{}' */
function safeStoredRaw(raw){
  if (raw == null || raw === '') return '{}';
  try {
    const v = JSON.parse(raw);
    return v && typeof v === 'object' && !Array.isArray(v) ? raw : '{}';
  } catch { return '{}'; }
}
/* load + migrate stored settings; storage only needs getItem(text) */
function bootSettings(storage, def){
  let raw = null;
  try {
    raw = storage && typeof storage.getItem === 'function' ? storage.getItem('taller-libros') : null;
  } catch { raw = null; }
  const stored = JSON.parse(safeStoredRaw(raw));
  const s = Object.assign({}, def, stored);
  if (!stored.imposition) s.imposition = stored.booklet ? 'booklet' : 'single';
  if (!['single','booklet','stack'].includes(s.imposition)) s.imposition = 'single';
  delete s.v;
  delete s.booklet;
  return s;
}

/* ---------- debounce ---------- */
function debounce(fn, ms){
  let t = null;
  const run = (...args) => {
    clearTimeout(t);
    t = setTimeout(() => { t = null; fn(...args); }, ms);
  };
  run.cancel = () => { clearTimeout(t); t = null; };
  return run;
}

/* ---------- project-store ---------- */
/* persisted project: database `taller-libros`, store `meta` (order + captions) and store `images` (id, name, blob) */
const PROJ_DB = 'taller-libros', PROJ_VER = 1, PROJ_META_KEY = 'project';
/* image ids are integers; anything else is not a usable id */
function toProjectId(v){
  if (typeof v === 'number') return Number.isInteger(v) ? v : null;
  if (typeof v === 'string'){ const t = v.trim(); return /^-?\d+$/.test(t) ? Number(t) : null; }
  return null;
}
/* caption derived from the file name, used when the project has none stored */
function defaultCaption(name){
  return String(name == null ? '' : name).replace(/\.[^.]+$/,'').replace(/[_-]+/g,' ');
}
/* shape of what comes back from IndexedDB: {order:[id…], captions:{id:text}} */
function normalizeProjectMeta(raw){
  const out = {order:[], captions:{}};
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;
  const seen = new Set();
  for (const v of Array.isArray(raw.order) ? raw.order : []){
    const id = toProjectId(v);
    if (id === null || seen.has(id)) continue;
    seen.add(id); out.order.push(id);
  }
  if (raw.captions && typeof raw.captions === 'object' && !Array.isArray(raw.captions)){
    for (const [k,v] of Object.entries(raw.captions)){
      const id = toProjectId(k);
      if (id !== null && typeof v === 'string') out.captions[id] = v;
    }
  }
  return out;
}
/* records in the saved order; unknown records keep their relative place at the end */
function orderRecords(records, order){
  const list = [];
  for (const r of Array.isArray(records) ? records : []){
    if (!r || typeof r !== 'object') continue;
    const id = toProjectId(r.id);
    if (id === null) continue;
    list.push(Object.assign({}, r, {id}));
  }
  const byId = new Map(list.map(r => [r.id, r]));
  const out = [];
  for (const raw of Array.isArray(order) ? order : []){
    const id = toProjectId(raw);
    const r = id === null ? null : byId.get(id);
    if (r){ byId.delete(id); out.push(r); }
  }
  for (const r of list) if (byId.has(r.id)){ byId.delete(r.id); out.push(r); }
  return out;
}
/* meta of the current project: image order plus the caption of each image */
function projectMetaOf(list){
  const meta = {order:[], captions:{}};
  for (const im of Array.isArray(list) ? list : []){
    const id = toProjectId(im && im.id);
    if (id === null) continue;
    meta.order.push(id);
    if (typeof im.caption === 'string') meta.captions[id] = im.caption;
  }
  return meta;
}
/* pure write plan: blobs worth keeping, new records to put and stored ids to delete */
function projectPersistOps(images, persisted){
  const stored = persisted instanceof Set ? persisted : new Set(Array.isArray(persisted) ? persisted : []);
  const keep = new Set(), puts = [];
  for (const im of Array.isArray(images) ? images : []){
    if (!im || !im.blob) continue;
    keep.add(im.id);
    if (!stored.has(im.id)) puts.push({id:im.id, name:im.name, blob:im.blob});
  }
  const deletes = [...stored].filter(id => !keep.has(id));
  return {keep, puts, deletes};
}
/* pure restore plan: normalize stored records, apply saved order and count discarded ones */
function projectRestorePlan(records, meta){
  const raw = Array.isArray(records) ? records : [];
  const recs = orderRecords(raw
    .map(r => (r && r.blob ? {id: Number(r.id), name: String(r.name == null ? '' : r.name), blob: r.blob} : null))
    .filter(Boolean), meta && meta.order)
    .filter(r => Number.isFinite(r.id));
  return {recs, dropped: raw.length - recs.length};
}
/* visible status message for local persistence/restore problems */
function storeWarningText(st, lang = DEFAULT_LANG){
  if (!st) return '';
  if (st.unavailable) return t(lang, 'store.unavailable');
  if (st.restoreFailed > 0)
    return t(lang, st.restoreFailed === 1 ? 'store.restoreFailed.one' : 'store.restoreFailed.other', {n: st.restoreFailed});
  if (st.saveFailed) return t(lang, 'store.saveFailed');
  return '';
}

/* ---------- escape ---------- */
const esc = t => String(t).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

/* ---------- templates ---------- */
/* saved template format: {name, config}; config keeps only format/design/print keys, never texts or zoom */
const TEMPLATE_KEYS = ['size','orient','margin','bleed','imposition','pad4','layout','fit','gap','pageBg',
  'captions','pageNumbers','guides','cover','coverFromFirst','coverStyle',
  'coverPos','coverAlign','coverTitleSize','font','coverBg','titlePage','endpapers',
  'dpi','target','paper','minMargin','marks'];
const TEMPLATE_MAX = 50;
const TEMPLATE_NAME_MAX = 40;
const TEMPLATE_ENUMS = {
  size: ['a5','a4','letter','trade','sq21','sq20','sq15'],
  orient: ['portrait','landscape'],
  imposition: ['single','booklet','stack'],
  layout: ['full','single','duo','quad','six'],
  fit: ['contain','cover'],
  coverStyle: ['full','framed','band'],
  coverPos: ['top','center','bottom'],
  coverAlign: ['left','center','right'],
  coverTitleSize: ['small','normal','large'],
  font: ['display','body','ui'],
  dpi: ['300','150'],
  target: ['home','press'],
  paper: ['a4','letter','legal','a3']
};
const TEMPLATE_RANGES = {margin:[0,60], bleed:[0,10], gap:[0,30], minMargin:[0,25]};
const TEMPLATE_COLOR_RE = /^#[0-9a-fA-F]{6}$/;
const isPlainObject = v => v != null && typeof v === 'object' && !Array.isArray(v);
function templateConfig(st){
  const cfg = {};
  if (!isPlainObject(st)) return cfg;
  for (const k of TEMPLATE_KEYS) if (Object.prototype.hasOwnProperty.call(st, k)) cfg[k] = st[k];
  return cfg;
}
/* localStorage raw text → clean [{name, config}] (corrupt/non-array → []); last duplicate wins,
   names are trimmed to 40 chars, and at most the last 50 templates are kept */
function normalizeTemplates(raw){
  if (typeof raw !== 'string') return [];
  let parsed;
  try { parsed = JSON.parse(raw); } catch { return []; }
  if (!Array.isArray(parsed)) return [];
  const byName = new Map();
  for (const entry of parsed){
    if (!isPlainObject(entry) || typeof entry.name !== 'string' || !isPlainObject(entry.config)) continue;
    const name = entry.name.trim().slice(0, TEMPLATE_NAME_MAX);
    if (!name) continue;
    const config = {};
    for (const k of TEMPLATE_KEYS){
      if (!Object.prototype.hasOwnProperty.call(entry.config, k)) continue;
      const v = entry.config[k];
      const t = typeof v;
      if (t === 'string' || t === 'boolean' || (t === 'number' && Number.isFinite(v))) config[k] = v;
    }
    byName.delete(name);
    byName.set(name, {name, config});
  }
  return [...byName.values()].slice(-TEMPLATE_MAX);
}
/* new state with valid cfg values applied; numbers are clamped to their input range, invalid values ignored */
function applyTemplateConfig(st, cfg, def){
  const out = isPlainObject(st) ? {...st} : {};
  if (!isPlainObject(cfg) || !isPlainObject(def)) return out;
  for (const k of TEMPLATE_KEYS){
    if (!Object.prototype.hasOwnProperty.call(cfg, k) || !Object.prototype.hasOwnProperty.call(def, k)) continue;
    const v = cfg[k], dv = def[k];
    if (typeof dv === 'boolean'){
      if (typeof v === 'boolean') out[k] = v;
    } else if (typeof dv === 'number'){
      if (typeof v === 'number' && Number.isFinite(v)){
        const range = TEMPLATE_RANGES[k];
        // clamp accepted numbers to the range of the corresponding input
        out[k] = range ? Math.min(range[1], Math.max(range[0], v)) : v;
      }
    } else if (typeof dv === 'string'){
      if (k === 'pageBg' || k === 'coverBg'){
        if (typeof v === 'string' && TEMPLATE_COLOR_RE.test(v)) out[k] = v;
      } else if (TEMPLATE_ENUMS[k]){
        if (typeof v === 'string' && TEMPLATE_ENUMS[k].includes(v)) out[k] = v;
      }
    }
  }
  return out;
}

/* ---------- imposition ---------- */
/* 0-based page indices for each physical sheet and side */
function imposePages(N, mode){
  const sheets = [];
  if (mode === 'single'){
    for (let i=0;i<N;i+=2) sheets.push({A:[i], B: i+1<N ? [i+1] : null});
    return sheets;
  }
  if (N % 4) throw new Error('La imposición de 2 por cara necesita un múltiplo de 4 páginas.');
  for (let i=0;i<N/4;i++){
    if (mode === 'booklet') sheets.push({A:[N-1-2*i, 2*i], B:[2*i+1, N-2-2*i]});
    else if (mode === 'stack') sheets.push({A:[4*i, 4*i+2], B:[4*i+3, 4*i+1]});
  }
  return sheets;
}
/* two pages side by side (2W x H) at 100% on the chosen paper, in either orientation */
function twoUpFrame(W, H, paper){
  const w = 2*W, h = H, [pw0, ph0] = paper;
  if (w <= pw0 + 0.75 && h <= ph0 + 0.75) return {w, h, pw:pw0, ph:ph0};
  if (w <= ph0 + 0.75 && h <= pw0 + 0.75) return {w, h, pw:ph0, ph:pw0};
  return null;
}

/* ---------- print-model ---------- */
const PAPERS = {a4:[210,297],letter:[215.9,279.4],legal:[215.9,355.6],a3:[297,420]};
const MARK_GAP = 1, MARK_LEN = 4;
/* where each book side lands on the home printer paper: centered, scaled down only if needed */
function paperLayout(wmm, hmm, b, st){
  const [a,c] = PAPERS[st.paper];
  const extra = st.marks ? Math.max(0, MARK_GAP + MARK_LEN - b) : 0;
  const fit = (pw,ph) => Math.min(1, (pw-2*st.minMargin-2*extra)/wmm, (ph-2*st.minMargin-2*extra)/hmm);
  const sp = fit(a,c), sl = fit(c,a);
  const L = sl > sp + 1e-6 ? {w:c,h:a,k:sl} : {w:a,h:c,k:sp};
  L.x = (L.w - wmm*L.k)/2; L.y = (L.h - hmm*L.k)/2;
  return L;
}
const isTwoUpState = st => st.imposition === 'booklet' || st.imposition === 'stack';
function twoUpInfo(st){
  const {W,H} = pageDims(st);
  const f = twoUpFrame(W, H, PAPERS[st.paper]);
  return f ? Object.assign({fits:true, W, H}, f) : {fits:false, W, H};
}
/* ---------- page sequence ---------- */
function buildPages(images, st){
  const {W,H} = pageDims(st);
  const pages = [];
  let pool = [...images], coverImg = null;
  if (st.cover){
    if (st.coverFromFirst && pool.length) coverImg = pool.shift();
    pages.push({type:'cover', img:coverImg});
    if (st.endpapers) pages.push({type:'blank'});
  }
  if (st.titlePage) pages.push({type:'title'});
  if (st.dedication && st.dedication.trim()) pages.push({type:'text'});
  const [c,r] = grid(st.layout,W,H), per = c*r;
  for (let i=0;i<pool.length;i+=per) pages.push({type:'content', imgs:pool.slice(i,i+per)});
  const tail = [];
  if (st.cover){ if (st.endpapers) tail.push({type:'blank'}); tail.push({type:'back'}); }
  if (isTwoUpState(st) || st.pad4){
    while ((pages.length + tail.length) % 4) pages.push({type:'blank'});
  }
  return pages.concat(tail);
}

/* ---------- print-layout ---------- */
/* geometry of the printed output: paper size for home, imposed/content size for press */
function layoutInfo(pages, st){
  const {W,H} = pageDims(st);
  const two = isTwoUpState(st), home = st.target === 'home';
  const b = two ? 0 : (home ? (st.marks ? st.bleed : 0) : st.bleed);
  const contentW = two ? 2*W : W + 2*b, contentH = two ? H : H + 2*b;
  let L = null;
  if (home){
    if (two){
      const info = twoUpInfo(st);
      if (!info.fits) return {invalid:true, W, H, two, home, b, contentW, contentH};
      L = {w:info.pw, h:info.ph, k:1, x:(info.pw-contentW)/2, y:(info.ph-contentH)/2};
    } else {
      L = paperLayout(contentW, contentH, b, st);
    }
  }
  const outW = home ? L.w : contentW, outH = home ? L.h : contentH;
  const sheets = imposePages(pages.length, st.imposition);
  return {invalid:false, W, H, two, home, b, contentW, contentH, L, outW, outH, sheets};
}
/* how one printed face sits on its paper/PDF page, shared by preview and wizard */
function faceInfo(model){
  if (model.two){
    return {fw:model.outW, fh:model.outH, x:model.L?model.L.x:0, y:model.L?model.L.y:0, k:1, w:2*model.W, h:model.H};
  }
  if (model.home){
    return {fw:model.L.w, fh:model.L.h, x:model.L.x, y:model.L.y, k:model.L.k, w:model.contentW, h:model.contentH};
  }
  return {fw:model.contentW, fh:model.contentH, x:0, y:0, k:1, w:model.contentW, h:model.contentH};
}

/* ---------- helpers: reorder, preview-fit ---------- */
function moveBy(list, i, delta){
  const j = i + delta;
  if (delta === 0 || i < 0 || i >= list.length || j < 0 || j >= list.length) return false;
  const [it] = list.splice(i, 1);
  list.splice(j, 0, it);
  return true;
}
function fitZoom(z, unzoomedWidth, avail){
  if (!(unzoomedWidth > 0) || !(avail > 0)) return z;
  return unzoomedWidth * z > avail ? avail / unzoomedWidth : z;
}
/* single source of the mobile/desktop switch: the drawer media query in index.html must match this value
   (tests/vista-previa-movil.test.mjs guards the pairing) */
const MOBILE_BREAKPOINT = 900;
/* focus-trap decision for an open modal panel: index of the item to focus, or null to let the native Tab run.
   any index outside [0,count) — negative OR >= count — means focus is outside the panel and is captured,
   so it never escapes the drawer */
function focusTrapTarget(activeIndex, count, shiftKey){
  if (count <= 0) return null;
  const inside = activeIndex >= 0 && activeIndex < count;
  if (shiftKey) return (!inside || activeIndex === 0) ? count - 1 : null;
  return (!inside || activeIndex === count - 1) ? 0 : null;
}
/* glue for the panel keydown handler: maps the focused element to the element to focus, or null to let
   the native Tab run */
function focusTrapElement(items, activeElement, shiftKey){
  const list = items || [];
  const target = focusTrapTarget(list.indexOf(activeElement), list.length, shiftKey);
  return target == null ? null : (list[target] || null);
}
/* width available to a preview spread/sheet: desktop reserves the 360px sidebar + 56px gutters; mobile
   measures the off-canvas panel and falls back to its CSS min(92vw,420px), minus the two 8px side
   paddings (16px total) */
function previewWidthFor(cw, panelWidth, extra){
  const ex = extra || 0;
  if (cw <= MOBILE_BREAKPOINT){
    const pw = panelWidth || Math.min(cw * 0.92, 420);
    return Math.max(0, pw - 16 - ex);
  }
  return cw - (360 + 56) - ex;
}
/* glue for previewWidth(): reads the panel element width and hands it to previewWidthFor */
function previewWidthFromElement(cw, panel, extra){
  return previewWidthFor(cw, panel && panel.clientWidth, extra);
}
/* role/aria-modal mapping for the preview panel: only the open mobile drawer is a modal dialog */
function panelAria(open){
  return open ? {role:'dialog', modal:'true'} : {role:'region', modal:null};
}

/* ---------- pdf-writer ---------- */
/* minimal PDF writer: one full-page JPEG per page */
function pdfText(s){
  let hex = 'FEFF';
  for (const ch of String(s)){
    let cp = ch.codePointAt(0);
    if (cp > 0xFFFF){
      cp -= 0x10000;
      hex += (0xD800 + (cp >> 10)).toString(16).toUpperCase().padStart(4,'0');
      hex += (0xDC00 + (cp & 0x3FF)).toString(16).toUpperCase().padStart(4,'0');
    } else hex += cp.toString(16).toUpperCase().padStart(4,'0');
  }
  return `<${hex}>`;
}
/*
 * Contrato del escritor de PDF:
 * - Los strings del cuerpo (objetos, stream de contenido y tabla xref) son latin1/ASCII de 1 byte por
 *   char: `.length` es la cantidad de bytes emitidos, y con eso se calculan /Length y los offsets xref.
 * - `Title` y `Author` van siempre por `pdfText()` (UTF-16BE en hex con BOM FEFF), nunca crudos.
 * - Los payloads JPEG se emiten como Uint8Array con `/Length` en bytes (`jpeg.length`) y /Filter /DCTDecode.
 * - Los offsets de la xref se acumulan por bytes (`len`), no por caracteres.
 */
function buildPDF(pgs, meta = {}){
  const parts = [], offs = []; let len = 0;
  const push = x => { parts.push(x); len += x.length; };
  const obj = (n, body) => { offs[n] = len; push(`${n} 0 obj\n`); body(); push('\nendobj\n'); };
  const pt = mm => +(mm*72/25.4).toFixed(3);
  push('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n');
  const n = pgs.length, kids = pgs.map((_,i)=>`${3+i*3} 0 R`).join(' ');
  obj(1, ()=>push('<< /Type /Catalog /Pages 2 0 R >>'));
  obj(2, ()=>push(`<< /Type /Pages /Kids [${kids}] /Count ${n} >>`));
  pgs.forEach((p,i)=>{
    const po = 3+i*3, co = po+1, io = po+2, w = pt(p.wmm), h = pt(p.hmm), t = pt(p.trim);
    obj(po, ()=>push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${w} ${h}] /BleedBox [0 0 ${w} ${h}] `+
      `/TrimBox [${t} ${t} ${+(w-t).toFixed(3)} ${+(h-t).toFixed(3)}] /Resources << /XObject << /Im0 ${io} 0 R >> >> /Contents ${co} 0 R >>`));
    const cs = `q ${w} 0 0 ${h} 0 0 cm /Im0 Do Q`;
    obj(co, ()=>push(`<< /Length ${cs.length} >>\nstream\n${cs}\nendstream`));
    obj(io, ()=>{ push(`<< /Type /XObject /Subtype /Image /Width ${p.px} /Height ${p.py} /ColorSpace /DeviceRGB `+
      `/BitsPerComponent 8 /Filter /DCTDecode /Length ${p.jpeg.length} >>\nstream\n`); push(p.jpeg); push('\nendstream'); });
  });
  const infoObj = 3+n*3, title = String(meta.title||'').trim(), author = String(meta.author||'').trim();
  const info = [];
  if (title) info.push(`/Title ${pdfText(title)}`);
  if (author) info.push(`/Author ${pdfText(author)}`);
  info.push('/Creator (Taller de Libros)', '/Producer (Taller de Libros)');
  obj(infoObj, ()=>push(`<< ${info.join(' ')} >>`));
  const xref = len, total = infoObj+1;
  let x = `xref\n0 ${total}\n0000000000 65535 f \n`;
  for (let i=1;i<total;i++) x += String(offs[i]).padStart(10,'0')+' 00000 n \n';
  push(x + `trailer\n<< /Size ${total} /Root 1 0 R /Info ${infoObj} 0 R >>\nstartxref\n${xref}\n%%EOF`);
  // header bytes are latin1; encode strings byte-for-byte
  return new Blob(parts.map(p => typeof p === 'string' ? Uint8Array.from(p, c=>c.charCodeAt(0)) : p), {type:'application/pdf'});
}

/* ---------- text-wrap ---------- */
function wrapParagraph(ctx, text, maxW){
  const words = String(text).split(/\s+/).filter(Boolean), lines = [];
  let cur = '';
  words.forEach(w=>{ const t = cur ? cur+' '+w : w;
    if (ctx.measureText(t).width > maxW && cur){ lines.push(cur); cur = w; } else cur = t; });
  if (cur) lines.push(cur);
  return lines;
}
/* wrap by words, honoring explicit \n paragraphs (empty paragraphs keep an empty line) */
function wrapLines(ctx, text, maxW){
  const src = String(text);
  if (!src) return [];
  return src.split('\n').flatMap(para => para === '' ? [''] : wrapParagraph(ctx, para, maxW));
}

export {
  SIZES, FONTS, PAGE_INK, PAGE_RED, LOWRES_DPI, isLight, pageDims, grid, pageSpec,
  DEF,
  MAX_CANVAS_PX, clampNum, canvasPlan,
  SETTINGS_VER, safeStoredRaw, settingsPayload, bootSettings,
  PROJ_DB, PROJ_VER, PROJ_META_KEY, normalizeProjectMeta, orderRecords, projectMetaOf,
  defaultCaption, projectPersistOps, projectRestorePlan, storeWarningText,
  imposePages, twoUpFrame,
  PAPERS, MARK_GAP, MARK_LEN, paperLayout, isTwoUpState, twoUpInfo, buildPages, layoutInfo, faceInfo,
  pdfText, buildPDF,
  moveBy, fitZoom, MOBILE_BREAKPOINT, focusTrapTarget, focusTrapElement, previewWidthFor,
  previewWidthFromElement, panelAria, esc, debounce, wrapParagraph, wrapLines,
  TEMPLATE_KEYS, TEMPLATE_MAX, TEMPLATE_NAME_MAX, TEMPLATE_ENUMS, TEMPLATE_RANGES,
  TEMPLATE_COLOR_RE, isPlainObject, templateConfig, normalizeTemplates, applyTemplateConfig
};
