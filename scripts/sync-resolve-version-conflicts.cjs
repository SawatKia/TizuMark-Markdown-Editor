#!/usr/bin/env node
// 上游同步：自动解决「仅版本号不同」的合并冲突（fork 版本号独立，始终保留 ours）。
// 用法：在 git merge 失败后运行。全部冲突都是纯版本号冲突 → 解决并 git add，退出 0；
// update-windows-x86_64.json 为 fork 自有文件，冲突一律保留 ours。
// 只要有一处非版本号冲突 → 不改任何文件，打印冲突文件，退出 1。
'use strict';
const { execFileSync } = require('child_process');
const fs = require('fs');

const git = (...args) => execFileSync('git', args, { encoding: 'utf8' });
const files = git('diff', '--name-only', '--diff-filter=U').split('\n').filter(Boolean);
if (files.length === 0) process.exit(0);

// 版本号（含可选 v 前缀），比较时抹平
const norm = (s) => s.replace(/v?\d+\.\d+\.\d+(?:[-+][0-9A-Za-z.-]+)?/g, '<VER>');
// fork 自有文件：冲突块一律保留 ours（fork 不使用上游的更新清单）
const FORK_OWNED = new Set(['update-windows-x86_64.json']);
const HUNK = /^<<<<<<< [^\n]*\n([\s\S]*?)^=======\n([\s\S]*?)^>>>>>>> [^\n]*\n/gm;

const resolved = new Map();
const unresolved = [];
for (const f of files) {
  const text = fs.readFileSync(f, 'utf8');
  let ok = true;
  const out = text.replace(HUNK, (all, ours, theirs) => {
    if (!FORK_OWNED.has(f) && norm(ours) !== norm(theirs)) ok = false;
    return ours;
  });
  if (ok && !out.includes('<<<<<<< ')) resolved.set(f, out);
  else unresolved.push(f);
}

if (unresolved.length) {
  console.log('Non-version conflicts:\n' + unresolved.map((f) => '  - ' + f).join('\n'));
  process.exit(1);
}
for (const [f, out] of resolved) {
  fs.writeFileSync(f, out);
  git('add', '--', f);
  console.log('auto-resolved (kept fork version): ' + f);
}
