#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
port=${PORT:-8263}
browser(){ agent-browser --session "roque-offline-$$" "$@"; }
cleanup(){
  if [[ -n "${server:-}" ]]; then kill "$server" 2>/dev/null || true; fi
  browser close >/dev/null
}
trap cleanup EXIT
bun scripts/serve.js "$port" &
server=$!
sleep 1
kill -0 "$server"
browser open "http://127.0.0.1:$port/?pwa"
browser wait --fn '!!navigator.serviceWorker.controller'
browser set viewport 390 844
browser wait '[data-install]'
browser eval 'const promptEvent = new Event("beforeinstallprompt",{cancelable:true});promptEvent.prompt=()=>window.promptCalled=true;window.dispatchEvent(promptEvent)'
browser click '[data-install]'
browser wait --fn 'window.promptCalled===true'
browser click '[data-install]'
browser wait '.install-help'
browser click '.install-help button'
browser eval 'window.dispatchEvent(new Event("appinstalled"))'
browser wait --fn 'document.querySelector("[data-install]").offsetWidth===0'
kill "$server"
wait "$server" || true
server=""
browser reload
browser wait "[data-action=solo]"
browser click "[data-action=solo]"
browser click "[data-action=black]"
browser wait "button[data-square=e7]"
browser click "[data-square=e7]"
browser click "[data-square=e5]"
browser wait --fn 'document.querySelectorAll(".moves div").length === 2'
browser click "[data-action=confirm]"
browser click "[data-action=resign]"
browser click "[data-action=rematch]"
browser wait "button[data-square=e2]"
browser reload
browser wait '[data-action=learn]'
browser click '.utilities a'
browser wait --text 'Sobre o Roque'
browser wait --fn 'document.querySelectorAll(".collection svg").length===6 && document.documentElement.scrollWidth<=innerWidth'
browser click '.about nav a'
browser wait '[data-action=learn]'
browser click '[data-action=learn]'
browser click '[data-square=e2]'
browser click '[data-square=e4]'
browser wait --text 'Você avançou'
browser eval 'Promise.all([import("./vendor/qr/index.js"),import("./vendor/qr/decode.js")]).then(()=>true)'
