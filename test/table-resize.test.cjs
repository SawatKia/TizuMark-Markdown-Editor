// 表格列宽/行高拖拽 + 「适应宽度 / 适应内容」按钮（fork 功能，2026-12-22，src/modules/table-resize.js）。
//
// jsdom 无布局引擎：几何用 getBoundingClientRect / clientWidth 桩出来，只断言模块的
// 行为契约（命中、状态、写回的 inline 尺寸、按标签页隔离、重新渲染后恢复）。
// 接线（阅读模式 preview-controller、实时预览 wysiwyg、导出剔除、i18n、CSS）用静态断言锁住，
// 另有一条 buildEnv 端到端：阅读模式渲染出的表格确实被包进 .tm-table-wrap 并带两个按钮。
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const { JSDOM } = require('jsdom');

const ROOT = path.join(__dirname, '..');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');

// ---------- 独立 jsdom 环境（模块在调用时读全局 document / window） ----------
function setupDom() {
  const dom = new JSDOM('<!DOCTYPE html><html><body><div id="c" class="preview-content"></div></body></html>');
  global.window = dom.window;
  global.document = dom.window.document;
  delete global.ResizeObserver;
  return dom.window;
}
function loadModule() {
  const p = require.resolve('../src/modules/table-resize.js');
  delete require.cache[p];
  return require(p);
}

const TABLE_HTML = '<table><thead><tr><th>Name</th><th>Note</th><th>N</th></tr></thead>'
  + '<tbody><tr><td>a</td><td>long long text</td><td>1</td></tr>'
  + '<tr><td>b</td><td>x</td><td>2</td></tr></tbody></table>';

// 几何桩：列宽 [100,150,50]，从 x=10 起；每行 30 高，从 y=100 起。
// 已写入 inline width 的首行单元格按 inline 值计宽（模拟浏览器按固定列宽排版）。
function stubGeometry(table, opts = {}) {
  const natural = opts.natural || [100, 150, 50];
  const x0 = 10, y0 = 100, rowH = 30;
  const colWidths = () => Array.from(table.rows[0].cells).map((c, i) => {
    const v = parseFloat(c.style.width);
    return isFinite(v) ? v : natural[i];
  });
  const rowHeights = () => Array.from(table.rows).map((tr) => {
    const v = parseFloat(tr.style.height);
    return isFinite(v) && v > rowH ? v : rowH;
  });
  const rect = (l, t, w, h) => ({ left: l, top: t, right: l + w, bottom: t + h, width: w, height: h, x: l, y: t });
  Array.from(table.rows).forEach((tr, j) => {
    tr.getBoundingClientRect = () => {
      const hs = rowHeights();
      const top = y0 + hs.slice(0, j).reduce((a, b) => a + b, 0);
      const w = colWidths().reduce((a, b) => a + b, 0);
      return rect(x0, top, w, hs[j]);
    };
    Array.from(tr.cells).forEach((cell, i) => {
      cell.getBoundingClientRect = () => {
        const ws = colWidths();
        const r = tr.getBoundingClientRect();
        const left = x0 + ws.slice(0, i).reduce((a, b) => a + b, 0);
        return rect(left, r.top, ws[i], r.height);
      };
    });
  });
  table.getBoundingClientRect = () => {
    const w = colWidths().reduce((a, b) => a + b, 0);
    const h = rowHeights().reduce((a, b) => a + b, 0);
    return rect(x0, y0, w, h);
  };
}

function pointer(w, target, type, x, y) {
  const ev = new w.MouseEvent(type, { bubbles: true, cancelable: true, clientX: x, clientY: y, button: 0 });
  target.dispatchEvent(ev);
  return ev;
}

function mountTable(w, TR, doc, opts = {}) {
  const c = w.document.getElementById('c');
  c.innerHTML = TABLE_HTML;
  const table = c.querySelector('table');
  stubGeometry(table, opts);
  Object.defineProperty(c, 'clientWidth', { configurable: true, get: () => opts.parentWidth || 800 });
  TR.attachAll(c, { doc, t: (k) => 'T:' + k });
  return { c, table, wrap: table.parentElement };
}

