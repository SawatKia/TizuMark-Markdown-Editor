// Mermaid color theme: setting, preview/export wiring, palette button + menu.
const test = require('node:test');
const assert = require('node:assert/strict');
const { buildEnv, cleanup, waitForEditor, delay } = require('./helpers/app-env.cjs');
const { loadUnifiedRenderer } = require('./helpers/load-bundle.cjs');

const DOC = '# t\n\n```mermaid\ngraph TD; A-->B\n```\n';

async function setup() {
  const { w } = await buildEnv();
  const ed0 = await waitForEditor(w);
  loadUnifiedRenderer(w);
  const m = { inits: [], runs: 0, lightbox: 0 };
  w.mermaid = {
    initialize(o) { m.inits.push(o); },
    async run({ nodes }) { m.runs++; nodes.forEach((n) => { n.innerHTML = '<svg></svg>'; }); },
    async render() { return { svg: '<svg viewBox="0 0 10 10"></svg>' }; },
  };
  const ed = w.editor;
  ed.showLightbox = () => { m.lightbox++; };
  return { w, ed, cm: ed0.cm, m };
}

async function renderDoc(ed, cm, doc) {
  cm.setValue(doc || DOC);
  await ed.updatePreview();
  await delay(30);
}
// Poll instead of fixed sleeps: the suite also runs under heavy parallel load
async function until(fn, ms = 3000) {
  const t0 = Date.now();
  while (!fn() && Date.now() - t0 < ms) await delay(20);
}
const lastInit = (m) => m.inits[m.inits.length - 1];
const primary = (w, id, dark) => w.TMMermaidThemes.resolve(id, dark).themeVariables.primaryColor;
const click = (w, el) => el.dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));

test('default setting is classic', async () => {
  const { w, ed } = await setup();
  try { assert.equal(ed.settings.mermaidTheme, 'classic'); } finally { cleanup(w); }
});

test('preview init uses base theme + classic variables; dark app uses the dark variant', async () => {
  const { w, ed, cm, m } = await setup();
  try {
    await renderDoc(ed, cm);
    const o = lastInit(m);
    assert.ok(o, 'initialize should be called');
    assert.equal(o.theme, 'base');
    assert.equal(o.securityLevel, 'strict');
    assert.equal(o.themeVariables.primaryColor, primary(w, 'classic', false));
    ed.isDark = true;
    await ed.rerenderMermaid();
    assert.equal(lastInit(m).themeVariables.primaryColor, primary(w, 'classic', true));
  } finally { cleanup(w); }
});

test('changing the setting via the dropdown + Apply re-renders with the new theme (no stale cache)', async () => {
  const { w, ed, cm, m } = await setup();
  try {
    await renderDoc(ed, cm);
    const runs0 = m.runs;
    assert.ok(ed._selects && ed._selects.mermaidTheme, 'settings dropdown should exist');
    ed._selects.mermaidTheme.setValue('ocean'); // fires onChange like a user pick
    assert.equal(ed.settings.mermaidTheme, 'ocean');
    await ed.applyPendingSettings();
    await until(() => m.runs > runs0);
    assert.ok(m.runs > runs0, 'diagram should be re-rendered');
    assert.equal(lastInit(m).themeVariables.primaryColor, primary(w, 'ocean', false));
    // a fresh render of the same code must miss the old classic cache entry
    const runs1 = m.runs;
    await renderDoc(ed, cm, DOC + '\nmore\n');
    assert.ok(m.runs > runs1, 'cache key includes the theme id');
  } finally { cleanup(w); }
});

