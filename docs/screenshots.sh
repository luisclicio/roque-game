#!/usr/bin/env bash
# Capture the actual UI with a deterministic local peer. No invitation data is published.
set -euo pipefail
cd "$(dirname "$0")/.."
browser() { agent-browser --session "roque-docs-$$" "$@"; }
port=${PORT:-8176}
base="http://127.0.0.1:$port"
bun scripts/serve.js "$port" &
server=$!
trap 'kill "$server" 2>/dev/null || true; browser close >/dev/null' EXIT
sleep 1
kill -0 "$server"
shot() {
  browser eval 'document.activeElement.blur(); window.scrollTo(0,0); document.querySelector("aside")?.scrollTo(0,0)' >/dev/null
  browser wait 680 >/dev/null
  browser screenshot "$PWD/docs/screenshots/$1.png"
}
action() { browser click "[data-action=$1]"; }
move() { browser click "[data-square=$1]"; browser click "[data-square=$2]"; }
opponent() {
  local data
  data=$(bun -p 'Array.from(process.argv[1],s=>String(s.charCodeAt(0)).padStart(3,"0")).join("")' "$1")
  browser eval "window.receive('$data')"
}
browser open "$base/"
browser set viewport 390 900
shot home
action solo
shot solo
action back
browser click '.utilities [data-action=about]'
browser wait '.collection svg'
browser screenshot --full "$PWD/docs/screenshots/about.png"
browser click '.about nav a'
browser wait '[data-action=learn]'
action learn
action guide
action guide-3
shot pieces
action learn
move e2 e4
action task-1
browser click '[data-square=e4]'
shot capture
browser select '#exercise' 10
move e2 e4
action reply
shot opening
browser open "$base/tests/simulated.html"
action friends
action create
action host
browser wait textarea
opponent '{"type":"open"}'
move e2 e4
opponent '{"type":"move","round":1,"ply":2,"from":12,"to":28}'
move g1 f3
opponent '{"type":"move","round":1,"ply":4,"from":1,"to":18}'
move f1 c4
opponent '{"type":"move","round":1,"ply":6,"from":5,"to":26}'
move d2 d3
opponent '{"type":"move","round":1,"ply":8,"from":6,"to":21}'
shot match
browser set viewport 1280 800
shot desktop
browser set viewport 390 900
opponent '{"type":"resign","round":1,"ply":8}'
shot victory
# The install prompt uses the same invitation-free screenshots as the README.
mkdir -p src/screenshots
cp docs/screenshots/{desktop,match,opening}.png src/screenshots/
