# Decisions

Record of the decisions made while setting up this fork, with the reason for each. Newest decisions go at the bottom.

## 2026-10-25

### 1. Work on a fork instead of the upstream repo
- **Decision:** Development and releases happen in `SawatKia/TizuMark-Markdown-Editor`.
- **Why:** The account has no write access to `tizuio/TizuMark-Markdown-Editor` (push returned 403).
- **Remotes:** `fork` = `SawatKia/...` (the one we push to). `origin` = `tizuio/...` (read-only upstream).

### 2. Keep the original app name, identifier and update system
- **Decision:** `productName` (TizuMark) and `identifier` (`com.tizu.markdown`) are unchanged. The updater `pubkey` and `endpoints` still point to upstream.
- **Why:** The user asked to keep the original name and update system.
- **Consequence:** In-app auto-update is effectively off. The updater cannot verify our builds because we do not hold the upstream private key. Users must download new versions from the fork's Releases page.

### 3. Release builds are unsigned
- **Decision:** The Windows build is not signed with the updater key (`createUpdaterArtifacts` is not set, so no signature is needed).
- **Why:** We do not have the upstream signing key or password. Creating our own key would change `pubkey`, which conflicts with decision 2.
- **Consequence:** Windows SmartScreen may warn on first run.

### 4. Version scheme: SemVer, bumped by automation
- **Decision:** Versions follow SemVer. The first fork release is `1.3.0` (new features on top of `1.2.4`). Each automated sync bumps `patch` by default. `minor` and `major` can be chosen when the workflow is run manually.
- **Why:** The user asked for SemVer and a fully automatic release.
- **Tooling:** `scripts/bump-version.cjs` updates all 9 version locations that `scripts/check-version.mjs` verifies.

### 5. Automated upstream sync and release
- **Decision:** `.github/workflows/sync-upstream.yml` runs daily at 03:17 UTC and can also be started manually.
  1. Fetch `upstream/master`. If there are no new commits, stop.
  2. Try a normal merge. **No conflict resolution is automated.**
  3. If the merge conflicts: abort, open a GitHub issue, and stop. Nothing is pushed or released.
  4. If the merge is clean: run `npm run check`, `npm test`, bump the version, and build with `npm run build`.
  5. Only after a successful build: commit, tag `vX.Y.Z`, push, and create the GitHub Release with the `.exe` files.
- **Why:** Automatic conflict resolution can silently pick the wrong side when both sides edit the same logic. A failed build should never publish. Tests are a gate, not optional.
- **Consequence:** A conflict needs a human. Until the fork's `master` contains upstream again, the next run is a no-op.

### 6. Documentation language: English
- **Decision:** `README.md` and `README.en.md` are English. The Chinese README moved to `README.zh-CN.md`. `README.es.md` is unchanged except for the language-switcher link.
- **Why:** The user asked for English. `check-version` still expects `README.en.md`, so it was kept.
- **Note:** If upstream changes `README.md`, the next sync will conflict on that file. The conflict issue will flag it.

## 2026-11-29

First manual upstream sync (upstream v1.2.5 to v1.2.7), released as `1.4.0`. See `changelog/v1.4.0.md`.

### 7. Version after the merge: 1.4.0
- **Decision:** Release as `1.4.0`, not a patch bump.
- **Why:** New features (Mermaid color themes and others) count as a minor change under SemVer.

### 8. README conflict: keep English, translate upstream's additions
- **Decision:** Keep our English `README.md`. Translate upstream's new lines into English and add the fork's own features. Upstream's Chinese README goes to `README.zh-CN.md`. `README.en.md` is a copy of `README.md`.
- **Why:** Decision 6 (English docs) still holds, and no upstream content should be lost.

### 9. Default UI language stays English
- **Decision:** Keep our English default. The fallback for an invalid language setting is also English now.
- **Why:** One consistent default for the fork.

### 10. Mermaid color themes
- **Decision:** A Settings dropdown (13 palettes; the owner later asked for 8 more: Redux, Vampire, Solar, Arctic, Sunset, Sakura, Terminal, Lavender, with color chips shown in every picker) plus a palette button on each diagram. It is one global choice. Exports use the chosen theme's light, paper-safe variant that meets WCAG AA.
- **Why:** Easy to find, no per-diagram state to save, and dark colors print badly.

### 11. Conflict resolution (keep both sides)
- **Decision:** Keep both sides for settings, styles, `index.html` buttons (refresh and locate file), `check-globals`, i18n shortcut labels and the test harness. DOCX export: upstream's hang fix plus our translated file-type label. PDF Mermaid: upstream's shared helper plus our auto colors, so HTML and PNG exports also get auto colors. Lock files and `update-windows-x86_64.json` come from upstream.
- **Why:** Both sides changed different behavior in the same places. Nothing is dropped.
- **Note:** `update-windows-x86_64.json` describes upstream 1.2.7. The updater is off in the fork (decision 2), so it has no effect.

