# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Repository purpose

A collection of Claude Code **mods** (plugins using the mod API, build 2.1.337) intended for publishing to a marketplace. Each mod lives in its own folder under `mods/`. `AGENTS.md` is the source of truth; `CLAUDE.md` is a symlink to it, so edit `AGENTS.md`.

## Task tracking

Each task lives in `tasks/<slug>/` with three files: `spec.md`, `plan.md`, `todo.md`. When a task is completed, move its folder to `tasks/archive/<slug>/`.
## Planned layout and commands

Layout and commands, per `SPEC.md`:

```
mods/<mod-name>/
  .claude-plugin/plugin.json
  hooks/hooks.json        → { "modules": ["./register.tsx"] }
  hooks/register.tsx      → hooks wiring data to rendering
  hooks/format.ts         → pure, testable formatting and collapse logic
  types/index.d.ts        → PluginState contract
```

```
claude --plugin-dir ./mods/<mod-name>                       # dev run
claude plugin validate ~/.claude/dev-mods/<session>/<mod>   # validate
tsc -p ~/.claude/dev-mods/<session>/<mod>                   # typecheck
claude plugin test ~/.claude/dev-mods/<session>/<mod>       # tests
```

The dev-mods folder loads the mod via symlink or `--plugin-dir`; this repo stays the source of truth. Use the `plugin-authoring` skill when making or debugging a mod.

## Design is the source of truth

The FigCraft file `design/claude-code-mods.figcraft` (kept in this repo) defines how every mod looks. Update the design first, then change the code to match. If code and design disagree, the design wins. Never change a mod's UI in code alone.

## Architecture constraints that span files

- The terminal draws text cells only: no gradients, radii or shadows, one monospace font. Designs are built on an 8×18 px character grid so each Figma frame maps 1:1 to Ink `Box`/`Text`.
- Colors come from a single token map mirroring the Figma variable names (kebab-case). Match Claude Code's theme roles (`claude`, `text`, `text-dim`, `border`, `success`, `warning`, `error`, `surface`, `permission`).
- Formatting lives in pure functions; hooks only connect data → atoms → rendering. Mods render Ink elements via `$.ui.resolve(e)`.
- Usage bars are drawn from Boxes/glyphs, not `Progress`.
- No npm runtime dependencies without asking first.

## Rules from the spec

- Update live via the `session.measure` event; never poll on a timer for data it already pushes.
- Never call `$.model` (adds cost) or run `$.session.usage({ breakdown: 'full' })` automatically (sends API calls).
- Always label cost as an estimate, and preserve the user's own `statusLine` output via `next(e)`.
- Never use Anthropic logos or artwork.
- Ask the user first before adding dependencies, using more than one status-line row, adding extra toasts, or publishing a mod.
- Run validate, typecheck and tests before calling a task done.

## Publishing and versioning

- The repo is a Claude Code marketplace named `ibuar` (`.claude-plugin/marketplace.json`). Installers follow `main`, so `main` holds released code only.
- Versions are per mod. The only source of truth is `mods/<name>/.claude-plugin/plugin.json` `version`; never put a version in `marketplace.json`.
- A bump changes `plugin.json` and `mods/<name>/CHANGELOG.md` in one commit. The root `README.md` shows each mod's version only as a dynamic badge that reads `plugin.json`; never type a version there. No tags and no GitHub Releases: merging the bump PR to `main` is the release. Use `scripts/release.sh <mod> <version>` to prepare it.
- One shared icon: master `assets/icon.png`, byte-identical copy in each mod's `.claude-plugin/`. Change the icon in FigCraft first. No per-mod icons.
- `LICENSE` lives at the root; mods symlink to it.
- Pushing and submitting to a directory need the user's go-ahead first.
