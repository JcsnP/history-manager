#!/usr/bin/env bash
# Tags the current commit on main with the version in manifest.json, then pushes the tag.
set -euo pipefail
cd "$(dirname "$0")/.."

fail() { echo "Error: $1" >&2; exit 1; }

version=$(sed -n 's/^ *"version": *"\([0-9.]*\)".*/\1/p' manifest.json)
[ -n "$version" ] || fail "no version found in manifest.json."
tag="v$version"

[ "$(git branch --show-current)" = main ] || fail "switch to main first."
[ -z "$(git status --porcelain)" ] || fail "commit or stash your changes first."
grep -qxF "## $version" CHANGELOG.md || fail "CHANGELOG.md has no \"## $version\" section."
for file in *.js; do node --check "$file" || fail "$file has a syntax error."; done

git fetch --quiet origin main
[ "$(git rev-parse HEAD)" = "$(git rev-parse FETCH_HEAD)" ] || fail "main differs from origin/main. Pull or push first."

# Asks the remote, as a tag made elsewhere may not have been fetched.
remote_tag=$(git ls-remote --tags origin "refs/tags/$tag")
[ -z "$remote_tag" ] || fail "$tag is already on origin. Update the version in manifest.json."
! git rev-parse --quiet --verify "refs/tags/$tag" >/dev/null || fail "$tag exists locally but not on origin. Push it with: git push origin $tag"

git log -1 --format="$tag will point at %h %s"
read -r -p "Create and push $tag? [y/N] " answer || true
case "$answer" in
  y | Y) ;;
  *) echo "Nothing was tagged."; exit 1 ;;
esac

git tag -a "$tag" -m "History Manager $version"
git push origin "refs/tags/$tag"
echo "Pushed $tag."
