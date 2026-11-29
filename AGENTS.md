# AGENTS.md

Rules for any coding agent working in this repository. Full project guidance is in `CLAUDE.md`.

## Upstream (origin) is pull-only

- This repo is the fork `SawatKia/TizuMark-Markdown-Editor` (remote `fork`). It is developed and released independently of the original project `tizuio/TizuMark-Markdown-Editor` (remote `origin`).
- **Never send anything to `origin`**: no `git push origin`, no pull requests, issues, comments, releases or tags on `tizuio/...`.
- Pulling from `origin` is allowed only when the owner asks for an update ("update", "sync upstream"); follow `.claude/skills/upstream-sync/SKILL.md`.
- Push, tag and release only to `fork`, and only when the owner asks in that request (see `.claude/skills/fork-release/SKILL.md`).

## Other red lines

- Build (`npm run build`) and push only when the owner asks, and confirm first.
- Never delete a published Release or tag.
- Run only the tests related to your change, not the full `npm test`.
