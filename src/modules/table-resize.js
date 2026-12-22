// 表格列宽/行高拖拽调整 + 「适应宽度 / 适应内容」快捷按钮（fork 功能，2026-12-22）。
//
// 需求（fork owner）：表格的行、列可以拖拽缩放，单元格文字随之换行；另有快捷按钮：
//   - 适应宽度：表格铺满当前可见显示区（按窗口实际大小，不一定是整个屏幕），列宽按比例分配；
//   - 适应内容：撤销所有手动尺寸，回到按内容排版。
//
// 设计：
//   - 尺寸只是「视图状态」，不写回 Markdown（GFM 表格没有列宽语法）。状态按标签页
//     （tab 对象，WeakMap）+ 表格签名（列数 + 表头文字）保存在内存里，所以重新渲染、
//     阅读模式与实时预览之间切换时尺寸保持一致；关闭标签页后自然释放。
//   - 列宽 = 首行单元格的 width（box-sizing:border-box）。表格是 auto 布局，固定宽度的列
//     以该宽度为准，配合 .tm-table-sized 的 overflow-wrap:anywhere 让文字在列内换行。
//   - 行高 = tr 的 height（表格行的 height 即最小高度：比内容还矮时浏览器按内容高度排版，
//     文字永远不会被裁掉）。
//   - 「适应宽度」是持续模式：显示区宽度变化（拖动窗口、拖动分栏）时用 ResizeObserver
//     重新按比例铺满；用户手动拖某一列后转为普通自定义宽度。
//   - 命中检测基于坐标（单元格右缘 / 行下缘 ±5px），不往单元格里插任何元素——实时预览的
//     单元格编辑、同构判据、导出都不受影响。工具条是 wrap 上的 div/button（不在 S1 结构
//     标签集内），导出时按 .tm-table-tools 剔除。
//   - 含 colspan/rowspan 的表格（md2 网格表）跳过，列的概念对它不成立。
//   - 不用 requestAnimationFrame（wysiwyg.js 的全局约束，本模块被它调用，保持一致）。
(function () {
  'use strict';

  const EDGE = 5; // 边界命中半宽（px）
  const MIN_COL = 40; // 列最小宽度（px）
  const MIN_ROW = 20; // 行最小高度（px）

  const stores = new WeakMap(); // tab 对象 -> Map<tableKey, state>
  const FALLBACK_DOC = {};

  function docMap(doc) {
    const k = (doc && typeof doc === 'object') ? doc : FALLBACK_DOC;
    let m = stores.get(k);
    if (!m) { m = new Map(); stores.set(k, m); }
    return m;
  }

  function firstRowCells(table) {
    const rows = table && table.rows;
    if (!rows || !rows.length) return [];
    return Array.from(rows[0].cells || []);
  }

  function hasSpans(table) {
    const rows = table.rows || [];
    for (let i = 0; i < rows.length; i++) {
      const cells = rows[i].cells || [];
      for (let k = 0; k < cells.length; k++) {
        if ((cells[k].colSpan || 1) > 1 || (cells[k].rowSpan || 1) > 1) return true;
      }
    }
    return false;
  }

  // 表格签名：列数 + 表头文字。同一文档里表头完全相同的两张表共享尺寸（罕见，可接受）。
  function tableKey(table) {
    const cells = firstRowCells(table);
    return cells.length + '|' + cells.map((c) => (c.textContent || '').trim()).join('\u241F');
  }

  // 纯函数：把一组列宽按比例缩放到 target 总宽，每列不小于 min；返回整数像素，和恰为 target
  //（target 太小、放不下 n 个最小列时，每列取 min，总和超出 target，交给横向滚动）。
  function fitColumns(widths, target, min) {
    const n = widths.length;
    const lo = (min == null) ? MIN_COL : min;
    if (!n) return [];
    target = Math.floor(target);
    if (!(target > 0) || target <= lo * n) return widths.map(() => lo);
    const base = widths.map((w) => (isFinite(w) && w > 0 ? w : 1));
    const fixed = new Array(n).fill(false);
    let out = new Array(n).fill(lo);
    // 迭代：按比例分配，低于最小值的列钉在 min，其余列分剩下的宽度
    for (let iter = 0; iter < n + 1; iter++) {
      let free = target;
      let sum = 0;
      for (let i = 0; i < n; i++) {
        if (fixed[i]) free -= lo; else sum += base[i];
      }
      let changed = false;
      for (let i = 0; i < n; i++) {
        if (fixed[i]) { out[i] = lo; continue; }
        const v = base[i] / sum * free;
        if (v < lo) { fixed[i] = true; changed = true; }
        out[i] = v;
      }
      if (!changed) break;
    }
    out = out.map((v) => Math.max(lo, Math.floor(v)));
    // 取整误差补给最宽的一列，保证总和 = target
    const diff = target - out.reduce((a, b) => a + b, 0);
    if (diff) {
      let wi = 0;
      for (let i = 1; i < n; i++) if (out[i] > out[wi]) wi = i;
      out[wi] = Math.max(lo, out[wi] + diff);
    }
    return out;
  }

  function cssPx(el, prop) {
    try {
      const v = parseFloat(window.getComputedStyle(el)[prop]);
      return isFinite(v) ? v : 0;
    } catch (_) { return 0; }
  }

  // 可见显示区宽度 = wrap 父元素的内容宽（随窗口 / 分栏实际大小变化，不是屏幕宽）
  function availableWidth(wrap) {
    const parent = wrap && wrap.parentElement;
    if (!parent) return 0;
    const w = (parent.clientWidth || 0) - cssPx(parent, 'paddingLeft') - cssPx(parent, 'paddingRight');
    return Math.max(0, Math.floor(w));
  }

  // 表格自身外框（border-collapse:separate 下表级 1px 外框不属于任何列）
  function tableChrome(table) {
    return cssPx(table, 'borderLeftWidth') + cssPx(table, 'borderRightWidth');
  }

  function measureCols(table) {
    return firstRowCells(table).map((c) => c.getBoundingClientRect().width || 0);
  }

  function applyCols(table, cols) {
    const cells = firstRowCells(table);
    const sized = !!(cols && cols.length === cells.length);
    table.classList.toggle('tm-table-sized', sized);
    cells.forEach((c, i) => { c.style.width = sized ? (Math.round(cols[i]) + 'px') : ''; });
  }

  function applyRows(table, rows) {
    const trs = table.rows || [];
    for (let i = 0; i < trs.length; i++) {
      const h = rows && rows[i];
      trs[i].style.height = (h > 0) ? (Math.round(h) + 'px') : '';
    }
  }

  // 「适应宽度」模式：按 base 比例重新铺满当前显示区；显示区量不到（未挂进 DOM）时返回 null
  function computeFitCols(wrap, table, st) {
    const avail = availableWidth(wrap);
    if (!(avail > 0)) return null;
    const target = avail - tableChrome(table);
    return fitColumns(st.base, target, MIN_COL);
  }

  function isEmptyState(st) {
    return !st || (st.mode !== 'fit' && !st.cols && (!st.rows || !Object.keys(st.rows).length));
  }

  // 图标（16×16 线框）：适应宽度 = 两侧竖线 + 向外箭头；适应内容 = 两侧竖线 + 向内箭头
  const ICON_FIT_WIDTH = '<svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true" focusable="false">'
    + '<path d="M1.5 2.5v11M14.5 2.5v11M4 8h8M4 8l2-2M4 8l2 2M12 8l-2-2M12 8l-2 2" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const ICON_FIT_CONTENT = '<svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true" focusable="false">'
    + '<path d="M7.5 2.5v11M8.5 2.5v11M1.5 8h4M1.5 8l2-2M1.5 8l2 2M14.5 8h-4M14.5 8l-2-2M14.5 8l-2 2" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/></svg>';

  // 坐标命中：返回 { kind:'col', index } / { kind:'row', index } / null
  function hitTest(table, x, y) {
    const cells = firstRowCells(table);
    const trs = table.rows || [];
    if (!cells.length || !trs.length) return null;
    const box = table.getBoundingClientRect(); // 横向滚动时只认可见部分
    const left = cells[0].getBoundingClientRect().left;
    const right = cells[cells.length - 1].getBoundingClientRect().right;
    const top = trs[0].getBoundingClientRect().top;
    const bottom = trs[trs.length - 1].getBoundingClientRect().bottom;
    if (y >= top - 1 && y <= bottom + 1 && x >= box.left && x <= box.right + EDGE) {
      let best = -1, bestD = EDGE + 1;
      for (let i = 0; i < cells.length; i++) {
        const d = Math.abs(x - cells[i].getBoundingClientRect().right);
        if (d <= EDGE && d < bestD) { best = i; bestD = d; }
      }
      if (best >= 0) return { kind: 'col', index: best };
    }
    if (x >= left && x <= right && x >= box.left && x <= box.right) {
      let best = -1, bestD = EDGE + 1;
      for (let j = 0; j < trs.length; j++) {
        const d = Math.abs(y - trs[j].getBoundingClientRect().bottom);
        if (d <= EDGE && d < bestD) { best = j; bestD = d; }
      }
      if (best >= 0) return { kind: 'row', index: best };
    }
    return null;
  }

  // 给一张表挂上缩放能力。wrap = 包住表格的定位容器（position:relative，overflow 可见）。
  // opts: { doc, t, onLayoutChange }
  function attach(wrap, table, opts) {
    if (!wrap || !table || table.__tmTableResize) return null;
    if (!firstRowCells(table).length || hasSpans(table)) return null;
    opts = opts || {};
    table.__tmTableResize = true;
    const t = (typeof opts.t === 'function') ? opts.t : (k) => k;
    const map = docMap(opts.doc);
    const key = tableKey(table);
    const notify = () => {
      if (typeof opts.onLayoutChange === 'function') {
        try { opts.onLayoutChange(); } catch (_) { /* 宿主刷新失败不阻断 */ }
      }
    };
    const getState = () => map.get(key) || null;
    const putState = (st) => { if (isEmptyState(st)) map.delete(key); else map.set(key, st); };

    // ---- 工具条 ----
    const tools = document.createElement('div');
    tools.className = 'tm-table-tools';
    const mkBtn = (cls, icon, labelKey) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'tm-table-tool-btn ' + cls;
      b.innerHTML = icon;
      const label = t(labelKey);
      b.title = label;
      b.setAttribute('aria-label', label);
      tools.appendChild(b);
      return b;
    };
    const fitWidthBtn = mkBtn('tm-table-fit-width', ICON_FIT_WIDTH, 'tableFitWidth');
    const fitContentBtn = mkBtn('tm-table-fit-content', ICON_FIT_CONTENT, 'tableFitContent');
    wrap.appendChild(tools);
    wrap.classList.add('tm-table-resizable');

    const syncButtons = () => {
      const st = getState();
      fitWidthBtn.classList.toggle('active', !!(st && st.mode === 'fit'));
    };

    // 按状态落到 DOM。返回布局是否变化（用于决定是否通知宿主重测高度）
    let lastFitTarget = -1;
    const render = () => {
      const st = getState();
      if (!st) {
        applyCols(table, null);
        applyRows(table, null);
        syncButtons();
        return;
      }
      if (st.mode === 'fit' && st.base) {
        const cols = computeFitCols(wrap, table, st);
        if (cols) { st.cols = cols; lastFitTarget = availableWidth(wrap); }
      }
      applyCols(table, st.cols);
      applyRows(table, st.rows);
      syncButtons();
    };

    // 吞掉工具条上的按下事件：实时预览里遮罩节点的 mousedown 会把点击映射成「进源码编辑」
    const swallow = (e) => { e.stopPropagation(); };
    ['pointerdown', 'mousedown', 'mouseup', 'dblclick'].forEach((type) => {
      tools.addEventListener(type, (e) => { swallow(e); if (type === 'mousedown') e.preventDefault(); });
    });
    fitWidthBtn.addEventListener('click', (e) => {
      swallow(e); e.preventDefault();
      const prev = getState();
      const base = (prev && prev.mode === 'fit' && prev.base) ? prev.base : measureCols(table);
      const st = { mode: 'fit', base: base, cols: prev && prev.cols ? prev.cols : null, rows: (prev && prev.rows) || {} };
      putState(st);
      render();
      notify();
    });
    fitContentBtn.addEventListener('click', (e) => {
      swallow(e); e.preventDefault();
      map.delete(key);
      render();
      notify();
    });

    // ---- 拖拽 ----
    let drag = null;
    let suppressClick = false;
    const setCursor = (hit) => {
      wrap.classList.toggle('tm-resize-col', !!(hit && hit.kind === 'col'));
      wrap.classList.toggle('tm-resize-row', !!(hit && hit.kind === 'row'));
    };
    const onHover = (e) => {
      if (drag) return;
      if (e.target && e.target.closest && e.target.closest('.tm-table-tools')) { setCursor(null); return; }
      setCursor(hitTest(table, e.clientX, e.clientY));
    };
    wrap.addEventListener('pointermove', onHover);
    wrap.addEventListener('mousemove', onHover);
    wrap.addEventListener('mouseleave', () => { if (!drag) setCursor(null); });

    const endDrag = () => {
      if (!drag) return;
      document.removeEventListener('pointermove', onDragMove, true);
      document.removeEventListener('pointerup', endDrag, true);
      document.removeEventListener('pointercancel', endDrag, true);
      document.body && document.body.classList.remove('tm-table-resizing', 'tm-table-resizing-col', 'tm-table-resizing-row');
      const moved = drag.moved;
      putState(drag.st); // 拖动期间状态直接挂在 map 上；结束时清掉「什么都没调」的空状态
      drag = null;
      setCursor(null);
      if (moved) {
        suppressClick = true;
        setTimeout(() => { suppressClick = false; }, 0);
        notify();
      }
    };
    const onDragMove = (e) => {
      if (!drag) return;
      e.preventDefault();
      const st = drag.st;
      if (drag.kind === 'col') {
        const dx = e.clientX - drag.startX;
        if (Math.abs(dx) >= 1) drag.moved = true;
        st.cols[drag.index] = Math.max(MIN_COL, Math.round(drag.startSize + dx));
        applyCols(table, st.cols);
      } else {
        const dy = e.clientY - drag.startY;
        if (Math.abs(dy) >= 1) drag.moved = true;
        st.rows[drag.index] = Math.max(MIN_ROW, Math.round(drag.startSize + dy));
        applyRows(table, st.rows);
      }
    };
    const beginDrag = (e, hit) => {
      const prev = getState();
      const st = { mode: 'custom', base: null, cols: null, rows: Object.assign({}, (prev && prev.rows) || {}) };
      if (hit.kind === 'col') {
        // 先把当前实际列宽固化（自然排版 / 适应宽度 → 自定义），拖动时其它列不跳
        st.cols = measureCols(table).map((w) => Math.max(MIN_COL, Math.round(w)));
      } else {
        st.cols = prev && prev.cols ? prev.cols.slice() : null;
        st.mode = (prev && prev.mode) || 'custom';
        st.base = prev && prev.base ? prev.base : null;
      }
      map.set(key, st);
      applyCols(table, st.cols);
      syncButtons();
      const startSize = hit.kind === 'col'
        ? st.cols[hit.index]
        : (table.rows[hit.index].getBoundingClientRect().height || 0);
      drag = { st: st, kind: hit.kind, index: hit.index, startX: e.clientX, startY: e.clientY, startSize: startSize, moved: false };
      if (document.body) document.body.classList.add('tm-table-resizing', hit.kind === 'col' ? 'tm-table-resizing-col' : 'tm-table-resizing-row');
      document.addEventListener('pointermove', onDragMove, true);
      document.addEventListener('pointerup', endDrag, true);
      document.addEventListener('pointercancel', endDrag, true);
    };
    // 捕获阶段：先于实时预览的单元格编辑 / 行列换位拖拽 / 遮罩点击映射
    wrap.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 || drag) return;
      if (e.target && e.target.closest && e.target.closest('.tm-table-tools')) return;
      const hit = hitTest(table, e.clientX, e.clientY);
      if (!hit) return;
      e.preventDefault();
      e.stopPropagation();
      beginDrag(e, hit);
    }, true);
    wrap.addEventListener('mousedown', (e) => {
      if (drag || (e.button === 0 && hitTest(table, e.clientX, e.clientY))) {
        e.preventDefault();
        e.stopPropagation();
      }
    }, true);
    wrap.addEventListener('click', (e) => {
      if (e.target && e.target.closest && e.target.closest('.tm-table-tools')) return;
      if (suppressClick || drag) { e.preventDefault(); e.stopPropagation(); }
    }, true);
    // 双击边界：只把这一行 / 这一列恢复成按内容（列：回到自然宽度需要整表重排，故恢复整表列宽）
    wrap.addEventListener('dblclick', (e) => {
      const hit = hitTest(table, e.clientX, e.clientY);
      if (!hit) return;
      e.preventDefault();
      e.stopPropagation();
      const st = getState();
      if (!st) return;
      if (hit.kind === 'row') { if (st.rows) delete st.rows[hit.index]; } else { st.cols = null; st.base = null; st.mode = 'custom'; }
      putState(st);
      render();
      notify();
    }, true);

    // ---- 显示区宽度变化：适应宽度模式重新铺满 ----
    let ro = null;
    let reflowTimer = null;
    let wasConnected = wrap.isConnected;
    if (typeof ResizeObserver === 'function' && wrap.parentElement) {
      try {
        ro = new ResizeObserver(() => {
          // 实时预览的遮罩节点在挂进 CM 之前就会调用 attach：先等它真正进 DOM；
          // 进过 DOM 又脱离（重新渲染替换掉了）才停止观察，避免泄漏
          if (!wrap.isConnected) {
            if (wasConnected) { try { ro.disconnect(); } catch (_) { /* ignore */ } }
            return;
          }
          wasConnected = true;
          const st = getState();
          if (!st || st.mode !== 'fit' || drag) return;
          const avail = availableWidth(wrap);
          if (!(avail > 0) || Math.abs(avail - lastFitTarget) < 1) return;
          // 推迟到观察回调之外改布局，避免「ResizeObserver loop」通知
          if (reflowTimer) clearTimeout(reflowTimer);
          reflowTimer = setTimeout(() => {
            reflowTimer = null;
            if (!wrap.isConnected) return;
            render();
            notify();
          }, 0);
        });
        ro.observe(wrap.parentElement);
      } catch (_) { ro = null; }
    }

    render();
    return {
      key: key,
      render: render,
      getState: getState,
      destroy() {
        endDrag();
        if (ro) { try { ro.disconnect(); } catch (_) { /* ignore */ } ro = null; }
        if (tools.parentNode) tools.parentNode.removeChild(tools);
        wrap.classList.remove('tm-table-resizable', 'tm-resize-col', 'tm-resize-row');
        table.__tmTableResize = false;
      },
    };
  }

  // 阅读模式：给容器里的每张表包一层 .tm-table-wrap 并挂缩放能力（幂等：已包过 / 实时预览
  // 自己的 wrap 里的表跳过）。
  function attachAll(container, opts) {
    if (!container || !container.querySelectorAll) return 0;
    let n = 0;
    const tables = Array.from(container.querySelectorAll('table'));
    for (const table of tables) {
      try {
        if (table.__tmTableResize) continue;
        if (table.closest('.wysiwyg-table-wrap, .tm-table-tools')) continue;
        if (table.parentElement && table.parentElement.closest('table')) continue; // 表中表
        if (!firstRowCells(table).length || hasSpans(table)) continue;
        let wrap = table.parentElement;
        if (!wrap || !wrap.classList.contains('tm-table-wrap')) {
          wrap = document.createElement('div');
          wrap.className = 'tm-table-wrap';
          table.parentNode.insertBefore(wrap, table);
          wrap.appendChild(table);
        }
        if (attach(wrap, table, opts)) n++;
      } catch (e) { console.warn('[table-resize] attach error:', e); }
    }
    return n;
  }

  const TMTableResize = {
    attach,
    attachAll,
    fitColumns,
    hitTest,
    tableKey,
    // 测试辅助：读某文档的状态表
    _docMap: docMap,
    MIN_COL,
    MIN_ROW,
  };

  if (typeof window !== 'undefined' && typeof module === 'undefined') {
    window.TMTableResize = TMTableResize;
  } else if (typeof module !== 'undefined' && module.exports) {
    module.exports = TMTableResize;
  }
})();
