# Contributing

## Add a mod

1. Design first: update `design/claude-code-mods.figcraft` and `DESIGN.md` (see `DESIGN.md`, "Rules for changing the design"). The `.figcraft` file is a zip, so git cannot diff it: for any frame you change, put a PNG of it in the pull request description.
2. Create `mods/<name>/` (kebab-case; the folder name, `plugin.json` name and marketplace name must match) with `.claude-plugin/plugin.json`, `hooks/`, `README.md`, `CHANGELOG.md` and `LICENSE` (a symlink to `../../LICENSE`).
3. Copy the shared icon: `cp assets/icon.png mods/<name>/.claude-plugin/icon.png` (a real copy; CI checks it matches).
4. Add one entry to `.claude-plugin/marketplace.json` (relative `source`, no `version` field) and one row to the mods table in `README.md`.

## Check before you commit

```
claude plugin validate . --strict
claude plugin validate mods/<name> --profile directory --strict
claude plugin test mods/<name>
npx -y -p typescript@5 tsc -p mods/<name>    # local only: needs the generated .claude-plugin/types/
```

## Release a mod

The version lives only in `mods/<name>/.claude-plugin/plugin.json`. Any change that ships needs a bump, or installed copies will not update.

1. Pick the version (patch: fix; minor: feature, or a breaking change before 1.0.0).
2. In one commit, change `plugin.json` `version`, add a `## [x.y.z] - YYYY-MM-DD` section to `mods/<name>/CHANGELOG.md`, and nothing else. Message: `release(<name>): vX.Y.Z`.
3. Merge to `main` through a pull request. CI must pass. Merging is the release: installers follow `main`.

To do steps 2 and 3 in one go, write the changelog section and run `scripts/release.sh <name> <version>`. It bumps the version, runs the checks and opens the PR.

There are no tags or GitHub Releases.