// ---------- 纯函数 ----------
test('fitColumns：按比例铺满目标宽，总和恰好等于目标', () => {
  setupDom();
  const TR = loadModule();
  const out = TR.fitColumns([100, 300], 800, 40);
  assert.strictEqual(out.reduce((a, b) => a + b, 0), 800);
  assert.strictEqual(out[0], 200);
  assert.strictEqual(out[1], 600);
});

test('fitColumns：比例过小的列钉在最小宽度，其余列分剩下的', () => {
  setupDom();
  const TR = loadModule();
  const out = TR.fitColumns([1, 500, 499], 400, 40);
  assert.strictEqual(out[0], 40);
  assert.strictEqual(out.reduce((a, b) => a + b, 0), 400);
  assert.ok(out[1] > out[0] && out[2] > out[0]);
});

test('fitColumns：显示区窄到放不下最小列宽时，每列取最小值（交给横向滚动）', () => {
  setupDom();
  const TR = loadModule();
  assert.deepStrictEqual(TR.fitColumns([100, 100, 100], 90, 40), [40, 40, 40]);
  assert.deepStrictEqual(TR.fitColumns([], 500, 40), []);
});

// ---------- 挂载 ----------
test('attachAll：表格包进 .tm-table-wrap，工具条有「适应宽度 / 适应内容」两个按钮（i18n 文案）', () => {
  const w = setupDom();
  const TR = loadModule();
  const { c, wrap } = mountTable(w, TR, {});
  assert.ok(wrap.classList.contains('tm-table-wrap'));
  assert.ok(wrap.classList.contains('tm-table-resizable'));
  const fit = wrap.querySelector('.tm-table-tools .tm-table-fit-width');
  const content = wrap.querySelector('.tm-table-tools .tm-table-fit-content');
  assert.ok(fit && content, '两个快捷按钮都要在');
  assert.strictEqual(fit.title, 'T:tableFitWidth');
  assert.strictEqual(content.getAttribute('aria-label'), 'T:tableFitContent');
  // 幂等：再跑一次不重复包裹、不重复加工具条
  TR.attachAll(c, { doc: {} });
  assert.strictEqual(c.querySelectorAll('.tm-table-wrap').length, 1);
  assert.strictEqual(c.querySelectorAll('.tm-table-tools').length, 1);
});

test('attachAll：含 colspan/rowspan 的表格（网格表）跳过', () => {
  const w = setupDom();
  const TR = loadModule();
  const c = w.document.getElementById('c');
  c.innerHTML = '<table><tr><th colspan="2">A</th></tr><tr><td>1</td><td>2</td></tr></table>';
  assert.strictEqual(TR.attachAll(c, {}), 0);
  assert.ok(!c.querySelector('.tm-table-wrap'));
});

test('attachAll：实时预览自己的 wrap 里的表不重复处理', () => {
  const w = setupDom();
  const TR = loadModule();
  const c = w.document.getElementById('c');
  c.innerHTML = '<div class="wysiwyg-table-wrap">' + TABLE_HTML + '</div>';
  assert.strictEqual(TR.attachAll(c, {}), 0);
  assert.ok(!c.querySelector('.tm-table-wrap'));
});

// ---------- 命中 ----------
test('hitTest：单元格右缘 ±5px 命中列边界，行下缘命中行边界，格内不命中', () => {
  const w = setupDom();
  const TR = loadModule();
  const { table } = mountTable(w, TR, {});
  // 列边界：第 0 列右缘 x=110，第 1 列 x=260，末列 x=310
  assert.deepStrictEqual(TR.hitTest(table, 112, 140), { kind: 'col', index: 0 });
  assert.deepStrictEqual(TR.hitTest(table, 258, 105), { kind: 'col', index: 1 });
  assert.deepStrictEqual(TR.hitTest(table, 313, 150), { kind: 'col', index: 2 });
  // 行边界：第 0 行下缘 y=130
  assert.deepStrictEqual(TR.hitTest(table, 50, 131), { kind: 'row', index: 0 });
  assert.strictEqual(TR.hitTest(table, 50, 115), null, '格内部不应命中');
  assert.strictEqual(TR.hitTest(table, 500, 115), null, '表外不应命中');
});