test('palette button: single, not disabled, opens menu without lightbox; pick applies; Esc closes', async () => {
  const { w, ed, cm, m } = await setup();
  try {
    await renderDoc(ed, cm);
    const container = ed.preview.querySelector('.mermaid-container');
    assert.ok(container, 'container rendered');
    const btns = container.querySelectorAll('.mermaid-theme-btn');
    assert.equal(btns.length, 1);
    const btn = btns[0];
    assert.equal(btn.hasAttribute('disabled'), false);
    assert.ok(btn.getAttribute('aria-label'));

    click(w, btn);
    const menu = w.document.querySelector('.mermaid-theme-menu');
    assert.ok(menu, 'menu should open');
    assert.equal(menu.getAttribute('role'), 'menu');
    assert.equal(menu.querySelectorAll('[role="menuitemradio"]').length, 13);
    assert.equal(menu.querySelector('[aria-checked="true"]').getAttribute('data-theme-id'), 'classic');
    assert.equal(m.lightbox, 0, 'lightbox must not open');

    w.document.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
    assert.equal(w.document.querySelector('.mermaid-theme-menu'), null, 'Esc closes the menu');

    click(w, btn);
    const runs0 = m.runs;
    click(w, w.document.querySelector('.mermaid-theme-item[data-theme-id="forest"]'));
    assert.equal(ed.settings.mermaidTheme, 'forest');
    assert.equal(w.document.querySelector('.mermaid-theme-menu'), null, 'menu closes after pick');
    await until(() => m.runs > runs0 && ed.preview.querySelector('.mermaid-theme-btn'));
    assert.ok(m.runs > runs0, 're-render triggered');
    assert.equal(m.lightbox, 0, 'lightbox still closed');
    assert.equal(ed.preview.querySelectorAll('.mermaid-theme-btn').length, 1, 'button re-added exactly once');
    assert.equal(lastInit(m).themeVariables.primaryColor, primary(w, 'forest', false));
  } finally { cleanup(w); }
});

test('cache never stores the palette button; a cache hit still gets a button', async () => {
  const { w, ed, cm } = await setup();
  try {
    await renderDoc(ed, cm);
    assert.ok(ed._mermaidCache.size > 0, 'cache should have an entry');
    for (const v of ed._mermaidCache.values()) assert.ok(!String(v).includes('mermaid-theme-btn'));
    await renderDoc(ed, cm, DOC + '\n');
    assert.equal(ed.preview.querySelectorAll('.mermaid-theme-btn').length, 1);
    for (const v of ed._mermaidCache.values()) assert.ok(!String(v).includes('mermaid-theme-btn'));
  } finally { cleanup(w); }
});

test('export helper uses the LIGHT variant of the chosen theme in a dark app and strips the button', async () => {
  const { w, ed, m } = await setup();
  try {
    ed.isDark = true;
    ed.settings.mermaidTheme = 'forest';
    const clone = w.document.createElement('div');
    clone.innerHTML = '<div class="mermaid-container" data-code="graph TD; A-->B"><svg></svg><button class="mermaid-theme-btn"></button></div>';
    await ed._rerenderMermaidLightInClone(clone, 'x-', 'serif');
    const o = lastInit(m);
    assert.equal(o.theme, 'base');
    assert.equal(o.securityLevel, 'loose');
    assert.equal(o.themeVariables.fontSize, '14px');
    assert.equal(o.themeVariables.primaryColor, primary(w, 'forest', false));
    assert.equal(clone.querySelectorAll('.mermaid-theme-btn').length, 0);
    assert.equal(clone.querySelectorAll('.mermaid-container').length, 1);
  } finally { cleanup(w); }
});

const HEX = /^#[0-9a-f]{6}$/i;
function toHex(c) { // jsdom normalizes inline colors to rgb(); compare in hex
  const m = /rgb\((\d+),\s*(\d+),\s*(\d+)\)/.exec(c);
  return m ? '#' + [m[1], m[2], m[3]].map((n) => Number(n).toString(16).padStart(2, '0')).join('') : String(c).toLowerCase();
}
function chipColors(el) { return Array.from(el.querySelectorAll('i')).map((i) => toHex(i.style.background)); }
const ALL13 = ['classic', 'neutral', 'forest', 'ocean', 'high-contrast', 'redux', 'vampire', 'solar', 'arctic', 'sunset', 'sakura', 'terminal', 'lavender'];

