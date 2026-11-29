// 扩展「Mermaid 可读性守卫」：classDef / style 配色不达标时渲染期修正
const { test } = require('node:test');
const assert = require('node:assert/strict');
const T = require('../src/modules/mermaid-themes.js');
const { transform } = require('../src/modules/ext-mermaid-guard.js');

const ctx = (isDark, themeId) => ({ isDark: !!isDark, themeId: themeId || 'classic', forExport: false });
const prop = (line, k) => { const m = new RegExp('(?:^|[\\s,])' + k + ':(#[0-9a-fA-F]{3,6})').exec(line); return m ? m[1] : null; };

const OWNER = `graph TD
  A[a] --> B[b] --> C[c]
  classDef task fill:#edf2f4,stroke:#2b2d42
  classDef gate fill:#fff3b0,stroke:#e09f3e
  classDef data fill:#e0e1dd,stroke:#778da9
  class A task
  class B gate
  class C data
`;

test("owner's example in dark mode: every text/fill >= 4.5, every stroke >= 3 vs dark background", () => {
  for (const id of T.list()) {
    const v = T.resolve(id, true).themeVariables;
    const out = transform(OWNER, ctx(true, id));
    const defs = out.split('\n').filter((l) => /classDef/.test(l));
    assert.equal(defs.length, 3);
    for (const l of defs) {
      const fill = prop(l, 'fill');
      const text = prop(l, 'color') || v.primaryTextColor;
      assert.ok(T.contrastRatio(text, fill) >= 4.5, `${id} ${l} text ${T.contrastRatio(text, fill).toFixed(2)}`);
      assert.ok(T.contrastRatio(prop(l, 'stroke'), v.background) >= 3.0, `${id} ${l} stroke`);
    }
  }
});

test('explicit bad text color is replaced by #111827 / #ffffff', () => {
  const out = transform('graph TD\n  classDef bad fill:#ffff00,color:#ffffff\n', ctx(false));
  assert.match(out, /classDef bad fill:#ffff00,color:#111827/);
  const dark = transform('graph TD\n  classDef bad fill:#001133,color:#112233\n', ctx(false));
  assert.match(dark, /color:#ffffff/);
});

test('already-good classDef / style lines stay byte-for-byte identical', () => {
  const good = 'graph TD\n  A --> B\n  classDef ok fill:#ffffff,stroke:#111111,color:#000000,stroke-width:2px\n  style A fill:#003366,stroke:#000000,color:#fff\n';
  assert.equal(transform(good, ctx(false)), good);
  const crlf = good.replace(/\n/g, '\r\n');
  assert.equal(transform(crlf, ctx(false)), crlf);
});

test('style n1 fill:#000,color:#333 is handled (short hex)', () => {
  const out = transform('graph TD\n  n1 --> n2\n  style n1 fill:#000,color:#333\n', ctx(false));
  assert.match(out, /style n1 fill:#000,color:#ffffff/);
});

test('missing color: falls back to the theme text color; dark theme text on light fill gets color appended', () => {
  const out = transform('graph TD\n  classDef x fill:#fff3b0\n', ctx(true));
  assert.match(out, /classDef x fill:#fff3b0,color:#111827/);
  // light theme text is dark: a light fill needs no change
  const same = 'graph TD\n  classDef x fill:#fff3b0\n';
  assert.equal(transform(same, ctx(false)), same);
});

test('stroke is shifted in lightness (hue kept) until >= 3:1', () => {
  const bg = T.resolve('classic', true).themeVariables.background;
  const out = transform('graph TD\n  classDef x fill:#222222,color:#ffffff,stroke:#2b2d42\n', ctx(true));
  const s = prop(out.split('\n').find((l) => /classDef x/.test(l)), 'stroke');
  assert.ok(T.contrastRatio(s, bg) >= 3.0);
  assert.notEqual(s, '#2b2d42');
  const hueOf = (hex) => { const r = parseInt(hex.slice(1, 3), 16), g = parseInt(hex.slice(3, 5), 16), b = parseInt(hex.slice(5, 7), 16); return b >= r && b >= g ? 'b' : (g >= r ? 'g' : 'r'); };
  assert.equal(hueOf(s), hueOf('#2b2d42'));
});

test('other lines are untouched, only offending lines change', () => {
  const src = 'graph TD\n  A[Hello] --> B\n  classDef bad fill:#ffff00,color:#ffffff\n  linkStyle 0 stroke:#fff\n  class A bad\n';
  const out = transform(src, ctx(false));
  const a = src.split('\n'), b = out.split('\n');
  assert.equal(a.length, b.length);
  a.forEach((l, i) => { if (i !== 2) assert.equal(b[i], l); });
  assert.notEqual(b[2], a[2]);
});

test('extension off: output identical; on: changed (via the real registry)', async () => {
  const { buildEnv, cleanup, waitForEditor } = require('./helpers/app-env.cjs');
  const { w } = await buildEnv();
  try {
    await waitForEditor(w);
    const ed = w.editor;
    const c = { isDark: true, themeId: 'classic', forExport: false };
    assert.equal(w.TMExtensions.isActive('mermaid-readability-guard'), true, 'on by default');
    const on = w.PreviewPost.transformMermaidSource(OWNER, c);
    assert.notEqual(on, OWNER);
    ed.settings.extensions = { 'mermaid-readability-guard': false };
    w.TMExtensions.apply();
    assert.equal(w.PreviewPost.transformMermaidSource(OWNER, c), OWNER);
    assert.ok(!/mermaid-readability-guard/.test(w.TMExtensions.signature()));
  } finally { cleanup(w); }
});

test('export path passes the guarded source (light, paper) to mermaid.render', async () => {
  const { buildEnv, cleanup, waitForEditor } = require('./helpers/app-env.cjs');
  const { w } = await buildEnv();
  try {
    await waitForEditor(w);
    const ed = w.editor;
    const rendered = [];
    w.mermaid = {
      initialize() {},
      async render(id, src) { rendered.push(src); return { svg: '<svg viewBox="0 0 1 1"></svg>' }; },
    };
    const bad = 'graph TD\n  A --> B\n  classDef bad fill:#ffff00,color:#ffffff\n  class A bad\n';
    const clone = w.document.createElement('div');
    clone.innerHTML = '<div class="mermaid-container" data-code="' + bad.replace(/\n/g, '&#10;') + '"></div>';
    await ed._rerenderMermaidLightInClone(clone, 'x-', 'sans-serif');
    assert.equal(rendered.length, 1);
    assert.match(rendered[0], /classDef bad fill:#ffff00,color:#111827/);
  } finally { cleanup(w); }
});
