// 内置扩展「颜色预览」：在十六进制颜色（#rgb #rgba #rrggbb #rrggbbaa）前显示一个小色块。
//   - 源码编辑器 / 所见即所得（同一个 CM5 实例）：对可见行 setBookmark 插入 widget，change/viewportChange 防抖刷新；
//   - 预览与所见即所得遮罩：渲染后 DOM 遍历 code 元素的文本节点，在匹配前插入 span.tm-color-swatch。
// 色块纯装饰：aria-hidden、user-select:none，导出/复制 HTML 时由 export.js 的克隆清理移除。
// 不导出全局：通过 TMExtensions.register 注册（本文件可能先于 extensions.js 加载，故先入队）。
(function (root) {
  'use strict';

  const SWATCH_CLASS = 'tm-color-swatch';
  const MARGIN_LINES = 10; // 可见行范围外多处理的行数
  const MAX_MARKS = 600; // 单次刷新上限，防超长文档/压缩文件卡顿
  const DEBOUNCE_MS = 120;

  // 前导必须是行首/空白/: ( , 引号 = [ ; { > 之一，避免 page#abc、URL 锚点误判；后随不能是字母数字
  const HEX_RE_SRC = '(?<=^|[\\s:(,"\'`=\\[;{>])#(?:[0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{4}|[0-9a-fA-F]{3})(?![0-9a-zA-Z_-])';

  // 返回 [{ index, hex }]
  function findHex(text) {
    const out = [];
    if (!text || text.indexOf('#') === -1) return out;
    const re = new RegExp(HEX_RE_SRC, 'g');
    let m;
    while ((m = re.exec(text)) !== null) out.push({ index: m.index, hex: m[0] });
    return out;
  }

  function makeSwatch(doc, hex) {
    const el = doc.createElement('span');
    el.className = SWATCH_CLASS;
    el.setAttribute('aria-hidden', 'true');
    el.style.background = hex;
    return el;
  }

  // ---- DOM 遍历（预览 / 遮罩）----
  function stripDom(container) {
    if (!container || !container.querySelectorAll) return;
    const parents = new Set();
    container.querySelectorAll('.' + SWATCH_CLASS).forEach((el) => {
      if (el.parentNode) parents.add(el.parentNode);
      el.remove();
    });
    parents.forEach((p) => { try { p.normalize(); } catch (_) { /* ignore */ } });
  }

  function decorateDom(container) {
    if (!container || !container.querySelectorAll) return;
    const doc = container.ownerDocument || document;
    stripDom(container); // 幂等：先清掉旧色块再重建
    const codes = container.querySelectorAll('code');
    codes.forEach((code) => {
      if (code.closest && code.closest('.mermaid-container')) return;
      const walker = doc.createTreeWalker(code, 4 /* NodeFilter.SHOW_TEXT */);
      const nodes = [];
      for (let n = walker.nextNode(); n; n = walker.nextNode()) nodes.push(n);
      nodes.forEach((node) => {
        const text = node.nodeValue;
        const hits = findHex(text);
        if (!hits.length) return;
        const parent = node.parentNode;
        let last = 0;
        const frag = doc.createDocumentFragment();
        hits.forEach((h) => {
          if (h.index > last) frag.appendChild(doc.createTextNode(text.slice(last, h.index)));
          frag.appendChild(makeSwatch(doc, h.hex));
          last = h.index;
        });
        frag.appendChild(doc.createTextNode(text.slice(last)));
        parent.replaceChild(frag, node);
      });
    });
  }

  // ---- CodeMirror 书签 ----
  const state = { app: null, cm: null, marks: [], timer: null, onChange: null, onViewport: null, onSwap: null };

  function clearMarks() {
    state.marks.forEach((m) => { try { m.clear(); } catch (_) { /* ignore */ } });
    state.marks = [];
  }

  function refresh() {
    state.timer = null;
    const cm = state.cm;
    if (!cm) return;
    clearMarks();
    const vp = cm.getViewport();
    const from = Math.max(cm.firstLine(), vp.from - MARGIN_LINES);
    const to = Math.min(cm.lastLine(), vp.to + MARGIN_LINES - 1);
    const doc = cm.getWrapperElement().ownerDocument;
    let count = 0;
    cm.operation(() => {
      for (let l = from; l <= to && count < MAX_MARKS; l++) {
        const hits = findHex(cm.getLine(l));
        for (const h of hits) {
          if (count++ >= MAX_MARKS) break;
          const widget = makeSwatch(doc, h.hex);
          state.marks.push(cm.setBookmark({ line: l, ch: h.index }, { widget, insertLeft: true }));
        }
      }
    });
  }

  function schedule() {
    if (state.timer != null) return;
    state.timer = setTimeout(refresh, DEBOUNCE_MS);
  }

  function activate(app) {
    state.app = app;
    const cm = app && app.cm;
    if (cm) {
      state.cm = cm;
      state.onChange = schedule;
      state.onViewport = schedule;
      state.onSwap = schedule;
      cm.on('change', state.onChange);
      cm.on('viewportChange', state.onViewport);
      cm.on('swapDoc', state.onSwap);
      refresh();
    }
    if (app && app.preview) decorateDom(app.preview);
  }

  function deactivate(app) {
    if (state.timer != null) { clearTimeout(state.timer); state.timer = null; }
    const cm = state.cm;
    if (cm) {
      try {
        cm.off('change', state.onChange);
        cm.off('viewportChange', state.onViewport);
        cm.off('swapDoc', state.onSwap);
      } catch (_) { /* ignore */ }
    }
    clearMarks();
    state.cm = null;
    const a = app || state.app;
    const docRoot = (a && a.preview && a.preview.ownerDocument) || (typeof document !== 'undefined' ? document : null);
    // 预览 + 所见即所得遮罩里已插入的 DOM 色块
    if (docRoot) stripDom(docRoot.body || docRoot);
    state.app = null;
  }

  const ext = {
    id: 'color-preview',
    nameKey: 'extColorPreviewName',
    descKey: 'extColorPreviewDesc',
    defaultOn: true,
    activate,
    deactivate,
    decorateDom,
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { ext, findHex, decorateDom };
  } else if (root.TMExtensions && typeof root.TMExtensions.register === 'function') {
    root.TMExtensions.register(ext);
  } else {
    (root.__tmExtQueue = root.__tmExtQueue || []).push(ext);
  }
})(typeof window !== 'undefined' ? window : globalThis);
