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
    redux: {
      light: expand({
        bg: LIGHT_BG, text: '#2a1a47', line: '#5b3a99', border: '#764abc',
        p1: '#ebe3f7', p1t: '#3b1f6e', p2: '#e3e8fb', p2t: '#1e2a6b', p3: '#f3e1f0', p3t: '#5b1a52',
        cluster: '#efeaf7', clusterBorder: '#7a62a8', edgeBg: '#ffffff',
        note: '#f6f0ff', noteT: '#2a1a47', noteB: '#764abc', labelBox: '#e7dff3', labelBoxT: '#2a1a47', seqNum: '#ffffff',
        sec1: '#e9e2f5', sec2: '#f4f6fa', task: '#c9b3ea', taskT: '#1f1038', taskActive: '#ddd0f3', taskDone: '#d9d6df', crit: '#f2a7b8',
        grid: '#6b5a8c', today: '#b91c1c', pieT: '#1f1038', pieStroke: '#5b3a99',
        pie: ['#c9b3ea', '#b7c6f5', '#f1b5e0', '#fbc99a', '#a8e0c0', '#f4a7b3', '#f5e29a', '#9fdcf0'],
      }),
      dark: expand({
        bg: DARK_BG, text: '#ece6f7', line: '#b49be0', border: '#a78bda',
        p1: '#3b2670', p1t: '#efe8fb', p2: '#25306e', p2t: '#e3e8fb', p3: '#5a1f52', p3t: '#fbe4f6',
        cluster: '#2b2a45', clusterBorder: '#9a85c8', edgeBg: '#302d48',
        note: '#3d2d63', noteT: '#f3ecff', noteB: '#a78bda', labelBox: '#3a3358', labelBoxT: '#f3ecff', seqNum: '#ffffff',
        sec1: '#2b2a48', sec2: '#202530', task: '#5b34a8', taskT: '#ffffff', taskActive: '#4a2b8a', taskDone: '#55506b', crit: '#a3243f',
        grid: '#8a82a8', today: '#f87171', pieT: '#1a0f33', pieStroke: '#b49be0',
        pie: ['#b69bef', '#8fa6f2', '#f08bd0', '#f5a35e', '#6fd49a', '#f27a8e', '#f0d46a', '#5ccbe8'],
      }),
    },
    vampire: {
      light: expand({
        bg: LIGHT_BG, text: '#282a36', line: '#5a4a8a', border: '#6d3fc0',
        p1: '#ece4fb', p1t: '#2d1b5e', p2: '#fde4f1', p2t: '#5c1038', p3: '#e0f7e8', p3t: '#0f4a2a',
        cluster: '#efe9f8', clusterBorder: '#7a63a8', edgeBg: '#ffffff',
        note: '#fff4d6', noteT: '#3a2a05', noteB: '#a16207', labelBox: '#e8e0f5', labelBoxT: '#282a36', seqNum: '#ffffff',
        sec1: '#ebe4f7', sec2: '#f4f6fa', task: '#cfb8f7', taskT: '#1d1033', taskActive: '#e0d2fb', taskDone: '#d8d6df', crit: '#f7a8c8',
        grid: '#6b6485', today: '#b91c1c', pieT: '#1d1033', pieStroke: '#5a4a8a',
        pie: ['#cfb8f7', '#f7b3d8', '#a8e8bd', '#ffd7a8', '#a8e3f2', '#f7a8a8', '#f3f0a0', '#b8c0f5'],
      }),
      dark: expand({
        bg: DARK_BG, text: '#f8f8f2', line: '#bd93f9', border: '#bd93f9',
        p1: '#44396e', p1t: '#f3ecff', p2: '#6a2a55', p2t: '#ffe6f3', p3: '#1f5a38', p3t: '#e3fbe9',
        cluster: '#2d2f40', clusterBorder: '#9580c8', edgeBg: '#343747',
        note: '#4a4426', noteT: '#fffbe0', noteB: '#d9c85a', labelBox: '#3a3d52', labelBoxT: '#f8f8f2', seqNum: '#ffffff',
        sec1: '#2d2f45', sec2: '#202530', task: '#6d4bb8', taskT: '#ffffff', taskActive: '#5a3fa0', taskDone: '#555a70', crit: '#a82a55',
        grid: '#8a8fa8', today: '#ff79c6', pieT: '#1a1530', pieStroke: '#bd93f9',
        pie: ['#bd93f9', '#ff79c6', '#50fa7b', '#ffb86c', '#8be9fd', '#ff6e6e', '#f1fa8c', '#a4b1ff'],
      }),
    },
    solar: {
      light: expand({
        bg: LIGHT_BG, text: '#073642', line: '#586e75', border: '#1f78b8',
        p1: '#f3e8c0', p1t: '#5b4300', p2: '#d9ecf8', p2t: '#0b3d66', p3: '#eee8d5', p3t: '#073642',
        cluster: '#f4eed9', clusterBorder: '#657b83', edgeBg: '#fdf6e3',
        note: '#fdf6e3', noteT: '#5b4300', noteB: '#b58900', labelBox: '#eee8d5', labelBoxT: '#073642', seqNum: '#ffffff',
        sec1: '#f1ebd6', sec2: '#f4f6fa', task: '#9cc9e8', taskT: '#052b36', taskActive: '#cfe5f3', taskDone: '#dcd8c8', crit: '#f0a79c',
        grid: '#657b83', today: '#c2271f', pieT: '#052b36', pieStroke: '#586e75',
        pie: ['#9cc9e8', '#e8d27a', '#c3d98a', '#f0b38a', '#e9a3b8', '#b4aee6', '#8fd6c8', '#f0a79c'],
      }),
      dark: expand({
        bg: DARK_BG, text: '#eee8d5', line: '#93a1a1', border: '#4da6e0',
        p1: '#0f4a5c', p1t: '#fdf6e3', p2: '#1b4d7a', p2t: '#e0f0fb', p3: '#5c4a05', p3t: '#fff3c4',
        cluster: '#1f3a45', clusterBorder: '#8aa0a0', edgeBg: '#28404a',
        note: '#4f4208', noteT: '#fdf6e3', noteB: '#d4a017', labelBox: '#2b4852', labelBoxT: '#fdf6e3', seqNum: '#ffffff',
        sec1: '#1f3a45', sec2: '#202530', task: '#1f6fa8', taskT: '#ffffff', taskActive: '#17608f', taskDone: '#4f6a70', crit: '#a82b27',
        grid: '#7f9498', today: '#ff7b72', pieT: '#04222b', pieStroke: '#93a1a1',
        pie: ['#4da6e0', '#d9b02f', '#9bc23c', '#e8803c', '#e46a9a', '#8d86e0', '#35c0a8', '#f06a60'],
      }),
    },
    arctic: {
      light: expand({
        bg: LIGHT_BG, text: '#2e3440', line: '#4c566a', border: '#5e81ac',
        p1: '#e1ebf3', p1t: '#2b3a52', p2: '#dff0f2', p2t: '#1f4a52', p3: '#eceff4', p3t: '#2e3440',
        cluster: '#eaeff5', clusterBorder: '#6b7a90', edgeBg: '#ffffff',
        note: '#ebf3e6', noteT: '#2e3440', noteB: '#5a7d4a', labelBox: '#e5e9f0', labelBoxT: '#2e3440', seqNum: '#ffffff',
        sec1: '#e5eaf1', sec2: '#f4f6fa', task: '#a9c8de', taskT: '#1d2430', taskActive: '#cfe0ec', taskDone: '#d8dee9', crit: '#e6a8a8',
        grid: '#66738a', today: '#b3402f', pieT: '#1d2430', pieStroke: '#4c566a',
        pie: ['#a9c8de', '#88c0d0', '#b9d3a0', '#f0d6a0', '#e6b0b0', '#c3b0d6', '#d3e0ea', '#9fd0c4'],
      }),
      dark: expand({
        bg: DARK_BG, text: '#eceff4', line: '#88c0d0', border: '#88c0d0',
        p1: '#3b4a63', p1t: '#eceff4', p2: '#2f5560', p2t: '#e0f4f8', p3: '#434c5e', p3t: '#eceff4',
        cluster: '#2e3648', clusterBorder: '#8fa3bf', edgeBg: '#343c4f',
        note: '#3f4a3a', noteT: '#eceff4', noteB: '#a3be8c', labelBox: '#3b4252', labelBoxT: '#eceff4', seqNum: '#ffffff',
        sec1: '#2b3345', sec2: '#202530', task: '#4c6f9a', taskT: '#ffffff', taskActive: '#3d5c85', taskDone: '#5a6579', crit: '#a34a50',
        grid: '#8090aa', today: '#ff8d8d', pieT: '#1b2230', pieStroke: '#88c0d0',
        pie: ['#88c0d0', '#81a1c1', '#a3be8c', '#ebcb8b', '#d08770', '#b48ead', '#8fbcbb', '#d9818a'],
      }),
    },
    sunset: {
      light: expand({
        bg: LIGHT_BG, text: '#3a1a12', line: '#8a3b2a', border: '#d9480f',
        p1: '#ffe3d0', p1t: '#7a2a05', p2: '#ffe0ea', p2t: '#7a1238', p3: '#fff0c2', p3t: '#6b3a00',
        cluster: '#fbece4', clusterBorder: '#a8573d', edgeBg: '#ffffff',
        note: '#fff3d6', noteT: '#3a1a12', noteB: '#c2410c', labelBox: '#f7e1d6', labelBoxT: '#3a1a12', seqNum: '#ffffff',
        sec1: '#fbe9df', sec2: '#f4f6fa', task: '#ffb48a', taskT: '#2a0f08', taskActive: '#ffd2b8', taskDone: '#e3d6d0', crit: '#f59ab0',
        grid: '#8a5a4a', today: '#a61e1e', pieT: '#2a0f08', pieStroke: '#8a3b2a',
        pie: ['#ffb48a', '#f7a1bd', '#ffd37a', '#f59e7a', '#e9b0d6', '#ffc9a0', '#f5c26b', '#e88fa0'],
      }),
      dark: expand({
        bg: DARK_BG, text: '#fbe9e0', line: '#f0a07c', border: '#ff8a4c',
        p1: '#7a2e0e', p1t: '#ffe9dc', p2: '#7a1d44', p2t: '#ffe6ef', p3: '#6b4a05', p3t: '#fff3cf',
        cluster: '#33282f', clusterBorder: '#c08a78', edgeBg: '#3a2e35',
        note: '#5a3a14', noteT: '#fff3e0', noteB: '#ff9d5c', labelBox: '#4a3038', labelBoxT: '#ffeee6', seqNum: '#ffffff',
        sec1: '#33282f', sec2: '#202530', task: '#b5400f', taskT: '#ffffff', taskActive: '#96330b', taskDone: '#6a5560', crit: '#b01e48',
        grid: '#9a8088', today: '#ff9d8a', pieT: '#2a0f08', pieStroke: '#f0a07c',
        pie: ['#ff9d5c', '#f58fb0', '#ffd05c', '#ff7f6e', '#e49ad0', '#ffb98a', '#f5c84a', '#f07a96'],
      }),
    },
    sakura: {
      light: expand({
        bg: LIGHT_BG, text: '#3a1224', line: '#8a3355', border: '#d6336c',
        p1: '#ffe4ec', p1t: '#7a0f3a', p2: '#fde8f5', p2t: '#6b1a5c', p3: '#f3e8f7', p3t: '#4a1a6b',
        cluster: '#fbeaf0', clusterBorder: '#a8527a', edgeBg: '#ffffff',
        note: '#fff0f5', noteT: '#3a1224', noteB: '#d6336c', labelBox: '#f7dfe8', labelBoxT: '#3a1224', seqNum: '#ffffff',
        sec1: '#fbe6ee', sec2: '#f4f6fa', task: '#f7a8c4', taskT: '#2e0a1a', taskActive: '#fcd0e0', taskDone: '#e6d6dc', crit: '#f28b82',
        grid: '#94607a', today: '#a61e4d', pieT: '#2e0a1a', pieStroke: '#8a3355',
        pie: ['#f7a8c4', '#e3b5f0', '#ffc9d9', '#c9b3f0', '#f9c0a8', '#fbd5e3', '#d8a8e8', '#f2a0b8'],
      }),
      dark: expand({
        bg: DARK_BG, text: '#ffe8f0', line: '#f4a3c0', border: '#f783ac',
        p1: '#7a1f45', p1t: '#ffe6ee', p2: '#5c2060', p2t: '#fbe6ff', p3: '#4a2a72', p3t: '#f3e9ff',
        cluster: '#33283a', clusterBorder: '#c58aa6', edgeBg: '#3a2e42',
        note: '#5a2a44', noteT: '#fff0f5', noteB: '#f783ac', labelBox: '#4a2f42', labelBoxT: '#ffeaf1', seqNum: '#ffffff',
        sec1: '#33283a', sec2: '#202530', task: '#b52a60', taskT: '#ffffff', taskActive: '#962150', taskDone: '#6a5565', crit: '#b3262f',
        grid: '#9a8094', today: '#ff8fa3', pieT: '#2e0a1a', pieStroke: '#f4a3c0',
        pie: ['#f783ac', '#e599f7', '#ffa8c5', '#b197fc', '#ffb199', '#fcc2d7', '#da77f2', '#ff8787'],
      }),
    },
    terminal: {
      light: expand({
        bg: LIGHT_BG, text: '#3b2600', line: '#7a4f00', border: '#8a5a00',
        p1: '#fbe8bd', p1t: '#3b2600', p2: '#f5deaa', p2t: '#3b2600', p3: '#f0e6cc', p3t: '#3b2600',
        cluster: '#f7efd8', clusterBorder: '#8a6a2a', edgeBg: '#fff8e6',
        note: '#fff3cc', noteT: '#3b2600', noteB: '#8a5a00', labelBox: '#efe2bd', labelBoxT: '#3b2600', seqNum: '#ffffff',
        sec1: '#f5ecd0', sec2: '#f4f6fa', task: '#f0c96a', taskT: '#2a1a00', taskActive: '#f8e0a0', taskDone: '#ddd3b8', crit: '#e8a07a',
        grid: '#7a6a40', today: '#a61e1e', pieT: '#2a1a00', pieStroke: '#7a4f00',
        pie: ['#f0c96a', '#e8a96a', '#d9c58a', '#f2b880', '#e6d9a8', '#d8b05a', '#f5d98a', '#c9a860'],
      }),
      dark: expand({
        bg: DARK_BG, text: '#ffb000', line: '#ffb000', border: '#ffb000',
        p1: '#1a1200', p1t: '#ffb000', p2: '#2a1d00', p2t: '#ffc640', p3: '#141000', p3t: '#ffd270',
        cluster: '#14100a', clusterBorder: '#cc8c00', edgeBg: '#0a0800',
        note: '#2a2000', noteT: '#ffc640', noteB: '#ffb000', labelBox: '#0a0800', labelBoxT: '#ffb000', seqNum: '#ffffff',
        sec1: '#14100a', sec2: '#1a1608', task: '#e09a00', taskT: '#120a00', taskActive: '#ffc640', taskDone: '#b89040', crit: '#ff8a50',
        grid: '#b08a30', today: '#ff6a3d', pieT: '#120a00', pieStroke: '#ffb000',
        pie: ['#ffb000', '#ffc640', '#e09a00', '#ffd98a', '#cc8c00', '#ffe0a0', '#f0a830', '#b87a00'],
      }),
    },
    lavender: {
      light: expand({
        bg: LIGHT_BG, text: '#2b1f4a', line: '#5b4a99', border: '#7950f2',
        p1: '#e5dbff', p1t: '#3b1f8a', p2: '#f0e8ff', p2t: '#4a2a8a', p3: '#dbe4ff', p3t: '#1e2f7a',
        cluster: '#efe9fb', clusterBorder: '#7d6cb8', edgeBg: '#ffffff',
        note: '#f3edff', noteT: '#2b1f4a', noteB: '#7950f2', labelBox: '#e3dbf7', labelBoxT: '#2b1f4a', seqNum: '#ffffff',
        sec1: '#ebe5fa', sec2: '#f4f6fa', task: '#c5b3fa', taskT: '#1f1040', taskActive: '#ddd0fc', taskDone: '#dcd9e6', crit: '#f5a3c0',
        grid: '#75699e', today: '#b91c1c', pieT: '#1f1040', pieStroke: '#5b4a99',
        pie: ['#c5b3fa', '#b2c2fa', '#f0b8e8', '#a8e0d0', '#fcd6a8', '#d8c5fa', '#a8d4f5', '#f5b8c8'],
      }),
      dark: expand({
        bg: DARK_BG, text: '#efe9ff', line: '#b8a4f5', border: '#9775fa',
        p1: '#43308a', p1t: '#ede5ff', p2: '#5a3a9a', p2t: '#f3ecff', p3: '#2b3d8a', p3t: '#e3eaff',
        cluster: '#2c2a48', clusterBorder: '#9a8bd0', edgeBg: '#322f4d',
        note: '#3f3470', noteT: '#f3edff', noteB: '#9775fa', labelBox: '#3a3560', labelBoxT: '#f3edff', seqNum: '#ffffff',
        sec1: '#2c2a48', sec2: '#202530', task: '#6741d9', taskT: '#ffffff', taskActive: '#5232b8', taskDone: '#565280', crit: '#ad2a55',
        grid: '#8a86ab', today: '#ff8fa3', pieT: '#1a1038', pieStroke: '#b8a4f5',
        pie: ['#b197fc', '#91a7ff', '#f5a0e0', '#63e6be', '#ffc078', '#d0bfff', '#74c0fc', '#faa2c1'],
      }),
    },
  };

  const IDS = ['classic', 'neutral', 'forest', 'ocean', 'high-contrast',
    'redux', 'vampire', 'solar', 'arctic', 'sunset', 'sakura', 'terminal', 'lavender'];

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

  // ---- Color helpers shared by the built-in mermaid extensions (meaning colors, readability guard) ----
  const NAMED = {
    white: '#ffffff', black: '#000000', red: '#ff0000', green: '#008000', blue: '#0000ff',
    yellow: '#ffff00', gray: '#808080', grey: '#808080', orange: '#ffa500', purple: '#800080', pink: '#ffc0cb',
  };

  // '#rgb' | '#rrggbb' | basic CSS name -> '#rrggbb'; anything else (rgb(), alpha hex, none ...) -> null
  function normalizeColor(c) {
    if (typeof c !== 'string') return null;
    const s = c.trim().toLowerCase();
    if (NAMED[s]) return NAMED[s];
    let m = /^#([0-9a-f]{3})$/.exec(s);
    if (m) return '#' + m[1].split('').map((x) => x + x).join('');
    m = /^#([0-9a-f]{6})$/.exec(s);
    return m ? '#' + m[1] : null;
  }

  function _toHsl(hex) {
    const h = hex.replace('#', '');
    const r = parseInt(h.slice(0, 2), 16) / 255, g = parseInt(h.slice(2, 4), 16) / 255, b = parseInt(h.slice(4, 6), 16) / 255;
    const max = Math.max(r, g, b), min = Math.min(r, g, b), l = (max + min) / 2;
    const d = max - min;
    let hh = 0, ss = 0;
    if (d > 0) {
      ss = d / (1 - Math.abs(2 * l - 1));
      if (max === r) hh = ((g - b) / d) % 6;
      else if (max === g) hh = (b - r) / d + 2;
      else hh = (r - g) / d + 4;
      hh *= 60; if (hh < 0) hh += 360;
    }
    return [hh, ss, l];
  }
  function _fromHsl(h, s, l) {
    const c = (1 - Math.abs(2 * l - 1)) * s, x = c * (1 - Math.abs(((h / 60) % 2) - 1)), m = l - c / 2;
    let r = 0, g = 0, b = 0;
    if (h < 60) { r = c; g = x; } else if (h < 120) { r = x; g = c; } else if (h < 180) { g = c; b = x; }
    else if (h < 240) { g = x; b = c; } else if (h < 300) { r = x; b = c; } else { r = c; b = x; }
    const to = (v) => ('0' + Math.round(Math.max(0, Math.min(1, v + m)) * 255).toString(16)).slice(-2);
    return '#' + to(r) + to(g) + to(b);
  }

  // Shift lightness (hue and saturation kept) until fg reaches `min` contrast against bg.
  // Moves away from bg's lightness first; if that cannot reach min, tries the other direction.
  function ensureContrast(fg, bg, min) {
    const f = normalizeColor(fg), b = normalizeColor(bg);
    if (!f || !b) return fg;
    if (contrastRatio(f, b) >= min) return f;
    const [h, s, l] = _toHsl(f);
    const bgLight = _lum(b) > 0.18;
    for (const dir of bgLight ? [-1, 1] : [1, -1]) {
      for (let i = 1; i <= 50; i++) {
        const nl = l + dir * i * 0.02;
        if (nl < 0 || nl > 1) break;
        const cand = _fromHsl(h, s, nl);
        if (contrastRatio(cand, b) >= min) return cand;
      }
    }
    return contrastRatio('#000000', b) >= contrastRatio('#ffffff', b) ? '#000000' : '#ffffff';
  }

  // '#111827' or '#ffffff', whichever reads better on bg
  function bestText(bg) {
    return contrastRatio('#111827', bg) >= contrastRatio('#ffffff', bg) ? '#111827' : '#ffffff';
  }

  // Linear blend of two #rrggbb colors (t = share of b)
  function mix(a, b, t) {
    const pa = a.replace('#', ''), pb = b.replace('#', '');
    let out = '#';
    for (let i = 0; i < 6; i += 2) {
      const v = Math.round(parseInt(pa.slice(i, i + 2), 16) * (1 - t) + parseInt(pb.slice(i, i + 2), 16) * t);
      out += ('0' + v.toString(16)).slice(-2);
    }
    return out;
  }

  const api = { list, resolve, initOptions, contrastRatio, audit, swatches, normalizeColor, ensureContrast, bestText, mix };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.TMMermaidThemes = api;
})(typeof window !== 'undefined' ? window : globalThis);
