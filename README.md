# claude-code-mods

<img src="assets/icon.png" alt="" width="96" align="right">

[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![Claude Code: mod](https://img.shields.io/badge/claude%20code-mod-D77757)](https://claude.com/claude-code)
[![Supported: terminal](https://img.shields.io/badge/supported-terminal-lightgrey)](#install)
[![usage-meter version](https://img.shields.io/badge/dynamic/json?url=https%3A%2F%2Fraw.githubusercontent.com%2FIbuAR%2Fclaude-code-mods%2Fmain%2Fmods%2Fusage-meter%2F.claude-plugin%2Fplugin.json&query=%24.version&label=usage-meter&color=D77757)](mods/usage-meter/CHANGELOG.md)
[![CI](https://github.com/IbuAR/claude-code-mods/actions/workflows/ci.yml/badge.svg)](https://github.com/IbuAR/claude-code-mods/actions/workflows/ci.yml)

A collection of [Claude Code](https://claude.com/claude-code) mods: small changes to the terminal interface, such as status line meters and panes.

## Install

In Claude Code, add the marketplace once:

```
/plugin marketplace add IbuAR/claude-code-mods
```

Then install any mod from the table below:

```
/plugin install <mod>@ibuar
```

For example, `/plugin install usage-meter@ibuar`. Restart Claude Code to load it. To get updates later, run `/plugin update <mod>@ibuar`.

## Mods

| Mod | Install | What it does |
| --- | --- | --- |
| [usage-meter](mods/usage-meter) | `/plugin install usage-meter@ibuar` | Shows the model, context fill, plan limits and a session cost estimate in the status line, plus a `/meter` pane. |

Each mod has its own README with options and commands.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md). Design rules are in [DESIGN.md](DESIGN.md). To report a vulnerability, see [SECURITY.md](SECURITY.md).

## License

[MIT](LICENSE)