// ---------- 拖拽 ----------
test('拖列边界：只改这一列的宽度，其余列固化为当前宽度，文字换行类挂上', () => {
  const w = setupDom();
  const TR = loadModule();
  const doc = {};
  const { table, wrap } = mountTable(w, TR, doc);
  const td = table.rows[1].cells[0];
  const down = pointer(w, td, 'pointerdown', 110, 140);
  assert.ok(down.defaultPrevented, '边界上的按下必须被接管（不触发单元格编辑）');
  pointer(w, w.document, 'pointermove', 60, 140); // 往左拖 50px
  pointer(w, w.document, 'pointerup', 60, 140);
  const ths = table.rows[0].cells;
  assert.strictEqual(ths[0].style.width, '50px');
  assert.strictEqual(ths[1].style.width, '150px');
  assert.strictEqual(ths[2].style.width, '50px');
  assert.ok(table.classList.contains('tm-table-sized'));
  assert.ok(wrap.querySelector('.tm-table-tools'));
});

test('拖列边界：不能小于最小列宽', () => {
  const w = setupDom();
  const TR = loadModule();
  const { table } = mountTable(w, TR, {});
  pointer(w, table.rows[1].cells[2], 'pointerdown', 310, 140);
  pointer(w, w.document, 'pointermove', 0, 140);
  pointer(w, w.document, 'pointerup', 0, 140);
  assert.strictEqual(table.rows[0].cells[2].style.width, TR.MIN_COL + 'px');
});

test('拖行边界：写 tr 的高度（最小高度语义），其它行不变', () => {
  const w = setupDom();
  const TR = loadModule();
  const { table } = mountTable(w, TR, {});
  pointer(w, table.rows[1].cells[1], 'pointerdown', 100, 160); // 第 1 行下缘 y=160
  pointer(w, w.document, 'pointermove', 100, 200);
  pointer(w, w.document, 'pointerup', 100, 200);
  assert.strictEqual(table.rows[1].style.height, '70px');
  assert.strictEqual(table.rows[0].style.height, '');
  assert.strictEqual(table.rows[2].style.height, '');
  assert.ok(!table.classList.contains('tm-table-sized'), '只调行高不应固化列宽');
});

test('尺寸按标签页保存：同一文档重新渲染后恢复，另一个文档不受影响', () => {
  const w = setupDom();
  const TR = loadModule();
  const docA = {}, docB = {};
  let { table } = mountTable(w, TR, docA);
  pointer(w, table.rows[1].cells[1], 'pointerdown', 260, 140);
  pointer(w, w.document, 'pointermove', 300, 140);
  pointer(w, w.document, 'pointerup', 300, 140);
  assert.strictEqual(table.rows[0].cells[1].style.width, '190px');
  // 重新渲染（innerHTML 全换）→ 同文档恢复
  ({ table } = mountTable(w, TR, docA));
  assert.strictEqual(table.rows[0].cells[1].style.width, '190px');
  // 另一个文档 → 按内容
  ({ table } = mountTable(w, TR, docB));
  assert.strictEqual(table.rows[0].cells[1].style.width, '');
  assert.ok(!table.classList.contains('tm-table-sized'));
});

// ---------- 快捷按钮 ----------
test('适应宽度：列宽按当前比例铺满显示区（父元素内容宽 − 表格外框），按钮高亮', () => {
  const w = setupDom();
  const TR = loadModule();
  const { table, wrap } = mountTable(w, TR, {}, { parentWidth: 600 });
  const btn = wrap.querySelector('.tm-table-fit-width');
  btn.click();
  const ws = Array.from(table.rows[0].cells).map((c) => parseFloat(c.style.width));
  // jsdom 的 getComputedStyle 读不到 styles.css，外框按 0 计 → 总和 = 600
  assert.strictEqual(ws.reduce((a, b) => a + b, 0), 600);
  assert.deepStrictEqual(ws, [200, 300, 100], '比例 100:150:50 保持');
  assert.ok(btn.classList.contains('active'));
});

