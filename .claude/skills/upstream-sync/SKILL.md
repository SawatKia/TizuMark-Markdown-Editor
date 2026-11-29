---
name: upstream-sync
description: Pull new commits from the original repo (tizuio/TizuMark-Markdown-Editor, remote `origin`) into this fork. Trial-merges in a separate worktree, resolves the obvious conflicts, asks the owner about the rest in ONE round (pros / cons / trade-off + a plain-words explanation per option), also asks which extra features or fixes to add in the same round, then updates the changelog round. Use when the user says "update", "sync", "sync upstream", "pull the original", "the original has new commits". Not for releasing (that is fork-release).
---

# upstream-sync

The fork (`fork` = SawatKia/...) follows the original (`origin` = tizuio/..., read-only). Each sync is one **round**. Each round gets a version, a `changelog/vX.Y.Z.md` file and a line in `CHANGELOG.md`.

## Red lines

- Never commit to `master`, never push, never build, never touch Releases unless the owner asks in this request. Work on a branch in a separate worktree.
- Never resolve a real conflict silently. "Real" = both sides changed the same behavior, wording the user sees, defaults, or the version.
- Ask everything in ONE message. Do not ask conflict by conflict.

## Steps

1. **Fetch and measure.**
   ```bash
   git fetch origin --tags
   git fetch fork --tags
   git log --oneline master..origin/master          # what is new upstream
   git rev-list --count $(git merge-base master origin/master)..master   # our own commits
   git merge-tree --write-tree --name-only --no-messages master origin/master   # conflicted files
   ```
   No new commits → say so and stop.
2. **Trial merge in a worktree.** `git worktree add -b sync/upstream-<their-version> ../TizuMark-sync master`, then in it `git merge --no-ff --no-commit origin/master`. Print every conflict hunk and read them all.
3. **Sort each conflict.**
   - *Obvious* (decide yourself, list it in one line in the message): both sides only added things (settings rows, CSS blocks, i18n keys, globals, buttons) → keep both; version lines → keep ours, bump later; lock files → take theirs, then fix the root version; `update-windows-x86_64.json` → theirs (our updater still points upstream, see `decisions.md`).
   - *Needs the owner*: version number, README/doc wording, defaults (language, theme…), both sides changed the same logic differently, an upstream change that removes or reverses one of our features.
4. **Ask once** (Plannotator Inbox if available, otherwise one chat message). For every decision:
   - each option with **Pros**, **Cons**, and the **trade-off**,
   - one plain-words sentence for someone who does not code ("In plain words: …"),
   - your recommendation on its own line.
   Also always ask, in the same message:
   - "Any features you want to add in this round?"
   - "Any fixes you want in this round?"
   - the subagent plan (agents, scope, model) per the user's global rules.
5. **Resolve and verify** (after the answers). Commit 1 = the merge. Commit 2 = `node scripts/bump-version.cjs <x.y.z>` + `node scripts/check-version.mjs`. Then `npm ci`, `npm run check`, and only the tests related to the conflicted files: `node scripts/run-tests.cjs <name filters>`. A failing test: check whether it also fails on pure `origin/master` before blaming the merge.
6. **Docs for the round.**
   - `README.md` stays English. Translate upstream's new feature lines into English; upstream's Chinese README goes to `README.zh-CN.md`. Keep `README.en.md` in sync with `README.md`.
   - Add `changelog/v<x.y.z>.md` (format in `changelog/README.md`) and a line in `CHANGELOG.md`: our own changes, what came from upstream (with their versions), and the conflict decisions with the owner's choices.
7. **Hand over.** Summary + what is waiting. Offer merge into `master` (fast-forward) and push; do it only when the owner says so. Then remove the worktree.

## Versioning

SemVer on our own number (independent of upstream's): new features (ours or upstream's) → minor; fixes only → patch.
