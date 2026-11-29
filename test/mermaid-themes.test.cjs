// Mermaid color themes: WCAG AA audit + resolve/initOptions behavior (pure module, no DOM).
const test = require('node:test');
const assert = require('node:assert');
const path = require('node:path');
const T = require('../src/modules/mermaid-themes.js');
const { MERMAID_AUTO_PALETTE } = require('../src/modules/preview-post.js');

test('contrastRatio: WCAG reference values', () => {
  assert.ok(Math.abs(T.contrastRatio('#000000', '#ffffff') - 21) < 0.01);
  assert.ok(Math.abs(T.contrastRatio('#777777', '#ffffff') - 4.48) < 0.02);
});

test('every theme variant passes the WCAG AA audit (text 4.5, non-text 3.0)', () => {
  assert.deepStrictEqual(T.list(), ['classic', 'neutral', 'forest', 'ocean', 'high-contrast', 'redux', 'vampire', 'solar', 'arctic', 'sunset', 'sakura', 'terminal', 'lavender']);
  const failures = [];
  for (const id of T.list()) {
    for (const dark of [false, true]) {
      const a = T.audit(id, dark);
      assert.ok(a.length >= 36, 'audit should cover all pairs');
      for (const x of a) {
        if (!x.ok) failures.push(`${id}/${dark ? 'dark' : 'light'} ${x.pair} fg=${x.fg} bg=${x.bg} ratio=${x.ratio.toFixed(2)} min=${x.min}`);
      }
    }
  }
  assert.deepStrictEqual(failures, []);
});

test('swatches: 3-4 valid distinct #rrggbb colors for every theme in both modes', () => {
  for (const id of T.list()) {
    for (const dark of [false, true]) {
      const s = T.swatches(id, dark);
      assert.ok(Array.isArray(s) && s.length >= 3 && s.length <= 4, id + ' swatch count ' + s.length);
      for (const c of s) assert.ok(/^#[0-9a-f]{6}$/i.test(c), id + ' bad color ' + c);
      assert.ok(new Set(s).size > 1, id + '/' + (dark ? 'dark' : 'light') + ' swatches all identical');
    }
  }
});

test('all theme colors are 6-digit hex', () => {
  for (const id of T.list()) {
    for (const dark of [false, true]) {
      for (const [k, v] of Object.entries(T.resolve(id, dark).themeVariables)) {
        assert.ok(/^#[0-9a-f]{6}$/i.test(v), id + ' ' + k + '=' + v);
      }
    }
  }
});

test('resolve: unknown id falls back to classic, theme is always base', () => {
  for (const dark of [false, true]) {
    const a = T.resolve('nope', dark);
    const b = T.resolve('classic', dark);
    assert.strictEqual(a.theme, 'base');
    assert.strictEqual(JSON.stringify(a.themeVariables), JSON.stringify(b.themeVariables));
  }
  for (const id of T.list()) assert.strictEqual(T.resolve(id, false).theme, 'base');
});

test('initOptions merges extra themeVariables and keeps theme colors', () => {
  const o = T.initOptions('forest', false, { themeVariables: { fontSize: '14px' }, securityLevel: 'loose' });
  const f = T.resolve('forest', false).themeVariables;
  assert.strictEqual(o.theme, 'base');
  assert.strictEqual(o.securityLevel, 'loose');
  assert.strictEqual(o.themeVariables.fontSize, '14px');
  assert.strictEqual(o.themeVariables.primaryColor, f.primaryColor);
  assert.strictEqual(o.themeVariables.lineColor, f.lineColor);
});

test('auto-style palette keeps >= 4.5:1 against its node text color', () => {
  assert.ok(Array.isArray(MERMAID_AUTO_PALETTE) && MERMAID_AUTO_PALETTE.length > 0);
  for (const fill of MERMAID_AUTO_PALETTE) {
    const r = T.contrastRatio(fill, '#1f2937');
    assert.ok(r >= 4.5, fill + ' ratio ' + r.toFixed(2));
  }
});

test('i18n-data has a name for every theme id in zh, en, es', () => {
  global.window = global.window || {};
  delete require.cache[require.resolve('../src/modules/i18n-data.js')];
  const src = require('node:fs').readFileSync(path.join(__dirname, '..', 'src', 'modules', 'i18n-data.js'), 'utf8');
  const win = {};
  new Function('window', 'module', src)(win, undefined);
  const { I18N } = win.TMI18nData;
  for (const lang of ['zh', 'en', 'es']) {
    for (const id of T.list()) {
      const k = 'mermaidTheme_' + id.replace(/-/g, '_');
      assert.ok(typeof I18N[lang][k] === 'string' && I18N[lang][k], lang + ' missing ' + k);
    }
    for (const k of ['mermaidThemeLabel', 'mermaidThemeHint', 'mermaidThemeBtn', 'mermaidThemeMenuTitle']) {
      assert.ok(I18N[lang][k], lang + ' missing ' + k);
    }
  }
});