test('适应宽度是持续模式：重新渲染时按新的显示区宽度重算；手动拖列后退出该模式', () => {
  const w = setupDom();
  const TR = loadModule();
  const doc = {};
  let { table, wrap } = mountTable(w, TR, doc, { parentWidth: 600 });
  wrap.querySelector('.tm-table-fit-width').click();
  // 窗口变窄后重新渲染
  ({ table, wrap } = mountTable(w, TR, doc, { parentWidth: 300 }));
  let ws = Array.from(table.rows[0].cells).map((c) => parseFloat(c.style.width));
  assert.deepStrictEqual(ws, [100, 150, 50]);
  assert.ok(wrap.querySelector('.tm-table-fit-width').classList.contains('active'));
  // 手动拖列 → 自定义宽度，按钮不再高亮
  pointer(w, table.rows[1].cells[0], 'pointerdown', 110, 140);
  pointer(w, w.document, 'pointermove', 130, 140);
  pointer(w, w.document, 'pointerup', 130, 140);
  assert.ok(!wrap.querySelector('.tm-table-fit-width').classList.contains('active'));
  ws = Array.from(table.rows[0].cells).map((c) => parseFloat(c.style.width));
  assert.deepStrictEqual(ws, [120, 150, 50]);
});

test('适应内容：清掉所有手动列宽和行高，回到按内容排版', () => {
  const w = setupDom();
  const TR = loadModule();
  const doc = {};
  const { table, wrap } = mountTable(w, TR, doc);
  pointer(w, table.rows[1].cells[0], 'pointerdown', 110, 140);
  pointer(w, w.document, 'pointermove', 150, 140);
  pointer(w, w.document, 'pointerup', 150, 140);
  pointer(w, table.rows[1].cells[0], 'pointerdown', 50, 160);
  pointer(w, w.document, 'pointermove', 50, 190);
  pointer(w, w.document, 'pointerup', 50, 190);
  assert.ok(table.classList.contains('tm-table-sized'));
  wrap.querySelector('.tm-table-fit-content').click();
  assert.ok(!table.classList.contains('tm-table-sized'));
  Array.from(table.rows[0].cells).forEach((c) => assert.strictEqual(c.style.width, ''));
  Array.from(table.rows).forEach((tr) => assert.strictEqual(tr.style.height, ''));
  // 状态也清掉：重新渲染仍是按内容
  const again = mountTable(w, TR, doc).table;
  assert.ok(!again.classList.contains('tm-table-sized'));
});

test('工具条按下不冒泡（实时预览遮罩的 mousedown 会把点击映射成进源码编辑）', () => {
  const w = setupDom();
  const TR = loadModule();
  const { c, wrap } = mountTable(w, TR, {});
  let bubbled = 0;
  c.addEventListener('mousedown', () => { bubbled++; });
  c.addEventListener('pointerdown', () => { bubbled++; });
  const btn = wrap.querySelector('.tm-table-fit-width');
  pointer(w, btn, 'pointerdown', 0, 0);
  pointer(w, btn, 'mousedown', 0, 0);
  assert.strictEqual(bubbled, 0);
});

test('尺寸变化后通知宿主（实时预览靠它重测 CM 行高）', () => {
  const w = setupDom();
  const TR = loadModule();
  const c = w.document.getElementById('c');
  c.innerHTML = TABLE_HTML;
  const table = c.querySelector('table');
  stubGeometry(table);
  const wrap = w.document.createElement('div');
  c.insertBefore(wrap, table);
  wrap.appendChild(table);
  let n = 0;
  TR.attach(wrap, table, { doc: {}, onLayoutChange: () => { n++; } });
  pointer(w, table.rows[1].cells[0], 'pointerdown', 110, 140);
  pointer(w, w.document, 'pointermove', 140, 140);
  assert.strictEqual(n, 0, '拖动过程中不反复刷新');
  pointer(w, w.document, 'pointerup', 140, 140);
  assert.strictEqual(n, 1, '松手后通知一次');
  wrap.querySelector('.tm-table-fit-content').click();
  assert.strictEqual(n, 2);
});

// ---------- 接线（静态） ----------
test('接线：index.html 加载模块、全局白名单登记', () => {
  assert.match(read('src/index.html'), /<script src="modules\/table-resize\.js"><\/script>/);
  assert.match(read('scripts/check-globals.cjs'), /'TMTableResize'/);
});

