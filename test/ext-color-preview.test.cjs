// 内置扩展「颜色预览」：CM5 书签色块、预览 code 块 DOM 色块、关闭清理、导出剥离。
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { buildEnv, cleanup, waitForEditor, delay } = require('./helpers/app-env.cjs');
const { loadUnifiedRenderer } = require('./helpers/load-bundle.cjs');
const { findHex } = require('../src/modules/ext-color-preview.js');

async function setup() {
  const { w } = await buildEnv();
  const ed0 = await waitForEditor(w);
  loadUnifiedRenderer(w);
  return { w, ed: w.editor, cm: ed0.cm };
}
async function until(fn, ms = 3000) {
  const t0 = Date.now();
  while (!fn() && Date.now() - t0 < ms) await delay(20);
}
// 书签色块：{ ch, line, bg }
const swatches = (cm) => cm.getAllMarks().filter((m) => m.type === 'bookmark' && m.replacedWith
  && m.replacedWith.classList.contains('tm-color-swatch'))
  .map((m) => { const p = m.find(); return { line: p.line, ch: p.ch, bg: m.replacedWith.style.background }; });

test('findHex: 3/4/6/8 digit forms, word bounded, not inside URL anchors', () => {
  const h = (s) => findHex(s).map((x) => x.hex);
  assert.deepEqual(h('a #fff #ffff #ffffff #ffffffff'), ['#fff', '#ffff', '#ffffff', '#ffffffff']);
  assert.deepEqual(h('classDef gate fill:#fff3b0,stroke:#e09f3e'), ['#fff3b0', '#e09f3e']);
  assert.deepEqual(h('see page#abc'), []);
  assert.deepEqual(h('[x](http://a.b/p#abc123)'), []);
  assert.deepEqual(h('#fffff #ggg #12345'), []);
  assert.deepEqual(h('color: "#abc";'), ['#abc']);
});

test('source editor: swatch bookmarks before each hex; no swatch for page#abc; editing adds; off clears', async () => {
  const { w, ed, cm } = await setup();
  try {
    assert.equal(w.TMExtensions.isActive('color-preview'), true, 'active by default');
    cm.setValue('classDef gate fill:#fff3b0,stroke:#e09f3e\nsee page#abc\n');
    await until(() => swatches(cm).length === 2);
    let s = swatches(cm);
    assert.equal(s.length, 2);
    assert.equal(s[0].line, 0); assert.equal(s[0].ch, 'classDef gate fill:'.length);
    assert.equal(cm.getLine(0).slice(s[0].ch, s[0].ch + 7), '#fff3b0');
    assert.equal(s[1].ch, cm.getLine(0).indexOf('#e09f3e'));
    assert.match(s[0].bg, /#fff3b0|rgb\(255, 243, 176\)/);
    assert.match(s[1].bg, /#e09f3e|rgb\(224, 159, 62\)/);
    // 编辑：追加 #123 -> 防抖后多一个
    cm.replaceRange('\nx #123', { line: 1, ch: cm.getLine(1).length });
    await until(() => swatches(cm).length === 3);
    assert.equal(swatches(cm).length, 3);
    // 关闭 -> 清空，且不再响应编辑
    w.TMExtensions.setOn('color-preview', false);
    assert.equal(swatches(cm).length, 0);
    cm.replaceRange(' #abcdef', { line: 0, ch: 0 });
    await delay(300);
    assert.equal(swatches(cm).length, 0);
    // 再开启 -> 重新出现
    w.TMExtensions.setOn('color-preview', true);
    assert.ok(swatches(cm).length >= 3);
  } finally { cleanup(w); }
});

test('preview: code block with #778da9 gets one swatch; off -> none', async () => {
  const { w, ed, cm } = await setup();
  try {
    const doc = '# t\n\n```css\ncolor: #778da9;\n```\n\nplain #112233 text\n';
    cm.setValue(doc);
    await ed.updatePreview();
    await delay(30);
    const sw = w.document.querySelectorAll('#preview .tm-color-swatch');
    assert.equal(sw.length, 1, 'code block only; plain paragraph text untouched');
    assert.equal(sw[0].getAttribute('aria-hidden'), 'true');
    assert.match(sw[0].style.background, /#778da9|rgb\(119, 141, 169\)/);
    assert.equal(sw[0].nextSibling && sw[0].nextSibling.nodeValue.startsWith('#778da9') ||
      (sw[0].nextSibling && sw[0].nextSibling.textContent.startsWith('#778da9')), true, 'swatch sits before the hash');
    // 再渲染一次仍然只有一个（幂等）
    await ed.updatePreview(); await delay(30);
    assert.equal(w.document.querySelectorAll('#preview .tm-color-swatch').length, 1);
    // 关闭：立即移除，并且重渲染不再生成
    w.TMExtensions.setOn('color-preview', false);
    assert.equal(w.document.querySelectorAll('#preview .tm-color-swatch').length, 0);
    await ed.updatePreview(); await delay(30);
    assert.equal(w.document.querySelectorAll('#preview .tm-color-swatch').length, 0);
  } finally { cleanup(w); }
});

test('inline code gets a swatch too, and copy text is unchanged', async () => {
  const { w, ed, cm } = await setup();
  try {
    cm.setValue('use `#e09f3e` here\n');
    await ed.updatePreview(); await delay(30);
    const code = w.document.querySelector('#preview code');
    assert.equal(code.querySelectorAll('.tm-color-swatch').length, 1);
    assert.equal(code.textContent, '#e09f3e');
  } finally { cleanup(w); }
});

test('export clone cleanups strip .tm-color-swatch wherever they strip .mermaid-theme-btn', () => {
  const src = fs.readFileSync(path.join(__dirname, '..', 'src', 'modules', 'export.js'), 'utf8');
  const all = src.match(/\.mermaid-theme-btn/g) || [];
  const withSwatch = src.match(/\.mermaid-theme-btn, \.tm-color-swatch/g) || [];
  assert.ok(all.length >= 7);
  assert.equal(withSwatch.length, all.length);
});
