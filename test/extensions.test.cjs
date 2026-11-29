// 扩展系统：注册表（list/isOn/setOn/init）、持久化到 settings.extensions、故障隔离、设置面板「扩展」分区。
const test = require('node:test');
const assert = require('node:assert/strict');
const { buildEnv, cleanup, waitForEditor } = require('./helpers/app-env.cjs');

async function setup() {
  const { w } = await buildEnv();
  await waitForEditor(w);
  const ed = w.editor;
  const calls = [];
  const mk = (id, defaultOn, extra) => ({
    id, nameKey: 'extName_' + id, descKey: 'extDesc_' + id, defaultOn,
    activate() { calls.push('on:' + id); },
    deactivate() { calls.push('off:' + id); },
    ...extra,
  });
  return { w, ed, calls, mk };
}

test('register/list keeps order; init activates only the default-on extension', async () => {
  const { w, ed, calls, mk } = await setup();
  try {
    const X = w.TMExtensions;
    const before = X.list().length;
    assert.ok(X.list().some((e) => e.id === 'color-preview'), 'built-in color-preview registered');
    X.register(mk('fake-a', true));
    X.register(mk('fake-b', false));
    const ids = X.list().map((e) => e.id);
    assert.equal(ids.length, before + 2);
    assert.equal(ids[ids.length - 2], 'fake-a');
    assert.equal(ids[ids.length - 1], 'fake-b');
    assert.equal(X.register(mk('fake-a', true)), false, 'duplicate id ignored');
    X.init(ed);
    assert.deepEqual(calls.filter((c) => /fake/.test(c)), ['on:fake-a']);
    assert.equal(X.isOn('fake-a'), true);
    assert.equal(X.isOn('fake-b'), false);
    assert.equal(X.isOn('nope'), false);
  } finally { cleanup(w); }
});

test('setOn toggles call activate/deactivate once each and persist into settings.extensions', async () => {
  const { w, ed, calls, mk } = await setup();
  try {
    const X = w.TMExtensions;
    X.register(mk('fake-a', true));
    X.register(mk('fake-b', false));
    X.init(ed);
    X.setOn('fake-b', true);
    X.setOn('fake-b', true); // idempotent
    X.setOn('fake-a', false);
    X.setOn('fake-a', false);
    assert.deepEqual(calls.filter((c) => /fake/.test(c)), ['on:fake-a', 'on:fake-b', 'off:fake-a']);
    assert.equal(ed.settings.extensions['fake-b'], true);
    assert.equal(ed.settings.extensions['fake-a'], false);
    assert.equal(X.isOn('fake-a'), false);
    // unknown ids stored in settings are ignored
    ed.settings.extensions['ghost'] = true;
    assert.equal(X.isOn('ghost'), false);
    assert.equal(X.list().some((e) => e.id === 'ghost'), false);
  } finally { cleanup(w); }
});

test('an extension whose activate/deactivate throws does not stop the others', async () => {
  const { w, ed, calls, mk } = await setup();
  const origErr = console.error;
  console.error = () => {};
  try {
    const X = w.TMExtensions;
    X.register(mk('bad', true, { activate() { throw new Error('boom'); }, deactivate() { throw new Error('boom2'); } }));
    X.register(mk('good', true));
    assert.doesNotThrow(() => X.init(ed));
    assert.ok(calls.includes('on:good'));
    assert.doesNotThrow(() => X.setOn('bad', false));
    assert.doesNotThrow(() => X.decorateDom(w.document.body));
  } finally { console.error = origErr; cleanup(w); }
});

test('settings dialog: one row per extension, checked state matches, no disabled attribute', async () => {
  const { w, ed, mk } = await setup();
  try {
    const X = w.TMExtensions;
    X.register(mk('fake-a', true));
    X.register(mk('fake-b', false));
    X.init(ed);
    ed.showSettings();
    const rows = [...w.document.querySelectorAll('#set-extensions-list .settings-row')];
    assert.equal(rows.length, X.list().length);
    const a = w.document.getElementById('set-ext-fake-a');
    const b = w.document.getElementById('set-ext-fake-b');
    const cp = w.document.getElementById('set-ext-color-preview');
    assert.equal(a.checked, true);
    assert.equal(b.checked, false);
    assert.equal(cp.checked, true, 'color-preview defaults on');
    for (const el of w.document.querySelectorAll('#set-extensions-list *')) {
      assert.equal(el.hasAttribute('disabled'), false);
    }
    const cpRow = cp.closest('.settings-row');
    assert.ok(cpRow.querySelector('label:not(.toggle)').textContent.length > 0);
    assert.ok(cpRow.querySelector('.hint-text').textContent.length > 0);
  } finally { cleanup(w); }
});

test('toggling the checkbox then Apply calls setOn and activates/deactivates', async () => {
  const { w, ed, calls, mk } = await setup();
  try {
    const X = w.TMExtensions;
    X.register(mk('fake-a', true));
    X.register(mk('fake-b', false));
    X.init(ed);
    ed.showSettings();
    const setOnCalls = [];
    const orig = X.setOn;
    X.setOn = (id, on) => { setOnCalls.push(id + ':' + on); return orig(id, on); };
    const b = w.document.getElementById('set-ext-fake-b');
    b.checked = true;
    b.dispatchEvent(new w.Event('change', { bubbles: true }));
    assert.equal(ed.settings.extensions['fake-b'], true);
    assert.equal(calls.includes('on:fake-b'), false, 'nothing applied before Apply');
    await ed.applyPendingSettings();
    assert.ok(setOnCalls.includes('fake-b:true'));
    assert.equal(calls.filter((c) => c === 'on:fake-b').length, 1);
    // revert path: close with revert restores the checkbox from the snapshot
    ed.showSettings();
    const a = w.document.getElementById('set-ext-fake-a');
    a.checked = false;
    a.dispatchEvent(new w.Event('change', { bubbles: true }));
    ed.hideSettings(true);
    assert.equal(ed.settings.extensions['fake-a'] === false, false);
    assert.equal(calls.includes('off:fake-a'), false);
    X.setOn = orig;
  } finally { cleanup(w); }
});
