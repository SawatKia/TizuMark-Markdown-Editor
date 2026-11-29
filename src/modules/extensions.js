// 扩展系统（仅内置扩展，不加载第三方代码）：注册表 + 开关状态 + 生命周期。
// 状态存放在 app.settings.extensions: { [id]: boolean }；未出现的 id 回退到 defaultOn。
// 保存在设置里但未注册的 id（旧版本/已移除的扩展）一律忽略。
// 单个扩展的 activate/deactivate 抛错只记日志，不影响应用与其他扩展。
(function (root) {
  'use strict';

  const exts = []; // 注册顺序 = 设置面板中的显示顺序
  const active = new Set(); // 当前已激活的 id
  let appRef = null;

  function find(id) {
    return exts.find((e) => e.id === id) || null;
  }

  function settingsMap() {
    if (!appRef || !appRef.settings) return null;
    const s = appRef.settings;
    if (!s.extensions || typeof s.extensions !== 'object' || Array.isArray(s.extensions)) s.extensions = {};
    return s.extensions;
  }

  function safeCall(ext, fn) {
    try {
      if (typeof ext[fn] === 'function') ext[fn](appRef);
    } catch (e) {
      try { console.error('[extensions] ' + ext.id + '.' + fn + ' failed:', e); } catch (_) { /* ignore */ }
    }
  }

  function register(def) {
    if (!def || typeof def.id !== 'string' || !def.id) return false;
    if (find(def.id)) return false; // 同 id 只登记一次（脚本重复加载安全）
    exts.push({
      id: def.id,
      nameKey: def.nameKey,
      descKey: def.descKey,
      defaultOn: def.defaultOn !== false,
      activate: def.activate,
      deactivate: def.deactivate,
      decorateDom: def.decorateDom,
    });
    return true;
  }

  function list() {
    return exts.slice();
  }

  function isOn(id) {
    const ext = find(id);
    if (!ext) return false;
    const m = settingsMap();
    const v = m ? m[id] : undefined;
    return typeof v === 'boolean' ? v : ext.defaultOn;
  }

  // 写入设置并让该扩展的运行状态与之对齐（幂等：已处于目标状态不重复调用 activate/deactivate）
  function setOn(id, on) {
    const ext = find(id);
    if (!ext) return false;
    const m = settingsMap();
    if (m) m[id] = !!on;
    if (!appRef) return true;
    if (on && !active.has(id)) {
      active.add(id);
      safeCall(ext, 'activate');
    } else if (!on && active.has(id)) {
      active.delete(id);
      safeCall(ext, 'deactivate');
    }
    return true;
  }

  // 设置加载后调用：激活所有处于开启状态的扩展
  function init(app) {
    appRef = app || null;
    for (const ext of exts) {
      if (isOn(ext.id) && !active.has(ext.id)) {
        active.add(ext.id);
        safeCall(ext, 'activate');
      }
    }
  }

  // 「应用/保存」后调用：按 settings.extensions 对齐每个扩展
  function apply() {
    for (const ext of exts) api.setOn(ext.id, isOn(ext.id)); // 经 api 调用，便于测试监视
  }

  // 渲染后 DOM 钩子：对已激活且声明了 decorateDom 的扩展逐个调用（故障隔离）
  function decorateDom(container) {
    if (!container) return;
    for (const ext of exts) {
      if (!active.has(ext.id) || typeof ext.decorateDom !== 'function') continue;
      try { ext.decorateDom(container, appRef); } catch (e) {
        try { console.error('[extensions] ' + ext.id + '.decorateDom failed:', e); } catch (_) { /* ignore */ }
      }
    }
  }

  function isActive(id) {
    return active.has(id);
  }

  const api = { register, list, isOn, setOn, init, apply, decorateDom, isActive };

  // 内置扩展脚本可能先于本文件加载（harness 按文件名排序）：先入队，这里统一登记
  const queued = root.__tmExtQueue;
  if (Array.isArray(queued)) {
    queued.forEach((d) => register(d));
    root.__tmExtQueue = [];
  }

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.TMExtensions = api;
})(typeof window !== 'undefined' ? window : globalThis);
