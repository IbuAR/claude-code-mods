# DESIGN.md

Design system for the mods in this repo. It is extracted from the FigCraft file
`~/Documents/personal/gdrive/figcraft/claude-code-mods.figcraft` (pages: **Design System**, **Designs**).

**The FigCraft file is the source of truth.** If this document and the file disagree, the file wins.
Change the design first, then update this document, then change the code. Never change a mod's UI in code alone.

## Medium

The terminal draws text cells only: no gradients, radii or shadows, and one monospace font.
Every frame is built on a character grid so it maps 1:1 to Ink `Box`/`Text`.

| Property | Value |
| --- | --- |
| Cell | 8 × 18 px (variables `grid/cell-w`, `grid/cell-h`) |
| Font | Menlo 13 px, line height 18 |
| Text styles | `Terminal/Regular`, `Terminal/Bold` |
| Snapping | All frames and text snap to whole cells |

## Color tokens

Variable collection `Terminal`, with modes **Dark** (default) and **Light**.
Names are kebab-case in code and mirror Claude Code's theme roles. Keep them identical in the mod's token map.

| Token | Dark | Light | Theme key | Use |
| --- | --- | --- | --- | --- |
| `surface` | `#1A1A1A` | `#FFFFFF` | not used by the mod | Terminal background |
| `surface-raised` | `#262626` | `#F2F2F2` | not used by the mod | Raised areas |
| `text` | `#FFFFFF` | `#000000` | `text` | Primary text, normal meter fill |
| `text-dim` | `#999999` | `#666666` | `dimColor` (no key: Ink's dim) | Secondary text, effort, separators, unknown values |
| `border` | `#888888` | `#999999` | `subtle` | Box borders, empty bar cells |
| `claude` | `#D77757` | `#D77757` | `claude` | Brand accent: model name, pane headings |
| `success` | `#4EBA65` | `#2C7A39` | not used by the mod | Positive state |
| `warning` | `#FFC107` | `#966C1E` | `warning` | Warning state (≥ 70%) |
| `error` | `#FF6B80` | `#AB2B3F` | `error` | Critical state (≥ 90%) |
| `permission` | `#B1B9F9` | `#5769F7` | not used by the mod | Blue-violet role |
| `canvas` | `#0F0F0F` | `#F2F2F2` | not used by the mod | Design-file backdrop only. Not used in the mod |

The **Theme key** column says which Claude Code theme key each token is drawn with. The mod's token map
(`hooks/tokens.ts`) holds exactly these six: `claude`, `text`, `text-dim`, `border`, `warning`, `error`.

Do not hardcode hex values in components. Resolve every color through the token map.

### Text styles (variants)

| Style | Color |
| --- | --- |
| regular | `text` |
| bold | `text` + bold |
| dim | `text-dim` |
| claude | `claude` |
| inverse | `surface` text on a `text` background |

## Glyphs

| Group | Glyphs |
| --- | --- |
| dots | `⏺ ● ◐ ○` |
| rules | `│ ─ ━ ╭ ╮ ╰ ╯ ·` |
| branch | `⎿` |
| bars | `▰ ▱ █ ░` |
| misc | `↻ ✓ ✗ ⚠ ▲` |

### Bar glyphs (decided)

Option **B**: `━` filled, `─` empty. Options A (`▰▱`) and C (`█░`) were compared and rejected.
Bars are drawn from glyphs inside `Box`/`Text`, never with `Progress`.

- `filled` = `round(pct / 100 × size)` cells, drawn in the state color.
- `empty` = the remaining cells, drawn in `border`. When `filled` equals `size`, there are no empty cells.
- Unknown state: all empty cells plus ` —` in `text-dim`.

## Components

Each component is a FigCraft component or component set. Variant names are the prop names used in code.

### Separator
`│` or `·`, padded by one space each side (3 cells), in `text-dim`.

### ModelBadge
Variants: `effort` = `none` | `low` … `max`.
- `model` text (e.g. `Opus 5.5`) in `claude`.
- `effort` text (` · high`) in `text-dim`. Absent when `effort=none`.
- Model names: Opus, Sonnet, Haiku, Fable, or a custom name.

### Meter
Variants: `size` = `5` | `10` | `20` cells × `state` = `normal` | `warning` | `critical` | `unknown`.
Layout: `filled` + `empty` + ` pct`.

| State | Rule | Filled and pct color |
| --- | --- | --- |
| normal | < 70% | `text` |
| warning | ≥ 70% | `warning` |
| critical | ≥ 90% | `error` |
| unknown | no data | none. `empty` + ` —` in `text-dim` |

Example (size 10): `━━━━━━──── 58%`.

### LimitChip
Label `5h` | `7d` | `spend`, a ` pct`, and an optional reset suffix (` ↻ 2h14m`).
Variants: `state` (normal, warning, critical) × `reset` (`on` | `off`).
The pct takes the state color. The label and reset are dim.

### CostChip
Variants: `kind` = `normal` | `unknown-price`.
- Normal: `~$1.42`.
- Unknown price: `~$1.42*`.

**Cost is always an estimate.** The `~` prefix is mandatory. Pane labels say `cost (est.)`.

### StatusRow
One row only. Composes ModelBadge, Separator, `ctx` + Meter, LimitChips and CostChip.
Variants: `width` = `full` | `medium` | `compact` | `minimal`.

| Variant | Drawn when | Content (sample data) | Cells |
| --- | --- | --- | --- |
| full | the full row fits | `Opus 5.5 · high │ ctx ━━━━━━──── 58% │ 5h 23% ↻ 2h14m  7d 41% ↻ 3d2h │ ~$1.42 list` | 82 |
| medium | full does not fit | Reset times dropped | 67 |
| compact | medium does not fit | Bar shrinks 10 → 5 cells, cost dropped | 48 |
| minimal | compact does not fit | `Opus 5.5 │ 58% │ 5h 23%`: no effort, no bar | 23 |

**Rule: draw the widest variant that fits the columns.** The widths are not fixed breakpoints: they
depend on the data (the sample above is shown). With the sample data, 80 columns draws `medium` because
`full` needs 82 cells. Frames 08a–d show 120 / 80 / 60 / 40 columns.
If even `minimal` does not fit, the row is the model name alone, cut to the columns and ended with `…`.

Two `LimitChip`s sit next to each other with a two-space gap, not a separator.

#### Responsive collapse (drop order)
`full` → drop reset times → shrink bar 10 → 5 cells → drop the cost segment → drop the bar (keep %) → `minimal`.

### PaneSection
Heading plus label/value rows inside a `╭─╮` box. Border is `border`, heading is `claude` bold, labels are `text-dim`, values are `text`.
Sections in the detail pane, in order:

| Section | Rows |
| --- | --- |
| Model | model, effort, window |
| Context window | used (Meter), tokens (`116k / 200k`) |
| Plan limits | 5-hour (Meter), resets, 7-day (Meter), resets |
| Session | cost (est.) |

The pane has no `auto-compact` row (the mod has no data source for it) and no `cache hit`
row (the API has no hit rate). Do not add rows the API cannot fill.

### Toast
One variant. The toast takes the engine's style: the mod cannot set its color (`ToastOptions` has no color),
so the design uses `text` and no warning/critical colors. The message is the same line in both cases:
- Context: `▲ context 91% full · auto-compact soon`
- Limit: `▲ 5h limit at 94% · resets in 48m`

Drawn as a three-row box with the rounded box-drawing corners, no corner radius:

```
╭───────────────────────────────────╮
│ ▲ 5h limit at 94% · resets in 48m │
╰───────────────────────────────────╯
```

The box is the message plus 4 cells wide. Toasts appear once per crossing of 90%, never repeat while the value stays above it.

## Icon

One shared icon for the whole collection (`assets/icon.png`, 1024 × 1024). Each mod ships its own byte-identical copy at
`mods/<name>/.claude-plugin/icon.png`, because an installed plugin only contains its own folder.
FigCraft frame: `claude-code-mods/icon` (section **Icon**, Design System page).

- Background `surface`. Built on the cell grid at 96 px per "pixel" (12 × the 8 px cell).
- A stepped `>` prompt chevron in `text` (5 pixels) and a block cursor in `claude` (2.5 pixels wide), the way a terminal draws a prompt.
- No gradients, radii, shadows or text. No Anthropic logos or artwork.
- Must stay readable at 64 px. Per-mod icons are not used; do not add a mod-specific mark.

## Screens

Full terminal frames (120 × 36 cells unless noted) with a realistic transcript above the prompt. The status line sits directly under the prompt, above the `? for shortcuts` hint.

| ID | Screen |
| --- | --- |
| 01 | Subscription user, normal usage, 120 cols |
| 02 | API-key user: cost shown, no limits |
| 03 | Warning: ctx 78%, 5h 78% |
| 04 | Critical (5h 94%) with toast at the top right |
| 05 | Beside a user's own `statusLine` output (the user's line stays above, ours below) |
| 06 | Fresh session, no data yet: unknown meters (`—`) |
| 07 | Detail pane `/meter`, 170 cols, docked at the right of the chat |
| 08a–d | Responsive collapse at 120 / 80 / 60 / 40 cols |
| L1–L3 | Light theme: normal, critical + toast, detail pane |

## Behavior rules the design depends on

- Thresholds: warning at ≥ 70%, critical at ≥ 90%.
- Update on the `session.measure` event. Never poll on a timer.
- Show one status-line row only. Preserve the user's own `statusLine` output via `next(e)`.
- Detail pane needs ≥ 144 columns, and opens or closes with the slash command.
- Cost is labelled as an estimate, always.
- Never use Anthropic logos or artwork.

## Rules for changing the design

1. Edit the FigCraft file first and snap everything to the 8 × 18 grid.
2. Reuse variable and component names so they map to token and prop names in code.
3. Update this document in the same change.
4. Get user approval before changing the UI of a shipped mod.
