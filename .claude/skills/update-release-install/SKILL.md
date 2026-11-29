---
name: update-release-install
description: Full round for this fork in one go — (1) sync new commits from the original repo with the upstream-sync skill, plus any features/fixes the owner asks for, (2) release a new fork version with the fork-release skill, (3) install that build on the owner's own Windows machine. Use when the owner says "update and release", "sync, release and install", "อัพเดท release แล้วลงเครื่องให้ด้วย", or asks for the whole update → release → install workflow.
---

# update-release-install

Three skills in a fixed order. Each phase must finish green before the next starts.

```
upstream-sync  →  (features / fixes the owner added)  →  fork-release  →  local install
```

## Red lines

- Build, merge into `master`, push and publish only after the owner said so for THIS round. Ask that once, together with the other open questions (see Phase 1), not step by step.
- Never delete a Release or tag. Never write the upstream signing key or password anywhere.
- Closing the running app can lose unsaved edits. Ask before closing it (same batched message).

## Phase 1 — Update (upstream-sync skill)

Follow `.claude/skills/upstream-sync/SKILL.md`. In its single question round, also ask:
- the version number for this round,
- "OK to build, merge to master, push, publish the release and install it on this machine (the running TizuMark will be closed)?"

Run subagents per the owner's global rules (plan → confirm → Sonnet edits, Opus plans tests). Watch each running subagent with a Monitor (5-min heartbeat, stall alert after 10 min idle). Unstick or escalate a stalled one.

Phase 1 ends when: the merge + bump + feature commits are on the sync branch, `npm run check` passes, the related tests pass, and the round's `changelog/v<x.y.z>.md` + `CHANGELOG.md` line exist.

## Phase 2 — Release (fork-release skill)

1. Merge the sync branch into `master` (fast-forward when possible: `git checkout master && git merge --ff-only sync/<branch>`; else a normal merge). Run the main checkout's `npm ci` if `package-lock.json` changed.
2. Follow `.claude/skills/fork-release/SKILL.md` from step 4 (Verify) to step 9 (Verify release). The version is already bumped in Phase 1, so skip its bump step and only re-run `node scripts/check-version.mjs`.
3. Release notes: one English summary line + the round's highlights from `changelog/v<x.y.z>.md` + `docs/release-install-notes.md`.
4. Fill the commit SHAs that were still missing in `changelog/v<x.y.z>.md`, commit (`docs(changelog): ...`), push.

## Phase 3 — Install on this machine

The owner's install is the per-user NSIS one: `%LOCALAPPDATA%\TizuMark` (check `HKCU:\Software\Microsoft\Windows\CurrentVersion\Uninstall\TizuMark` → `DisplayVersion`, `InstallLocation`).

```powershell
# 1. close the running app (approved in Phase 1)
Get-Process tizumark -ErrorAction SilentlyContinue | Stop-Process
# 2. silent in-place upgrade with the setup exe built in Phase 2
Start-Process -Wait "src-tauri\target\release\bundle\nsis\TizuMark_<v>_x64-setup.exe" -ArgumentList '/S'
# 3. verify
(Get-ItemProperty HKCU:\Software\Microsoft\Windows\CurrentVersion\Uninstall\TizuMark).DisplayVersion   # must be <v>
# 4. start it again
Start-Process "$env:LOCALAPPDATA\TizuMark\tizumark.exe"
```

If the app was installed from the `.msi` instead (HKLM entry), stop: it must be uninstalled first (see `docs/release-install-notes.md`); ask the owner.

## Hand-over

One message: what came from upstream, what was added, the release URL, installed version on this machine, anything left (open risks, skipped tests). Then remove the sync worktree (`git worktree remove ../TizuMark-sync`) and delete the merged sync branch.