test('settings dropdown: 13 options, each with 3-4 swatch chips matching the current mode; selected value shows chips', async () => {
  for (const dark of [false, true]) {
    const { w, ed } = await setup();
    try {
      ed.isDark = dark;
      const sel = ed._selects.mermaidTheme;
      sel.applyI18n(); // what opening the panel does
      sel.open();
      const items = Array.from(sel.dropdown.querySelectorAll('.select-component-item'));
      assert.equal(items.length, 13);
      assert.equal(items.map((i) => i.getAttribute('data-value')).join(), ALL13.join());
      items.forEach((item) => {
        const id = item.getAttribute('data-value');
        const box = item.querySelector('.select-component-swatches');
        assert.ok(box, id + ' has swatch container');
        assert.equal(box.getAttribute('aria-hidden'), 'true');
        const got = chipColors(box);
        assert.ok(got.length >= 3 && got.length <= 4, id + ' chips ' + got.length);
        got.forEach((c) => assert.ok(HEX.test(c), c));
        assert.equal(JSON.stringify(got), JSON.stringify(w.TMMermaidThemes.swatches(id, dark).map((c) => c.toLowerCase()).slice()));
        assert.equal(item.hasAttribute('disabled'), false);
      });
      sel.setValue('sakura', true);
      const val = sel.root.querySelector('.select-component-value-swatches');
      assert.ok(val, 'selected value shows swatches');
      assert.equal(val.getAttribute('aria-hidden'), 'true');
      assert.equal(JSON.stringify(chipColors(val)), JSON.stringify(w.TMMermaidThemes.swatches('sakura', dark).map((c) => c.toLowerCase()).slice()));
      assert.equal(sel.root.querySelectorAll('.select-component-value-swatches').length, 1);
      assert.equal(sel.root.querySelectorAll('[disabled]').length, 0);
    } finally { cleanup(w); }
  }
});

test('other selects are unaffected: no swatches, plain text items', async () => {
  const { w, ed } = await setup();
  try {
    const sel = ed._selects.themeMode;
    sel.open();
    assert.equal(sel.dropdown.querySelectorAll('.select-component-swatches').length, 0);
    assert.equal(sel.root.querySelectorAll('.select-component-value-swatches').length, 0);
    const first = sel.dropdown.querySelector('.select-component-item');
    assert.equal(first.children.length, 0, 'plain text node only');
  } finally { cleanup(w); }
});

test('palette menu: 13 items with chips, keyboard reaches item 13, pick sakura re-renders', async () => {
  const { w, ed, cm, m } = await setup();
  try {
    await renderDoc(ed, cm);
    click(w, ed.preview.querySelector('.mermaid-theme-btn'));
    const menu = w.document.querySelector('.mermaid-theme-menu');
    const items = Array.from(menu.querySelectorAll('.mermaid-theme-item'));
    assert.equal(items.length, 13);
    items.forEach((it) => {
      const id = it.getAttribute('data-theme-id');
      const box = it.querySelector('.mermaid-theme-swatches');
      assert.equal(box.getAttribute('aria-hidden'), 'true');
      const got = chipColors(box);
      assert.ok(got.length >= 3 && got.length <= 4);
      assert.equal(JSON.stringify(got), JSON.stringify(w.TMMermaidThemes.swatches(id, false).map((c) => c.toLowerCase()).slice()));
      assert.equal(it.hasAttribute('disabled'), false);
    });
    assert.equal(menu.querySelectorAll('[disabled]').length, 0);
    // focus starts on the checked item (classic); ArrowDown x12 reaches item 13, one more wraps to the first
    const key = (k) => w.document.dispatchEvent(new w.KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true }));
    for (let i = 0; i < 12; i++) key('ArrowDown');
    assert.equal(w.document.activeElement.getAttribute('data-theme-id'), 'lavender', 'item 13 reachable by ArrowDown');
    key('ArrowDown');
    assert.equal(w.document.activeElement.getAttribute('data-theme-id'), 'classic', 'wraps to first');
    key('End');
    assert.equal(w.document.activeElement.getAttribute('data-theme-id'), 'lavender');
    const runs0 = m.runs;
    click(w, menu.querySelector('.mermaid-theme-item[data-theme-id="sakura"]'));
    assert.equal(ed.settings.mermaidTheme, 'sakura');
    await until(() => m.runs > runs0 && ed.preview.querySelector('.mermaid-theme-btn'));
    assert.equal(lastInit(m).themeVariables.primaryColor, primary(w, 'sakura', false));
  } finally { cleanup(w); }
});

test('styles: palette menu scrolls within the viewport and chips have a visible border', () => {
  const css = require('node:fs').readFileSync(require('node:path').join(__dirname, '..', 'src', 'styles.css'), 'utf8');
  const menu = /\.mermaid-theme-menu \{[^}]*\}/.exec(css)[0];
  assert.ok(/max-height:\s*60vh/.test(menu) && /overflow-y:\s*auto/.test(menu));
  assert.ok(/\.mermaid-theme-swatches i \{[^}]*border:\s*1px solid var\(--text-secondary\)/.test(css));
  assert.ok(/\.select-component-swatches i \{[^}]*border:\s*1px solid var\(--text-secondary\)/.test(css));
});