### 12. Test fixes after the merge
- **Decision:** The file-tree concurrency test was adjusted to our serialized renderer (behavior kept: newest data wins, no duplicates). WYSIWYG test S75 was updated to the i18n insert-template form.
- **Why:** The tests encoded details that changed on purpose. The behavior they protect is unchanged.

### 13. Project skill for syncing
- **Decision:** Add `.claude/skills/upstream-sync` to describe the manual sync steps.
- **Why:** Conflicts need a human, so the steps should be written down and repeatable.

### 14. Upstream is pull-only; the fork goes its own way
- **Decision:** Never send anything to `origin` (no push, PR, issue, tag or release). Pull from it only when the owner asks for an update. The daily sync workflow stays on (it only writes to the fork). The rule is in `AGENTS.md` and `CLAUDE.md`, and the local `origin` push URL is set to `DISABLED-origin-is-pull-only` so a push fails.
- **Why:** The owner does not want to wait on upstream and wants to develop independently, while still taking upstream fixes when useful.

### 15. In-app auto-update stays off
- **Decision:** Keep auto-update off; users download from the fork's Releases page. A fork-owned updater (own signing key, `latest.json` on GitHub Releases, no extra server) can be a later round.
- **Why:** Finish this round first; an own key must be stored safely, and losing it breaks in-app updates for good.

### 16. Workflow skill: update → release → install
- **Decision:** Add `.claude/skills/update-release-install` that chains `upstream-sync`, `fork-release` and a silent install on the owner's machine, with all questions asked once at the start.
- **Why:** The owner asked for one repeatable workflow.

### 17. Diagram colors: tell parts apart first
- **Decision:** Mermaid colors are for telling parts apart first and for looks second. The one-hue themes tried for v1.4.0 were rejected. Colors follow meaning: one color per subgraph, or per node role (task, decision, start/end, data, note), and the same role has the same color in every diagram. Contrast stays at text 4.5:1 and borders 3:1.
- **Why:** In a one-hue diagram the parts look the same, so the colors did not help the reader.

### 18. Meaning colors and readability guard are extensions
- **Decision:** Both are built-in extensions that can be switched off in Settings -> Extensions, together with Color preview. The old "Mermaid auto-styling" setting was removed; its off state migrates to the Meaning colors extension being off.
- **Why:** If a color rule goes wrong, it can be fixed or turned off on its own.

### 19. Extensions are built-in only; version 1.5.0
- **Decision:** No third-party extension code is loaded. Release as `1.5.0` (new features, minor bump); release and install are approved.
- **Why:** Loading outside code is a safety risk for an app that opens local files. `origin` stays pull-only (decision 14).

## 2026-12-21

Upstream sync of PR #123 (Mermaid 12.4.1 / ELK 1.0.2), released as `1.6.1` (the owner chose a patch number). See `changelog/v1.6.1.md`.

### 20. Installer keeps the small WebView2 bootstrapper
- **Decision:** Do not take upstream's `webviewInstallMode: offlineInstaller`. The setup downloads WebView2 only when it is missing (Tauri's default).
- **Why:** With the offline runtime the Windows build grew from about 33 MB to about 600 MB. Windows 10/11 already include WebView2. The owner asked to keep the installer small.

## 2026-12-22

Table resize feature (owner request): drag column and row edges in tables, text wraps to fit, plus two quick buttons (fit the visible width, fit the content). Code: `src/modules/table-resize.js`. Released as `1.6.2` (the owner chose a patch number). See `changelog/v1.6.2.md`.

### 21. Table sizes are view-only, kept per open tab
- **Decision:** Column widths and row heights are not written into the Markdown file. They are kept in memory for each open tab, shared by Reading and Live preview, and cleared when the tab closes. A table is matched by its column count and header text. Tables with merged cells (grid tables) are skipped.
- **Why:** GFM tables have no syntax for widths, and adding HTML or comments would change the user's files. Matching by header text survives edits elsewhere in the document; editing a header cell resets that table's sizes.

## Known risks and open items

- **Secrets in `CLAUDE.md`:** It still contains the upstream signing password and private-key path in plain text. Since this repo is public, those lines should be removed. Not done yet, because editing that file needs the user's approval.
- **Duplicate builds:** `.github/workflows/build-windows.yml` also runs on every push to `master`, so each sync can build twice. Not changed yet.
- **First real sync done manually (2026-11-29):** The no-op path was tested earlier (run `40192273166`, success). The first real sync (upstream 1.2.5 to 1.2.7, 96 commits) was done by hand in this round. Conflicts needed a human, as designed. The automated merge → build → release path has still not run on its own.
- **Actions on forks:** Workflows must be enabled in the fork's Actions tab.

## How to undo

- Stop automation: disable the "Sync upstream and release" workflow in the Actions tab, or delete `.github/workflows/sync-upstream.yml`.
- Remove a bad release: delete it on the fork's Releases page and delete its tag. Only the fork's Releases are affected.
