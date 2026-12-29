#!/usr/bin/env bash
set -eu
dir=$(mktemp -d)
browser(){ agent-browser --session "roque-cards-$$" "$@"; }
trap 'browser close' EXIT
bun scripts/cards.js "$dir"
for page in home about; do
  browser open "file://$dir/$page-og.html"
  browser set viewport 1200 630
  browser screenshot "$PWD/src/$page-og.png"
done
