// Mermaid color themes (WCAG AA). Pure data + helpers, no DOM.
// Each theme has a light (paper-safe, used by exports) and a dark variant, expressed as
// themeVariables for Mermaid's `base` theme. Colors are 6-digit hex so contrast is computable.
// Audit backgrounds are the worst case of the app's preview backgrounds per mode:
//   light #f4f6fa (the app's light previews range from #ffffff to #f4f6fa), dark #202530.
(function (root) {
  'use strict';

  const LIGHT_BG = '#f4f6fa';
  const DARK_BG = '#202530';

  // Expand a compact palette into the full themeVariables set.
  function expand(p) {
    const v = {
      background: p.bg,
      primaryColor: p.p1, primaryTextColor: p.p1t, primaryBorderColor: p.border,
      secondaryColor: p.p2, secondaryTextColor: p.p2t, secondaryBorderColor: p.border,
      tertiaryColor: p.p3, tertiaryTextColor: p.p3t, tertiaryBorderColor: p.border,
      lineColor: p.line, textColor: p.text, mainBkg: p.p1, nodeBorder: p.border,
      clusterBkg: p.cluster, clusterBorder: p.clusterBorder, titleColor: p.text,
      edgeLabelBackground: p.edgeBg,
      noteBkgColor: p.note, noteTextColor: p.noteT, noteBorderColor: p.noteB,
      actorBkg: p.p1, actorBorder: p.border, actorTextColor: p.p1t, actorLineColor: p.line,
      signalColor: p.line, signalTextColor: p.text,
      labelBoxBkgColor: p.labelBox, labelBoxBorderColor: p.border, labelTextColor: p.labelBoxT,
      loopTextColor: p.text, sequenceNumberColor: p.seqNum,
      sectionBkgColor: p.sec1, altSectionBkgColor: p.sec2,
      taskBkgColor: p.task, taskBorderColor: p.border, taskTextColor: p.taskT,
      taskTextOutsideColor: p.text, activeTaskBkgColor: p.taskActive, activeTaskBorderColor: p.border,
      doneTaskBkgColor: p.taskDone, doneTaskBorderColor: p.border, critBkgColor: p.crit, critBorderColor: p.border,
      gridColor: p.grid, todayLineColor: p.today,
      pieSectionTextColor: p.pieT, pieTitleTextColor: p.text, pieStrokeColor: p.pieStroke,
      pieOuterStrokeColor: p.pieStroke, pieLegendTextColor: p.text,
      labelColor: p.text, altBackground: p.cluster, classText: p.p1t,
    };
    p.pie.forEach((c, i) => { v['pie' + (i + 1)] = c; });
    return v;
  }

  const THEMES = {
    classic: {
      light: expand({
        bg: LIGHT_BG, text: '#1f2937', line: '#4b5563', border: '#2563eb',
        p1: '#dbeafe', p1t: '#1e3a8a', p2: '#e0e7ff', p2t: '#312e81', p3: '#fef3c7', p3t: '#78350f',
        cluster: '#eef2f7', clusterBorder: '#64748b', edgeBg: '#ffffff',
        note: '#fff7c2', noteT: '#422006', noteB: '#b45309', labelBox: '#e5e7eb', labelBoxT: '#111827', seqNum: '#ffffff',
        sec1: '#e8eefc', sec2: '#f4f6fa', task: '#93c5fd', taskT: '#111827', taskActive: '#bfdbfe', taskDone: '#d1d5db', crit: '#fca5a5',
        grid: '#6b7280', today: '#b91c1c', pieT: '#111827', pieStroke: '#4b5563',
        pie: ['#93c5fd', '#a5b4fc', '#f9a8d4', '#fdba74', '#86efac', '#fca5a5', '#fde68a', '#67e8f9'],
      }),
      dark: expand({
        bg: DARK_BG, text: '#e5e7eb', line: '#9ca3af', border: '#60a5fa',
        p1: '#1e3a8a', p1t: '#dbeafe', p2: '#3730a3', p2t: '#e0e7ff', p3: '#78350f', p3t: '#fef3c7',
        cluster: '#2a3040', clusterBorder: '#94a3b8', edgeBg: '#2d3340',
        note: '#4a3b0a', noteT: '#fef3c7', noteB: '#d97706', labelBox: '#374151', labelBoxT: '#f9fafb', seqNum: '#ffffff',
        sec1: '#2a3350', sec2: '#202530', task: '#1d4ed8', taskT: '#ffffff', taskActive: '#2563eb', taskDone: '#4b5563', crit: '#b91c1c',
        grid: '#7b8494', today: '#f87171', pieT: '#0f172a', pieStroke: '#9ca3af',
        pie: ['#60a5fa', '#a78bfa', '#f472b6', '#fb923c', '#4ade80', '#f87171', '#facc15', '#22d3ee'],
      }),
    },
    neutral: {
      light: expand({
        bg: LIGHT_BG, text: '#1f2937', line: '#4b5563', border: '#4b5563',
        p1: '#eceff3', p1t: '#111827', p2: '#e2e6ec', p2t: '#111827', p3: '#f7f7f5', p3t: '#1f2937',
        cluster: '#eef0f3', clusterBorder: '#6b7280', edgeBg: '#ffffff',
        note: '#f5f5dc', noteT: '#292524', noteB: '#78716c', labelBox: '#e5e7eb', labelBoxT: '#111827', seqNum: '#ffffff',
        sec1: '#e7eaef', sec2: '#f4f6fa', task: '#cbd5e1', taskT: '#111827', taskActive: '#dbe2ea', taskDone: '#e5e7eb', crit: '#d6b4b4',
        grid: '#6b7280', today: '#b91c1c', pieT: '#111827', pieStroke: '#4b5563',
        pie: ['#cbd5e1', '#d4d4d8', '#e7e5e4', '#bfc8d4', '#d1d5db', '#c7ccd4', '#e2e8f0', '#b8c0cc'],
      }),
      dark: expand({
        bg: DARK_BG, text: '#e5e7eb', line: '#a1a1aa', border: '#a1a1aa',
        p1: '#374151', p1t: '#f3f4f6', p2: '#3f3f46', p2t: '#f4f4f5', p3: '#44403c', p3t: '#f5f5f4',
        cluster: '#2a2f3a', clusterBorder: '#9ca3af', edgeBg: '#2d3340',
        note: '#3f3b2e', noteT: '#f5f5f4', noteB: '#a8a29e', labelBox: '#3f3f46', labelBoxT: '#f4f4f5', seqNum: '#ffffff',
        sec1: '#2b303b', sec2: '#202530', task: '#52525b', taskT: '#ffffff', taskActive: '#3f3f46', taskDone: '#6b7280', crit: '#991b1b',
        grid: '#7b8494', today: '#f87171', pieT: '#0f172a', pieStroke: '#a1a1aa',
        pie: ['#94a3b8', '#a1a1aa', '#a8a29e', '#9ca3af', '#cbd5e1', '#b4bcc8', '#8b95a5', '#d4d4d8'],
      }),
    },
    forest: {
      light: expand({
        bg: LIGHT_BG, text: '#14291c', line: '#3f5f47', border: '#2f7d4a',
        p1: '#dcf2e2', p1t: '#14532d', p2: '#e8f1cf', p2t: '#365314', p3: '#fdecc8', p3t: '#7c2d12',
        cluster: '#eaf3ec', clusterBorder: '#4d7c5b', edgeBg: '#ffffff',
        note: '#fdf6c3', noteT: '#3f2d06', noteB: '#a16207', labelBox: '#dfeadf', labelBoxT: '#14291c', seqNum: '#ffffff',
        sec1: '#e3f0e6', sec2: '#f4f6fa', task: '#86efac', taskT: '#0f2418', taskActive: '#bbf7d0', taskDone: '#d4d9d3', crit: '#fdba74',
        grid: '#5f7a66', today: '#b91c1c', pieT: '#0f2418', pieStroke: '#3f5f47',
        pie: ['#86efac', '#bef264', '#fde68a', '#fdba74', '#6ee7b7', '#a7f3d0', '#d9f99d', '#fcd34d'],
      }),
      dark: expand({
        bg: DARK_BG, text: '#dcefe0', line: '#8fb79a', border: '#4ade80',
        p1: '#14532d', p1t: '#dcfce7', p2: '#365314', p2t: '#ecfccb', p3: '#713f12', p3t: '#fef3c7',
        cluster: '#243229', clusterBorder: '#86a891', edgeBg: '#2a3a30',
        note: '#4a3f10', noteT: '#fef9c3', noteB: '#ca8a04', labelBox: '#2f4636', labelBoxT: '#ecfdf3', seqNum: '#ffffff',
        sec1: '#27382d', sec2: '#202530', task: '#15803d', taskT: '#ffffff', taskActive: '#166534', taskDone: '#4b5f52', crit: '#b45309',
        grid: '#7d9585', today: '#fb923c', pieT: '#0b1a10', pieStroke: '#8fb79a',
        pie: ['#4ade80', '#a3e635', '#facc15', '#fb923c', '#34d399', '#86efac', '#bef264', '#fbbf24'],
      }),
    },
    ocean: {
      light: expand({
        bg: LIGHT_BG, text: '#0c2233', line: '#2f5d7c', border: '#0e7490',
        p1: '#d4f1f7', p1t: '#0c4a5e', p2: '#dbeafe', p2t: '#1e3a8a', p3: '#e0f2f1', p3t: '#134e4a',
        cluster: '#e8f2f6', clusterBorder: '#4a7c93', edgeBg: '#ffffff',
        note: '#e6f6fb', noteT: '#0c2233', noteB: '#0369a1', labelBox: '#d9e8ee', labelBoxT: '#0c2233', seqNum: '#ffffff',
        sec1: '#e1eff5', sec2: '#f4f6fa', task: '#7dd3fc', taskT: '#0c2233', taskActive: '#bae6fd', taskDone: '#d3dde3', crit: '#fda4af',
        grid: '#5b7f93', today: '#be123c', pieT: '#0c2233', pieStroke: '#2f5d7c',
        pie: ['#7dd3fc', '#67e8f9', '#a5b4fc', '#5eead4', '#bae6fd', '#99f6e4', '#c7d2fe', '#a5f3fc'],
      }),
      dark: expand({
        bg: DARK_BG, text: '#dbeef7', line: '#8fbbd1', border: '#22d3ee',
        p1: '#0e4a5f', p1t: '#cffafe', p2: '#1e3a8a', p2t: '#dbeafe', p3: '#134e4a', p3t: '#ccfbf1',
        cluster: '#223445', clusterBorder: '#7fa8bd', edgeBg: '#2a3a4a',
        note: '#0f3b4f', noteT: '#e0f7ff', noteB: '#38bdf8', labelBox: '#2b4558', labelBoxT: '#ecfbff', seqNum: '#ffffff',
        sec1: '#243a4d', sec2: '#202530', task: '#0e7490', taskT: '#ffffff', taskActive: '#155e75', taskDone: '#4a6272', crit: '#be123c',
        grid: '#7c97a8', today: '#fda4af', pieT: '#06202c', pieStroke: '#8fbbd1',
        pie: ['#38bdf8', '#22d3ee', '#818cf8', '#2dd4bf', '#7dd3fc', '#5eead4', '#a5b4fc', '#67e8f9'],
      }),
    },
    'high-contrast': {
      light: expand({
        bg: LIGHT_BG, text: '#000000', line: '#000000', border: '#000000',
        p1: '#ffffff', p1t: '#000000', p2: '#ffffcc', p2t: '#000000', p3: '#ccf0ff', p3t: '#000000',
        cluster: '#ffffff', clusterBorder: '#000000', edgeBg: '#ffffff',
        note: '#ffff99', noteT: '#000000', noteB: '#000000', labelBox: '#ffffff', labelBoxT: '#000000', seqNum: '#ffffff',
        sec1: '#ffffff', sec2: '#eeeeee', task: '#99ccff', taskT: '#000000', taskActive: '#ffff99', taskDone: '#cccccc', crit: '#ff9999',
        grid: '#595959', today: '#cc0000', pieT: '#000000', pieStroke: '#000000',
        pie: ['#99ccff', '#ffff66', '#ff9999', '#99ff99', '#ffcc99', '#cc99ff', '#66ffff', '#ffffff'],
      }),
      dark: expand({
        bg: DARK_BG, text: '#ffffff', line: '#ffffff', border: '#ffffff',
        p1: '#000000', p1t: '#ffffff', p2: '#1a1a00', p2t: '#ffff66', p3: '#00263a', p3t: '#99e0ff',
        cluster: '#000000', clusterBorder: '#ffffff', edgeBg: '#000000',
        note: '#333300', noteT: '#ffffff', noteB: '#ffff00', labelBox: '#000000', labelBoxT: '#ffffff', seqNum: '#ffffff',
        sec1: '#000000', sec2: '#111111', task: '#0044aa', taskT: '#ffffff', taskActive: '#006600', taskDone: '#595959', crit: '#aa0000',
        grid: '#bfbfbf', today: '#ff6666', pieT: '#000000', pieStroke: '#ffffff',
        pie: ['#66b3ff', '#ffff66', '#ff8080', '#80ff80', '#ffb366', '#d1a3ff', '#66ffff', '#ffffff'],
      }),
    },
  };

  const IDS = ['classic', 'neutral', 'forest', 'ocean', 'high-contrast'];

  function list() { return IDS.slice(); }

  function _entry(id, isDark) {
    const t = THEMES[id] || THEMES.classic;
    return isDark ? t.dark : t.light;
  }

  function resolve(id, isDark) {
    return { theme: 'base', themeVariables: Object.assign({}, _entry(id, isDark)) };
  }

  // Options object to spread into mermaid.initialize; extra.themeVariables is merged on top.
  function initOptions(id, isDark, extra) {
    const r = resolve(id, isDark);
    const out = Object.assign({}, extra || {});
    out.theme = r.theme;
    out.themeVariables = Object.assign({}, r.themeVariables, (extra && extra.themeVariables) || {});
    return out;
  }

  function _lin(c) { c /= 255; return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); }
  function _lum(hex) {
    const h = String(hex).replace('#', '');
    const r = parseInt(h.slice(0, 2), 16), g = parseInt(h.slice(2, 4), 16), b = parseInt(h.slice(4, 6), 16);
    return 0.2126 * _lin(r) + 0.7152 * _lin(g) + 0.0722 * _lin(b);
  }
  // WCAG 2.x contrast ratio
  function contrastRatio(a, b) {
    const la = _lum(a), lb = _lum(b);
    return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
  }

  // [fgKey, bgKey] pairs; 'text' pairs need 4.5, 'ui' pairs need 3.0 (WCAG 1.4.11)
  const TEXT_PAIRS = [
    ['primaryTextColor', 'primaryColor'], ['secondaryTextColor', 'secondaryColor'], ['tertiaryTextColor', 'tertiaryColor'],
    ['textColor', 'background'], ['titleColor', 'background'], ['labelColor', 'background'],
    ['classText', 'mainBkg'], ['textColor', 'edgeLabelBackground'], ['noteTextColor', 'noteBkgColor'],
    ['actorTextColor', 'actorBkg'], ['signalTextColor', 'background'], ['labelTextColor', 'labelBoxBkgColor'],
    ['loopTextColor', 'background'], ['taskTextColor', 'taskBkgColor'], ['taskTextColor', 'activeTaskBkgColor'],
    ['taskTextColor', 'doneTaskBkgColor'], ['taskTextColor', 'critBkgColor'], ['taskTextOutsideColor', 'background'],
    ['pieTitleTextColor', 'background'],
  ];
  for (let i = 1; i <= 8; i++) TEXT_PAIRS.push(['pieSectionTextColor', 'pie' + i]);
  const UI_PAIRS = [
    ['lineColor', 'background'], ['signalColor', 'background'], ['primaryBorderColor', 'background'],
    ['nodeBorder', 'background'], ['clusterBorder', 'background'], ['actorBorder', 'background'],
    ['actorLineColor', 'background'], ['gridColor', 'background'], ['todayLineColor', 'background'],
  ];

  function audit(id, isDark) {
    const v = _entry(id, isDark);
    const out = [];
    const add = (pairs, min) => pairs.forEach(([f, b]) => {
      const ratio = contrastRatio(v[f], v[b]);
      out.push({ pair: f + '/' + b, fg: v[f], bg: v[b], ratio, min, ok: ratio >= min });
    });
    add(TEXT_PAIRS, 4.5);
    add(UI_PAIRS, 3.0);
    return out;
  }

  // A few representative colors for the picker preview
  function swatches(id, isDark) {
    const v = _entry(id, isDark);
    return [v.primaryColor, v.secondaryColor, v.tertiaryColor, v.primaryBorderColor];
  }

  const api = { list, resolve, initOptions, contrastRatio, audit, swatches };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.TMMermaidThemes = api;
})(typeof window !== 'undefined' ? window : globalThis);
