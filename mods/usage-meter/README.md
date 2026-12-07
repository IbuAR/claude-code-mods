# usage-meter

[![version](https://img.shields.io/badge/dynamic/json?url=https%3A%2F%2Fraw.githubusercontent.com%2FIbuAR%2Fclaude-code-mods%2Fmain%2Fmods%2Fusage-meter%2F.claude-plugin%2Fplugin.json&query=%24.version&label=version&color=D77757)](CHANGELOG.md)

A Claude Code mod that shows which model is answering and how much you have used, in the terminal status line, in the same quiet style as Claude Code itself.

```
Opus 5.5 · high │ ctx ━━━━━━──── 58% │ 5h 23% ↻ 2h14m  7d 41% ↻ 3d2h │ ~$1.42
```

- **Model and effort** of the main conversation.
- **Context window** fill, as a `━`/`─` bar.
- **Plan limits** (5-hour, 7-day, or a gateway spend limit) with when each resets. Hidden off a subscription.
- **Session cost**, always marked as an estimate (`~$`, and `*` when a model has no known price). On a Pro or Max plan usage isn't billed in dollars, so the figure is labelled `list` (priced at API list rates, not a charge). Hidden where there is no cost ledger, or with the `showCost` option off.

Colors follow your Claude Code theme: normal, `warning` from 70%, `error` from 90%. The percentage is always printed, so color is never the only signal.

The row narrows to fit the terminal: full, then without reset times, then a 5-cell bar without cost, then `Opus 5.5 │ 58% │ 5h 23%`, then the model alone. Your own `statusLine` command output stays above the meter.

## Install

```
/plugin marketplace add IbuAR/claude-code-mods
/plugin install usage-meter@ibuar
```

Update with `/plugin update usage-meter@ibuar`. Versions follow semver; see [CHANGELOG.md](CHANGELOG.md).

## Options

- `showCost` (default on): turn the cost figure off in the status line and the pane.

## Commands

- `/meter` opens a pane with the full breakdown (model, context, each limit and its reset, cost estimate).
- A toast appears once when the context window or a limit first crosses 90%, and again only after it has dropped below 90%.

## Develop

```
claude plugin test mods/usage-meter       # unit and hook tests
claude plugin validate mods/usage-meter   # manifest, types, hooks
claude --plugin-dir mods/usage-meter      # try it in a session
```

Pure logic lives in `hooks/format.ts`, `hooks/row.ts`, `hooks/pane.ts` and `hooks/alerts.ts`; `hooks/register.tsx` only wires engine events to them. Spec and plan: `tasks/archive/usage-meter/`.