test('接线：阅读模式渲染后处理调用 attachAll（按标签页）', () => {
  const src = read('src/controllers/preview-controller.js');
  assert.match(src, /TMTableResize\.attachAll\(this\.app\.preview, \{ doc: this\.app\.activeTab/);
});

test('接线：实时预览表格工具挂 attach，尺寸变化走合帧刷新', () => {
  const src = read('src/modules/wysiwyg.js');
  const i = src.indexOf('_addWysiwygTableTools(node) {');
  const j = src.indexOf('_wysiwygCommitTableBlock(blockIdx', i);
  const body = src.slice(i, j);
  assert.match(body, /TMTableResize\.attach\(wrap, tableEl,/);
  assert.match(body, /onLayoutChange: \(\) => self\._wysiwygRefreshAfterMaskChange\(\)/);
});

test('接线：导出剔除工具条；三语言文案齐备；CSS 规则在', () => {
  const exp = read('src/modules/export.js');
  const hits = exp.match(/\.tm-color-swatch, \.tm-table-tools'/g) || [];
  assert.ok(hits.length >= 6, '所有导出克隆点都要剔除 .tm-table-tools');
  const i18n = read('src/modules/i18n-data.js');
  assert.strictEqual((i18n.match(/^\s+tableFitWidth: '/gm) || []).length, 3);
  assert.strictEqual((i18n.match(/^\s+tableFitContent: '/gm) || []).length, 3);
  const css = read('src/styles.css');
  assert.match(css, /\.preview-content table\.tm-table-sized th,\s*\n\.preview-content table\.tm-table-sized td \{[^}]*overflow-wrap: anywhere;/);
  assert.match(css, /\.wysiwyg-table-wrap > \.tm-table-tools \{ bottom: auto; top: 0; \}/);
  assert.match(css, /\.tm-resize-col, \.tm-resize-col \* \{ cursor: col-resize !important; \}/);
});

// ---------- 端到端：阅读模式真实渲染 ----------
test('端到端：阅读模式渲染 Markdown 表格后带缩放工具条', async () => {
  const { withEditor, delay } = require('./helpers/app-env.cjs');
  const { loadUnifiedRenderer } = require('./helpers/load-bundle.cjs');
  await withEditor({}, async (w, ed) => {
    loadUnifiedRenderer(w);
    ed.cm.setValue('# t\n\n| A | B |\n|---|---|\n| 1 | 2 |\n');
    ed.setViewMode('preview');
    await ed.updatePreview();
    await delay(50);
    const wrap = ed.preview.querySelector('.tm-table-wrap');
    assert.ok(wrap, '表格应被包进 .tm-table-wrap');
    assert.ok(wrap.querySelector(':scope > table'));
    assert.ok(wrap.querySelector('.tm-table-fit-width') && wrap.querySelector('.tm-table-fit-content'));
  });
});

test('端到端：实时预览的表格同样带缩放工具条（挂在 .wysiwyg-table-wrap 上）', async () => {
  const { withEditor, delay } = require('./helpers/app-env.cjs');
  const { loadUnifiedRenderer } = require('./helpers/load-bundle.cjs');
  await withEditor({}, async (w, ed) => {
    loadUnifiedRenderer(w);
    await ed.addTab('T.md', '# t\n\n| A | B |\n|---|---|\n| 1 | 2 |\n\n段落。\n', 'C:/tmp/tr/T.md', 'markdown');
    const tab = ed.tabs.find((t) => t.name === 'T.md');
    if (tab) tab._loaded = true;
    await delay(120);
    ed.setViewMode('wysiwyg');
    await delay(600);
    assert.strictEqual(ed.viewMode, 'wysiwyg');
    // jsdom 里 CM 不把 widget 真正挂进视口 DOM，直接从遮罩 mark 取节点
    let wrap = null;
    for (const m of (ed._wysiwygMarks || new Map()).values()) {
      const n = m.replacedWith || m.widgetNode;
      if (n && n.querySelector && n.querySelector('.wysiwyg-table-wrap')) { wrap = n.querySelector('.wysiwyg-table-wrap'); break; }
    }
    assert.ok(wrap, '实时预览应渲染出表格 wrap');
    assert.ok(wrap.classList.contains('tm-table-resizable'));
    assert.ok(wrap.querySelector(':scope > .tm-table-tools .tm-table-fit-width'));
    assert.ok(wrap.querySelector(':scope > .tm-table-tools .tm-table-fit-content'));
    assert.ok(!wrap.querySelector('.tm-table-wrap'), '实时预览不应再套一层阅读模式的 wrap');
  });
});
