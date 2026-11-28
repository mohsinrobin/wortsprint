#!/usr/bin/env bash
# Puts a released version live: makes main's files equal to a version tag and
# pushes, which runs the deploy. Nothing is deleted from history, so every
# switch can be switched back. See docs/RELEASES.md.
#   scripts/switch-version.sh v1   # the version before 28 November 2026
#   scripts/switch-version.sh v2   # the version with the daily goal and Tagesquiz
set -euo pipefail
tag="${1:?Usage: scripts/switch-version.sh <tag>, for example v1 or v2}"

git fetch origin --tags --quiet
git rev-parse --verify --quiet "refs/tags/$tag^{commit}" >/dev/null || { echo "No tag '$tag'. Versions: $(git tag -l 'v[0-9]*' | tr '\n' ' ')"; exit 1; }
[ -z "$(git status --porcelain)" ] || { echo "This folder has uncommitted changes. Commit or stash them first."; exit 1; }
[ "$(git branch --show-current)" = main ] || { echo "Run this in a folder that has main checked out (git switch main)."; exit 1; }
git pull --ff-only --quiet origin main

# Every tracked file is set to the tag's version; files the tag does not have are removed.
git restore --source="$tag" --staged --worktree -- :/
if git diff --cached --quiet; then echo "main already has the files of $tag. Nothing to do."; exit 0; fi
git commit --quiet -m "Put $tag live" -m "Restores the files of tag $tag with scripts/switch-version.sh."
echo "Ready to deploy: $(git log --oneline -1)"

read -r -p "Push to main now? Testers get $tag within about a minute. [y/N] " ok
if [ "$ok" != y ]; then
  echo "Not pushed. To drop this commit: git reset --hard origin/main"
  exit 0
fi
git push --quiet origin main
echo "Pushed. Follow the deploy with: gh run watch"
