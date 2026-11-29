# Fork changelog

One file per fork round: `vX.Y.Z.md`. The root [CHANGELOG.md](../CHANGELOG.md) is the short index.

A round is our own changes plus, optionally, one sync with the upstream project (`tizuio/TizuMark-Markdown-Editor`). Each file is named after the fork version released at the end of the round.

## Template

```markdown
# vX.Y.Z (YYYY-MM-DD)

## Summary
2-4 sentences: what this round is about.

## Added
- New features of the fork.

## Changed
- Behavior changes.

## Fixed
- Bug fixes.

## From upstream
Upstream versions merged (for example 1.2.5, 1.2.6) and the key items, grouped by theme.

## Decisions this round
- Decision -> choice -> why. Also add them to ../decisions.md.

## Commits
- `abc1234` English subject (fork commits only, no merges)

## Upgrade notes
How to upgrade, and anything users must know.
```

Rules:

- Write in English. Commit subjects in the repository are Chinese; translate them.
- Keep "Commits" to short SHA + subject, one line each.
- Upstream history is not copied here. See the [upstream releases](https://github.com/tizuio/TizuMark-Markdown-Editor/releases).

## Rounds

- [v1.4.0](v1.4.0.md) - 2026-11-29 - upstream sync 1.2.5 to 1.2.7, Mermaid color themes, image error handling
- [v1.3.0](v1.3.0.md) - 2026-10-25 - first fork release
