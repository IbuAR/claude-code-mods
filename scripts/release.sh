#!/usr/bin/env bash
# Prepare a mod release: version bump + changelog check + verify + PR. main is protected, so
# the release ships when the PR is merged (installers follow main). No tags, no GitHub Releases.
#
#   scripts/release.sh <mod> <version>
#
# Before running, add a "## [<version>] - YYYY-MM-DD" section to mods/<mod>/CHANGELOG.md
# (leave it uncommitted).
set -euo pipefail
cd "$(git rev-parse --show-toplevel)"

die() { echo "error: $*" >&2; exit 1; }
confirm() { read -r -p "$1 [y/N] " a; [[ "$a" == [yY] ]] || die "aborted"; }
manifest_version() { python3 -c 'import json,sys;print(json.load(open(sys.argv[1]))["version"])' "$1"; }

mod="${1:-}"; version="${2:-}"
[[ -n "$mod" && -n "$version" ]] || die "usage: release.sh <mod> <version>"
[[ "$version" =~ ^[0-9]+\.[0-9]+\.[0-9]+$ ]] || die "version must look like 1.2.3"
dir="mods/$mod"
manifest="$dir/.claude-plugin/plugin.json"
changelog="$dir/CHANGELOG.md"
[[ -f "$manifest" ]] || die "no such mod: $mod"
command -v claude >/dev/null || die "claude CLI not found"
command -v gh >/dev/null || die "gh CLI not found"

[[ "$(git branch --show-current)" == "main" ]] || die "start from main"
git fetch origin main --quiet
[[ "$(git rev-parse HEAD)" == "$(git rev-parse origin/main)" ]] || die "main is not up to date with origin/main"
# Only the changelog may be dirty.
[[ -z "$(git status --porcelain | grep -v " $changelog\$" || true)" ]] || die "working tree has changes other than $changelog"
current="$(manifest_version "$manifest")"
[[ "$current" != "$version" ]] || die "plugin.json is already at $version"
grep -q "^## \[$version\]" "$changelog" || die "$changelog has no '## [$version]' section"

branch="release/$mod-v$version"
git switch -c "$branch"
python3 - "$manifest" "$version" <<'PY'
import re, sys
path, version = sys.argv[1:]
s = open(path).read()
s2, n = re.subn(r'("version"\s*:\s*")[^"]+(")', r'\g<1>' + version + r'\g<2>', s, count=1)
assert n == 1, "version field not found"
open(path, "w").write(s2)
PY
scripts/check-icons.sh
claude plugin validate . --strict
claude plugin validate "$dir" --profile directory --strict
claude plugin test "$dir"
git add "$manifest" "$changelog"
git commit -m "release($mod): v$version"
confirm "Push $branch and open a PR?"
git push -u origin "$branch"
gh pr create --base main --head "$branch" \
  --title "release($mod): v$version" \
  --body "Releases \`$mod\` v$version. Merging to main ships it: installers follow main."
echo "Merge the PR when CI is green. Then: claude plugin update $mod@ibuar to pick it up."
