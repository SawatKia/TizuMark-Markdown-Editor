# Changelog

All notable changes of this fork, newest first. One detailed file per round lives in [changelog/](changelog/); see [changelog/README.md](changelog/README.md) for the format.

Upstream's own release history is on the [original project's Releases page](https://github.com/tizuio/TizuMark-Markdown-Editor/releases). Versions follow [SemVer](https://semver.org/).

## [1.6.2] - 2026-12-22

- Tables can be resized: drag a column's right edge or a row's bottom edge, and text wraps to fit (Reading mode and Live preview).
- Two buttons on table hover: fit the visible width (follows the window size) or fit the content (clears manual sizes).
- Sizes are view-only and kept per open tab; files are not changed.

Details: [changelog/v1.6.2.md](changelog/v1.6.2.md)

## [1.6.1] - 2026-12-21

- Synced with upstream PR #123: Mermaid 12.4.1 / ELK 1.0.2, `.mmd` / `.mermaid` files and `flowchart` fences, one-button view switch in the top bar, "Files / Opened documents" sidebar tabs (replaces the Ctrl+Shift+B tab list).
- Fork features kept: Mermaid color themes and extensions, configurable lightbox controls (now in upstream's new lightbox window), autosave recovery.
- Release workflow: pushing a `v*` tag builds and publishes the Windows installers.

Details: [changelog/v1.6.1.md](changelog/v1.6.1.md)

## [1.6.0] - 2026-12-20

- Synced with upstream v1.2.9: tab list panel (Ctrl+Shift+B), selection word count, smoother tab drag and tear-off, link protocol dropdown, IME and scroll position fixes.
- Windows one-click scripts in the repo root: `setup.bat`, `build.bat`, `fresh-install.bat`, `update-installed.bat`.

Details: [changelog/v1.6.0.md](changelog/v1.6.0.md)

## [1.5.0] - 2026-11-29

- New **Extensions** section in Settings (built-in only, each can be switched off).
- **Color preview** extension: a small color square before every hex color in the source editor, WYSIWYG and preview code (not in exports).
- **Mermaid meaning colors** extension replaces the old pastel auto-colors: one color per subgraph, or per node role; text at least 4.5:1 and borders at least 3:1 in all 13 themes, light and dark.
- **Mermaid readability guard** extension fixes hard-to-read `classDef` / `style` colors at render time without changing your file.
- The "Mermaid auto-styling" setting is gone; its off state carries over to the Meaning colors extension.

Details: [changelog/v1.5.0.md](changelog/v1.5.0.md)

## [1.4.0] - 2026-11-29

- Synced with upstream v1.2.5 to v1.2.7 (96 commits): multi-window tab tear-off, contrast fixes, 4-state alignment setting, PDF bookmarks and printed TOC page, code-block folding in source mode.
- 13 new Mermaid color themes (Classic, Neutral, Forest, Ocean, High contrast, Redux, Vampire, Solar, Arctic, Sunset, Sakura, Terminal, Lavender) with color chips in every picker, picked in Settings or with a palette button on each diagram. WCAG AA in light and dark; exports use a paper-safe light variant.
- Image load errors show the reason and a "copy for AI" button; relative image paths fall back to parent folders.
- HTML `<figure>` / `<figcaption>` styling.
- Files panel: sort by size, symlinked and junction folders shown as folders, folders no longer dropped when a directory is too large.
- README is fully English (upstream's Chinese README kept as `README.zh-CN.md`); new `upstream-sync` project skill.

Details: [changelog/v1.4.0.md](changelog/v1.4.0.md)

## [1.3.0] - 2026-10-25

- First fork release, based on upstream about v1.2.4.
- Autosave snapshots with preview before restore and separate retention for restored versions.
- Files panel refresh button, auto refresh after settings change, dot-folder auto-detect.
- Shortcuts match the physical key; image/diagram viewer zoom and pan are configurable.
- Mermaid auto colors for unstyled flowcharts.
- English default UI language; Insert key no longer enables overwrite mode; click outside a dialog to close it.

Details: [changelog/v1.3.0.md](changelog/v1.3.0.md)
