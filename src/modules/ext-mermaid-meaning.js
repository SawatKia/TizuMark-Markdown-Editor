// 内置扩展「Mermaid 按含义配色」：给没有自定义样式的流程图（graph / flowchart）按含义上色。
//   - 有 subgraph：每个分组一种色相（8 色色盲友好调色板，嵌套取最内层），分组框淡底 + 同色边框；
//   - 无 subgraph：按节点形状区分角色（任务 / 判断 / 起止 / 数据 / 备注 / 其他），跨图固定同色。
// 只改传给 mermaid 的文本（render-time），原文不动；图里已写 style / classDef / class / ::: / %%{init 则完全不介入。
// 浅色（含所有导出）：浅色填充 + 同色深描边 + #111827 文字；深色：深色填充 + 同色浅描边 + #f3f4f6 文字。
// 约束：文字/填充 ≥ 4.5:1，描边/页面背景 ≥ 3:1（按所选 Mermaid 主题的 background 实时校正）。
// 不导出全局：通过 TMExtensions.register 注册（本文件可能先于 extensions.js 加载，故先入队）。
(function (root) {
  'use strict';

  // 色相顺序：蓝、橙、青绿、紫、绿、红、金、灰（相邻色相族明显不同）
  // lf/ls = 浅色模式 填充/描边；df/ds = 深色模式 填充/描边
  const HUES = [
    { name: 'blue', lf: '#bfdbfe', ls: '#1d4ed8', df: '#1e3a8a', ds: '#60a5fa' },
    { name: 'orange', lf: '#fed7aa', ls: '#c2410c', df: '#7c2d12', ds: '#fb923c' },
    { name: 'teal', lf: '#99f6e4', ls: '#0f766e', df: '#134e4a', ds: '#2dd4bf' },
    { name: 'purple', lf: '#e9d5ff', ls: '#7e22ce', df: '#581c87', ds: '#c084fc' },
    { name: 'green', lf: '#bbf7d0', ls: '#15803d', df: '#14532d', ds: '#4ade80' },
    { name: 'red', lf: '#fecdd3', ls: '#be123c', df: '#881337', ds: '#fb7185' },
    { name: 'gold', lf: '#fde68a', ls: '#8a6d00', df: '#5c4700', ds: '#facc15' },
    { name: 'gray', lf: '#d1d5db', ls: '#4b5563', df: '#374151', ds: '#9ca3af' },
  ];

  // 角色 → 色相下标（固定映射，所有图一致）
  const ROLE_HUE = { task: 0, decision: 1, note: 2, data: 3, terminal: 4, neutral: 7 };
  const ROLE_ORDER = ['terminal', 'task', 'decision', 'data', 'note', 'neutral'];

  const LIGHT_TEXT = '#111827';
  const DARK_TEXT = '#f3f4f6';

  function getThemes() {
    if (root.TMMermaidThemes) return root.TMMermaidThemes;
    try { if (typeof require === 'function') return require('./mermaid-themes.js'); } catch (_) { /* optional */ }
    return null;
  }

  // 一种色相在当前主题/明暗下的最终颜色：{ fill, stroke, text, clusterFill }
  function paint(hue, isDark, bg, T) {
    const h = HUES[hue % HUES.length];
    const fill = isDark ? h.df : h.lf;
    let text = isDark ? DARK_TEXT : LIGHT_TEXT;
    if (T.contrastRatio(text, fill) < 4.5) text = T.bestText(fill);
    const stroke = T.ensureContrast(isDark ? h.ds : h.ls, bg, 3.0);
    const clusterFill = isDark ? T.mix(bg, h.ds, 0.16) : T.mix('#ffffff', h.ls, 0.1);
    return { fill, stroke, text, clusterFill };
  }

  function hasStyling(code) {
    return /^\s*(style|classDef|class|linkStyle)\s/m.test(code) || /:::/.test(code) || /%%\{/.test(code);
  }

  const SKIP_LINE = /^(style|classDef|class|linkStyle|click|direction|accTitle|accDescr|title)\b/;

  // 判定节点形状开括号对应的角色，并返回 [role, 开括号长度]；无形状返回 null
  function openerAt(line, j) {
    const s3 = line.substr(j, 3);
    const s2 = line.substr(j, 2);
    if (s3 === '(((') return ['terminal', 3];
    if (s2 === '((' || s2 === '([') return ['terminal', 2];
    if (s2 === '[(') return ['data', 2];
    if (s2 === '[[' || s2 === '[/' || s2 === '[\\') return ['task', 2];
    if (s2 === '{{') return ['decision', 2];
    const c = line[j];
    if (c === '{') return ['decision', 1];
    if (c === '[') return ['task', 1];
    if (c === '(') return ['neutral', 1];
    if (c === '>') return ['note', 1];
    return null;
  }

  // 从 j（开括号起点）跳到整个标签结束之后；引号内的括号忽略
  function skipLabel(line, j, isNote) {
    let depth = 0;
    let inQuote = false;
    for (let i = j; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') { inQuote = !inQuote; continue; }
      if (inQuote) continue;
      if (isNote) { if (ch === ']') return i + 1; continue; }
      if (ch === '[' || ch === '(' || ch === '{') depth++;
      else if (ch === ']' || ch === ')' || ch === '}') { depth--; if (depth <= 0) return i + 1; }
    }
    return line.length;
  }

  // 一条语句中出现的节点，按出现顺序：[{ id, role|null }]
  function scanNodes(rawLine) {
    const line = rawLine
      .replace(/--\s+[^-].*?\s+(?:-->|---|--[xo])/g, ' --> ')
      .replace(/==\s+[^=].*?\s+(?:==>|===)/g, ' ==> ')
      .replace(/-\.\s+[^.].*?\s+\.->/g, ' -.-> ');
    const out = [];
    let i = 0;
    while (i < line.length) {
      const ch = line[i];
      if (ch === '"') { const e = line.indexOf('"', i + 1); i = e < 0 ? line.length : e + 1; continue; }
      if (ch === '|') { const e = line.indexOf('|', i + 1); i = e < 0 ? line.length : e + 1; continue; }
      if (/[A-Za-z_]/.test(ch) && (i === 0 || !/\w/.test(line[i - 1]))) {
        let j = i;
        while (j < line.length && /\w/.test(line[j])) j++;
        const id = line.slice(i, j);
        const prev = i > 0 ? line[i - 1] : '';
        if (id.length === 1 && /[xo]/.test(id) && /[-=.]/.test(prev)) { i = j; continue; } // --o / --x 箭头端点
        const op = openerAt(line, j);
        let role = null;
        if (op) {
          role = op[0];
          j = skipLabel(line, j, op[0] === 'note');
        }
        out.push({ id, role });
        i = j;
        continue;
      }
      i++;
    }
    return out;
  }

  // 解析流程图：{ subgraphs: [{ id, parent, nodes: [] }], nodes: Map(id -> { role, sg }) }
  function parseFlowchart(text) {
    const lines = text.split(/\r?\n/).map((l) => l.replace(/%%.*$/, '').trim());
    const sgIds = new Set();
    for (const l of lines) {
      const m = /^subgraph\s+([A-Za-z_]\w*)\s*(?:\[.*\])?\s*$/.exec(l);
      if (m) sgIds.add(m[1]);
    }
    const subgraphs = [];
    const stack = [];
    const nodes = new Map();
    let headerSeen = false;
    for (const l of lines) {
      if (!l) continue;
      if (!headerSeen) { headerSeen = true; continue; }
      if (/^subgraph\b/.test(l)) {
        const m = /^subgraph\s+([A-Za-z_]\w*)\s*(?:\[.*\])?\s*$/.exec(l);
        subgraphs.push({ id: m ? m[1] : null, parent: stack.length ? stack[stack.length - 1] : -1 });
        stack.push(subgraphs.length - 1);
        continue;
      }
      if (/^end$/i.test(l)) { stack.pop(); continue; }
      if (SKIP_LINE.test(l)) continue;
      for (const n of scanNodes(l)) {
        if (sgIds.has(n.id)) continue;
        let rec = nodes.get(n.id);
        if (!rec) { rec = { role: null, sg: stack.length ? stack[stack.length - 1] : -1 }; nodes.set(n.id, rec); }
        if (!rec.role && n.role) rec.role = n.role;
      }
    }
    return { subgraphs, nodes };
  }

  function classDefLine(name, p) {
    return 'classDef ' + name + ' fill:' + p.fill + ',stroke:' + p.stroke + ',stroke-width:1.5px,color:' + p.text;
  }

  // mermaidSource 变换：ctx = { isDark, themeId, forExport }
  function transform(code, ctx) {
    if (typeof code !== 'string') return code;
    const first = code.split(/\r?\n/).find((l) => l.trim() && !/^\s*%%/.test(l));
    if (!first || !/^\s*(graph|flowchart)\b/i.test(first)) return code;
    if (hasStyling(code)) return code;
    const T = getThemes();
    if (!T) return code;
    const isDark = !!(ctx && ctx.isDark);
    const themeId = (ctx && ctx.themeId) || 'classic';
    const bg = T.resolve(themeId, isDark).themeVariables.background;
    const { subgraphs, nodes } = parseFlowchart(code);
    if (nodes.size === 0) return code;

    const lines = [];
    if (subgraphs.length > 0) {
      const groups = new Map(); // sg index (or -1) -> ids
      for (const [id, rec] of nodes) {
        if (!groups.has(rec.sg)) groups.set(rec.sg, []);
        groups.get(rec.sg).push(id);
      }
      const neutral = groups.get(-1);
      if (neutral) {
        lines.push(classDefLine('tmNeutral', paint(ROLE_HUE.neutral, isDark, bg, T)));
        lines.push('class ' + neutral.join(',') + ' tmNeutral');
      }
      subgraphs.forEach((sg, idx) => {
        const p = paint(idx, isDark, bg, T);
        const ids = groups.get(idx);
        if (ids) {
          lines.push(classDefLine('tmg' + idx, p));
          lines.push('class ' + ids.join(',') + ' tmg' + idx);
        }
        if (sg.id) lines.push('style ' + sg.id + ' fill:' + p.clusterFill + ',stroke:' + p.stroke + ',stroke-width:1.5px');
      });
    } else {
      const byRole = new Map();
      for (const [id, rec] of nodes) {
        const role = rec.role && ROLE_HUE[rec.role] !== undefined ? rec.role : 'neutral';
        if (!byRole.has(role)) byRole.set(role, []);
        byRole.get(role).push(id);
      }
      for (const role of ROLE_ORDER) {
        const ids = byRole.get(role);
        if (!ids) continue;
        const cls = 'tmr' + role[0].toUpperCase() + role.slice(1);
        lines.push(classDefLine(cls, paint(ROLE_HUE[role], isDark, bg, T)));
        lines.push('class ' + ids.join(',') + ' ' + cls);
      }
    }
    return code.replace(/\s+$/, '') + '\n' + lines.map((l) => '    ' + l).join('\n') + '\n';
  }

  const ext = {
    id: 'mermaid-meaning-colors',
    nameKey: 'extMermaidMeaningName',
    descKey: 'extMermaidMeaningDesc',
    defaultOn: true,
    transforms: { mermaidSource: transform },
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { ext, transform, parseFlowchart, scanNodes, paint, HUES, ROLE_HUE };
  } else if (root.TMExtensions && typeof root.TMExtensions.register === 'function') {
    root.TMExtensions.register(ext);
  } else {
    (root.__tmExtQueue = root.__tmExtQueue || []).push(ext);
  }
})(typeof window !== 'undefined' ? window : globalThis);
