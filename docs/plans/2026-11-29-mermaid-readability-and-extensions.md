# Plan: Mermaid readability + Extensions (target v1.5.0)

Status file for resuming after a usage-limit stop. Update the checklist as each step lands.
Branch: `feat/mermaid-readability` (from master `fbf9333`, v1.4.0 released and installed).
Owner approved: release + install on this machine when done (fork only, never origin).

## Owner's request (2026-11-29, verbatim intent)
- Colors exist to **separate parts so they are clear and easy to remember**; beauty is secondary.
  Use sub-groups (subgraph) to divide, "or better".
- **Detect** custom fill/text color combos that are hard to read and **override** them, e.g.
  ```
  classDef task fill:#edf2f4,stroke:#2b2d42
  classDef gate fill:#fff3b0,stroke:#e09f3e
  classDef data fill:#e0e1dd,stroke:#778da9
  ```
- Add an **extensions system**; first extension shows a **color preview** next to hex colors: `# [■] hex`.

## Design (approved by owner 2026-11-29)
Owner add-on: A and B are **extensions** too (registered in `TMExtensions`, on by default, can be switched off in Settings → Extensions), not hard-wired into the app. Build C's registry first.
### A. Color by meaning (default on for diagrams without own styling)
Replaces today's per-node pastel auto-style (`autoStyleMermaid`, src/modules/preview-post.js ~L306–363).
1. Flowchart **with subgraphs** → each subgraph gets its own hue from a fixed categorical palette
   (8 hues, colorblind-safe order). Cluster: faint tint of the hue + hue border; nodes inside: light tint fill,
   darker same-hue border, near-black text. Nodes outside subgraphs: neutral.
2. Flowchart **without subgraphs** → color by node role from its shape:
   rect `[ ]` = task, diamond `{ }` = decision/gate, stadium `([ ])` / circle `(( ))` = start/end,
   cylinder `[( )]` = data, others = neutral. Legend-like consistency across diagrams.
3. Palette has light + dark variants; every fill/text pair ≥ 4.5:1, borders/lines ≥ 3:1 (reuse
   `TMMermaidThemes.contrastRatio`). Theme (13 palettes) still sets background/lines/sequence/gantt.
4. Setting "Mermaid colors": `meaning` (default) | `theme only` | `off` — replaces `mermaidAutoStyle` (migrate: true→meaning, false→off).

### B. Readability guard for custom colors (default on)
1. Parse `classDef name ...` and `style id ...` lines (fill, color, stroke).
2. Text color = explicit `color:` or theme text color. If text/fill < 4.5:1 → replace `color:` with whichever of
   `#111827` / `#ffffff` has the higher ratio (append `color:` if missing). If stroke vs page background < 3:1 → darken/lighten
   stroke until ≥ 3:1 keeping hue.
3. Apply in preview, WYSIWYG and all exports; never edits the user's file (render-time only).
4. Setting toggle "Fix hard-to-read custom colors" (on). Optional: small "adjusted" badge tooltip on the diagram.

### C. Extensions system (built-in only, no third-party code loading)
1. `src/modules/extensions.js` → global `TMExtensions`: `register({id, nameKey, descKey, defaultOn, activate(app), deactivate(app)})`,
   `list()`, `isOn(id)`, `setOn(id, bool)`; state in settings `extensions: {id: bool}`.
2. Settings → new "Extensions" section: list with on/off switch + description (i18n zh/en/es). No `disabled` attributes.
3. First extension `color-preview`: hex colors `#rgb #rgba #rrggbb #rrggbbaa` get an inline square swatch **before** the hex:
   - source editor (CM5 `markText` with `replacedWith`-free widget via `setBookmark({widget})`), updated on change for visible range only;
   - WYSIWYG source lines and preview code blocks/inline code (DOM pass after render).
   Swatch: 0.8em square, 1px border ≥ 3:1 vs background, `aria-hidden`.
4. New modules → add `<script>` in src/index.html + `KNOWN_GLOBALS` in scripts/check-globals.cjs.

## Test plan (Opus-designed; Sonnet writes/runs)
- `test/mermaid-meaning-colors.test.cjs`: subgraph diagram → each subgraph distinct hue, all pairs AA (light+dark); no-subgraph diagram → role by shape; diagrams with own `%%{init}` untouched.
- `test/mermaid-readability-guard.test.cjs`: owner's 3 classDefs → resulting color pairs ≥ 4.5; already-good colors unchanged; `style id` lines handled; setting off → untouched; export path uses guard.
- `test/extensions.test.cjs`: register/list/toggle persist; settings UI lists extensions; toggling calls activate/deactivate.
- `test/ext-color-preview.test.cjs`: CM5 doc with `#fff3b0` → one swatch bookmark before it with that color; editing text updates; turning extension off removes all swatches; preview code block gets swatches.
- Run: the 4 new files, `node scripts/run-tests.cjs mermaid settings i18n check-globals entry-scripts theme export`, `node test/view-mode-wysiwyg.test.cjs`, `npm run check`.
- Visual: regenerate `scratchpad/shots13.cjs` screenshots with the owner's classDef example + a subgraph example.

## Checklist
- [x] 0. Owner confirmed design A/B/C + v1.5.0; A and B become extensions (2026-11-29)
- [x] 1. C: extensions registry `TMExtensions` + Settings → Extensions section + tests (agent E1)
- [x] 2. C: `color-preview` extension + tests (agent E1)
- [x] 3. A: `mermaid-meaning-colors` extension (group/role colors, replaces auto-style; migrate `mermaidAutoStyle`) + tests (agent E2)
- [x] 4. B: `mermaid-readability-guard` extension + tests (agent E2)
- [ ] 5. Screenshots → owner (Inbox)
- [ ] 6. Docs: README feature lines, `changelog/v1.5.0.md`, `CHANGELOG.md`, decisions.md
- [ ] 7. Bump `node scripts/bump-version.cjs 1.5.0` + `check-version`; merge to master (ff)
- [ ] 8. `npm ci && npm run check && npm run build`; tag v1.5.0; `git push fork master v1.5.0`; `gh release create` (see fork-release skill)
- [ ] 9. Close app, `TizuMark_1.5.0_x64-setup.exe /S`, verify HKCU DisplayVersion, relaunch

## Resume notes
- Run work through Sonnet subagents (owner rule); Opus plans/tests/reviews; Monitor each agent (5-min heartbeat).
- Known pre-existing failures (ignore): `wysiwyg-browser-check` 13 checks; `gutter-select` A10 (space in path).
- `update-windows-x86_64.json` still upstream 1.2.7 content — leave unless release flow needs it.
