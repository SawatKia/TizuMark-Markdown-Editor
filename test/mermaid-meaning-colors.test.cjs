// 扩展「Mermaid 按含义配色」：分组色 / 角色色 / 对比度 / 不介入条件 / 旧开关迁移
const { test } = require('node:test');
const assert = require('node:assert/strict');
const T = require('../src/modules/mermaid-themes.js');
const { transform, HUES } = require('../src/modules/ext-mermaid-meaning.js');

const ctx = (isDark, themeId) => ({ isDark: !!isDark, themeId: themeId || 'classic', forExport: false });
const classDefs = (out) => {
  const m = {};
  for (const x of out.matchAll(/classDef (\S+) fill:(#[0-9a-f]{6}),stroke:(#[0-9a-f]{6}),stroke-width:[\d.]+px,color:(#[0-9a-f]{6})/g)) {
    m[x[1]] = { fill: x[2], stroke: x[3], color: x[4] };
  }
  return m;
};
const classLines = (out) => {
  const m = {};
  for (const x of out.matchAll(/^\s*class (\S+) (\S+)$/gm)) m[x[2]] = x[1].split(',');
  return m;
};

const SUB = `graph TD
  subgraph A [Frontend]
    a1[UI] --> a2[Store]
  end
  subgraph B [Backend]
    b1[API] --> b2[DB]
  end
  subgraph C [Infra]
    c1[CDN]
  end
  a2 --> b1
  b1 --> c1
  out1[Outside]
`;

test('subgraphs: one distinct classDef per group, listing exactly its nodes, clusters styled', () => {
  const out = transform(SUB, ctx(false));
  assert.ok(out.startsWith(SUB.trimEnd()), 'original text kept');
  const defs = classDefs(out);
  const cls = classLines(out);
  assert.deepEqual(cls.tmg0, ['a1', 'a2']);
  assert.deepEqual(cls.tmg1, ['b1', 'b2']);
  assert.deepEqual(cls.tmg2, ['c1']);
  assert.deepEqual(cls.tmNeutral, ['out1']);
  const names = ['tmg0', 'tmg1', 'tmg2'];
  assert.equal(new Set(names.map((k) => defs[k].fill)).size, 3, 'three different fills');
  assert.equal(new Set(names.map((k) => defs[k].stroke)).size, 3);
  for (const id of ['A', 'B', 'C']) assert.match(out, new RegExp('style ' + id + ' fill:#[0-9a-f]{6},stroke:#[0-9a-f]{6}'));
});

test('nested subgraph: innermost group wins', () => {
  const src = 'graph TD\n subgraph O\n  o1\n  subgraph I\n   i1\n  end\n  o2\n end\n';
  const cls = classLines(transform(src, ctx(false)));
  assert.deepEqual(cls.tmg0, ['o1', 'o2']);
  assert.deepEqual(cls.tmg1, ['i1']);
});

test('no subgraphs: role by shape, 4 different role classes; same role = same color across diagrams', () => {
  const out = transform('flowchart LR\n  s([Start]) --> t[Do] --> d{OK?} --> db[(DB)]\n', ctx(false));
  const cls = classLines(out);
  const defs = classDefs(out);
  assert.deepEqual(cls.tmrTerminal, ['s']);
  assert.deepEqual(cls.tmrTask, ['t']);
  assert.deepEqual(cls.tmrDecision, ['d']);
  assert.deepEqual(cls.tmrData, ['db']);
  assert.equal(new Set(Object.values(defs).map((d) => d.fill)).size, 4);
  const d2 = classDefs(transform('graph TD\n  x((End)) --> y[Work] --> z{Gate}\n', ctx(false)));
  assert.equal(d2.tmrTask.fill, defs.tmrTask.fill);
  assert.equal(d2.tmrDecision.fill, defs.tmrDecision.fill);
  assert.equal(d2.tmrTerminal.fill, defs.tmrTerminal.fill, 'circle = start/end too');
  const out3 = transform('graph TD\n  p --> q>note]\n', ctx(false));
  assert.deepEqual(classLines(out3).tmrNeutral, ['p']);
  assert.deepEqual(classLines(out3).tmrNote, ['q']);
});

test('first shaped definition decides the role, edge labels are not nodes', () => {
  const out = transform('graph TD\n  A -->|yes| B\n  A -- maybe --> C\n  B{Choose}\n', ctx(false));
  const cls = classLines(out);
  assert.deepEqual(cls.tmrDecision, ['B']);
  assert.deepEqual(cls.tmrNeutral, ['A', 'C']);
});

test('every theme x light/dark: text >= 4.5 on fill, border >= 3 on the theme background', () => {
  let minText = 99, minBorder = 99;
  const many = SUB + '  r1([S]) --> r2{D} --> r3[(X)] --> r4>N] --> r5((E))\n'
    + '  subgraph D\n d1\n end\n subgraph E\n e1\n end\n subgraph F\n f1\n end\n subgraph G\n g1\n end\n subgraph H\n h1\n end\n';
  const roles = 'graph TD\n a([S]) --> b[T] --> c{D} --> d[(X)] --> e>N] --> f\n';
  for (const id of T.list()) {
    for (const isDark of [false, true]) {
      const bg = T.resolve(id, isDark).themeVariables.background;
      for (const src of [many, roles]) {
        const out = transform(src, ctx(isDark, id));
        const defs = classDefs(out);
        assert.ok(Object.keys(defs).length >= 6, id + ' has defs');
        for (const [name, d] of Object.entries(defs)) {
          const tr = T.contrastRatio(d.color, d.fill);
          const br = T.contrastRatio(d.stroke, bg);
          minText = Math.min(minText, tr); minBorder = Math.min(minBorder, br);
          assert.ok(tr >= 4.5, `${id}/${isDark} ${name} text ${tr.toFixed(2)}`);
          assert.ok(br >= 3.0, `${id}/${isDark} ${name} border ${br.toFixed(2)}`);
        }
        for (const x of out.matchAll(/style \w+ fill:(#[0-9a-f]{6}),stroke:(#[0-9a-f]{6})/g)) {
          assert.ok(T.contrastRatio(x[2], bg) >= 3.0, `${id}/${isDark} cluster border`);
        }
      }
    }
  }
  console.log('lowest text ratio', minText.toFixed(2), 'lowest border ratio', minBorder.toFixed(2));
});

test('palette hues are different families (not tints of one hue)', () => {
  const hue = (hex) => {
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn;
    let h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
    h *= 60; return h < 0 ? h + 360 : h;
  };
  const chromatic = HUES.slice(0, 7);
  for (let i = 0; i < chromatic.length; i++) {
    for (let j = i + 1; j < chromatic.length; j++) {
      const d = Math.abs(hue(chromatic[i].ls) - hue(chromatic[j].ls));
      assert.ok(Math.min(d, 360 - d) >= 20, `${chromatic[i].name}/${chromatic[j].name} hue distance ${d}`);
    }
  }
});

test('unchanged: own style/classDef/class/::: / %%{init, non-flowchart, no nodes', () => {
  const same = [
    'graph TD\n A --> B\n style A fill:#f00',
    'flowchart LR\n A --> B\n classDef x fill:#f00\n class A x',
    'graph TD\n A:::foo --> B',
    '%%{init: {"theme":"dark"}}%%\ngraph TD\n A --> B',
    'sequenceDiagram\n A->>B: hi',
    'pie title X\n "a": 1',
    'graph TD\n',
  ];
  for (const s of same) assert.equal(transform(s, ctx(false)), s);
});

test('migration: saved mermaidAutoStyle:false switches the extension off, unless the new key exists', async () => {
  const { buildEnv, cleanup, waitForEditor } = require('./helpers/app-env.cjs');
  const { w } = await buildEnv();
  try {
    await waitForEditor(w);
    const ed = w.editor;
    const KEY = 'tizumark-settings';
    const load = (saved) => { w.localStorage.setItem(KEY, JSON.stringify(saved)); return ed.loadSettings(); };
    assert.equal(load({ mermaidAutoStyle: false }).extensions['mermaid-meaning-colors'], false);
    assert.equal(load({ mermaidAutoStyle: false, extensions: { 'mermaid-meaning-colors': true } }).extensions['mermaid-meaning-colors'], true);
    const r3 = load({});
    assert.equal(r3.extensions['mermaid-meaning-colors'], undefined);
    assert.equal(r3.mermaidAutoStyle, undefined);
    // and the registry honours it
    ed.settings.extensions = { 'mermaid-meaning-colors': false };
    w.TMExtensions.apply();
    assert.equal(w.TMExtensions.isActive('mermaid-meaning-colors'), false);
    const src = 'graph TD\n A[x] --> B[y]\n';
    assert.equal(w.PreviewPost.transformMermaidSource(src, { isDark: false, themeId: 'classic' }), src);
    ed.settings.extensions = {};
    w.TMExtensions.apply();
    assert.notEqual(w.PreviewPost.transformMermaidSource(src, { isDark: false, themeId: 'classic' }), src);
  } finally { cleanup(w); }
});
