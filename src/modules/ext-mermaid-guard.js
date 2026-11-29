// 内置扩展「Mermaid 可读性守卫」：自定义的 classDef / style 配色看不清时，渲染时自动修正（不改文件原文）。
//   - 文字色 = 显式 color: 或主题的 primaryTextColor；文字/填充 < 4.5:1 → color 改为 #111827 / #ffffff 中对比更高者；
//   - 描边对页面背景 < 3:1 → 保持色相调整明度直到 ≥ 3:1。
// 只重写出问题的 classDef / style 行，其余行与已合格的行逐字节不变。
// 须在「按含义配色」之后运行（order 较大），这样它也会检查那个扩展生成的行。
// 不导出全局：通过 TMExtensions.register 注册（本文件可能先于 extensions.js 加载，故先入队）。
(function (root) {
  'use strict';

  const LINE_RE = /^(\s*)(classDef|style)(\s+)(\S+)(\s+)(.*?)(\s*;?\s*)$/;

  function getThemes() {
    if (root.TMMermaidThemes) return root.TMMermaidThemes;
    try { if (typeof require === 'function') return require('./mermaid-themes.js'); } catch (_) { /* optional */ }
    return null;
  }

  // 'fill:#fff,stroke:#000,stroke-dasharray: 5, 5' -> ['fill:#fff', 'stroke:#000', 'stroke-dasharray: 5, 5']
  function splitProps(s) {
    return s.split(/,(?=\s*[A-Za-z-]+\s*:)/);
  }

  function propKey(part) {
    const i = part.indexOf(':');
    return i < 0 ? '' : part.slice(0, i).trim().toLowerCase();
  }
  function propVal(part) {
    return part.slice(part.indexOf(':') + 1).trim();
  }

  // 修正一行的属性串；无需修改返回 null
  function fixProps(props, T, themeText, bg) {
    const parts = splitProps(props);
    let fillIdx = -1, colorIdx = -1, strokeIdx = -1;
    parts.forEach((p, i) => {
      const k = propKey(p);
      if (k === 'fill') fillIdx = i;
      else if (k === 'color') colorIdx = i;
      else if (k === 'stroke') strokeIdx = i;
    });
    let changed = false;

    const fill = fillIdx >= 0 ? T.normalizeColor(propVal(parts[fillIdx])) : null;
    if (fill) {
      const explicit = colorIdx >= 0 ? T.normalizeColor(propVal(parts[colorIdx])) : null;
      const text = colorIdx >= 0 ? explicit : T.normalizeColor(themeText);
      if (text && T.contrastRatio(text, fill) < 4.5) {
        const fix = 'color:' + T.bestText(fill);
        if (colorIdx >= 0) parts[colorIdx] = fix;
        else parts.push(fix);
        changed = true;
      }
    }

    const stroke = strokeIdx >= 0 ? T.normalizeColor(propVal(parts[strokeIdx])) : null;
    if (stroke && T.contrastRatio(stroke, bg) < 3.0) {
      parts[strokeIdx] = 'stroke:' + T.ensureContrast(stroke, bg, 3.0);
      changed = true;
    }
    return changed ? parts.join(',') : null;
  }

  // mermaidSource 变换：ctx = { isDark, themeId, forExport }
  function transform(code, ctx) {
    if (typeof code !== 'string' || !/(classDef|style)\s/.test(code)) return code;
    const T = getThemes();
    if (!T) return code;
    const isDark = !!(ctx && ctx.isDark);
    const vars = T.resolve((ctx && ctx.themeId) || 'classic', isDark).themeVariables;
    const bg = vars.background;
    const themeText = vars.primaryTextColor;
    // 保留原换行符：只替换命中且需要修正的行
    return code.split(/(\r?\n)/).map((seg) => {
      const m = LINE_RE.exec(seg);
      if (!m) return seg;
      const fixed = fixProps(m[6], T, themeText, bg);
      if (fixed === null) return seg;
      return m[1] + m[2] + m[3] + m[4] + m[5] + fixed + m[7];
    }).join('');
  }

  const ext = {
    id: 'mermaid-readability-guard',
    nameKey: 'extMermaidGuardName',
    descKey: 'extMermaidGuardDesc',
    defaultOn: true,
    order: 100, // 晚于「按含义配色」
    transforms: { mermaidSource: transform },
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { ext, transform, fixProps, splitProps };
  } else if (root.TMExtensions && typeof root.TMExtensions.register === 'function') {
    root.TMExtensions.register(ext);
  } else {
    (root.__tmExtQueue = root.__tmExtQueue || []).push(ext);
  }
})(typeof window !== 'undefined' ? window : globalThis);
