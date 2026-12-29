#!/usr/bin/env bash
# End-to-end smoke test with two isolated browser sessions and real WebRTC.
set -euo pipefail
cd "$(dirname "$0")/.."
host() { agent-browser --session "roque-host-$$" "$@"; }
guest() { agent-browser --session "roque-guest-$$" "$@"; }
cleanup() {
  host close >/dev/null 2>&1 || true
  guest close >/dev/null 2>&1 || true
  if [[ -n "${server:-}" ]]; then kill "$server" 2>/dev/null || true; fi
}
trap cleanup EXIT
host open about:blank
port="${PORT:-8042}"
url="http://127.0.0.1:$port/"
if [[ "${1:-}" == "--simulated" ]]; then
  url+="tests/simulated.html"
  echo "Simulated transport (no WebRTC)"
fi
relay() {
  if [[ "$url" == *simulated.html ]]; then
    local payload
    payload=$("$1" eval 'window.outbox.shift()')
    payload=${payload//\"/}
    [[ "$payload" =~ ^[0-9]+$ ]] || return 1
    "$2" eval "window.receive('$payload')"
  fi
}
wait_for_link() {
  "$1" wait --fn 'document.querySelector("textarea[readonly]") !== null || document.querySelector("h1")?.textContent === "Não foi possível conectar"'
  if [[ $("$1" get count 'textarea[readonly]') != 1 ]]; then
    "$1" get text .copy >&2
    exit 1
  fi
}
bun scripts/serve.js "$port" &
server=$!
sleep 1
kill -0 "$server"
host open "$url"
host wait '[data-action=learn]'
for width in 320 390 768 960 1280; do
  host set viewport "$width" 850
  host wait --fn 'document.documentElement.scrollWidth <= innerWidth && document.querySelectorAll(".cell").length===64 && Math.abs(document.querySelector(".board").offsetWidth-document.querySelector(".board").offsetHeight)<2'
done
host click '[data-action=learn]'
host click '[data-square=e2]'
host press ArrowUp
host press Enter
host wait --text 'Você avançou uma casa'
for pair in e4d5 b1c3 c1f4 a2h2 d4d7 e1f2 c1e3 e1g1 g6g7; do
  host click '[data-action^=task-]'
  host click "[data-square=${pair:0:2}]"
  host click "[data-square=${pair:2:2}]"
done
host wait --text 'Xeque-mate!'
host click '[data-action=task-10]'
for pair in e2e4 g1f3 f1c4 e1g1; do
  host click "[data-square=${pair:0:2}]"
  host click "[data-square=${pair:2:2}]"
  if [[ "$pair" != e1g1 ]]; then host click '[data-action=reply]'; fi
done
host wait --text 'Abertura concluída!'
host click '[data-action=home]'
start_match() {
  host click '[data-action=host]'
  wait_for_link host
  offer=$(host get value textarea)
  guest open about:blank
  guest open "$offer" >/dev/null
  guest set viewport 390 844
  if [[ ${1:-} == online ]]; then guest wait --text 'Cloudflare'; fi
  guest click '[data-action=accept]'
  wait_for_link guest
  answer=$(guest get value textarea)
  host click '[data-action=answer]'
  host fill textarea "$answer" >/dev/null
  host click '[data-action=connect]'
  relay host guest
  host wait 'button[data-square=e2]'
}
move() {
  local player=$1 opponent=$2 from=$3 to=$4
  "$player" wait "button[data-square=$from]"
  "$player" click "[data-square=$from]"
  "$player" click "[data-square=$to]"
  relay "$player" "$opponent"
}
start_match
host set viewport 568 320
host wait --fn 'document.querySelector(".board").getBoundingClientRect().bottom <= innerHeight && document.documentElement.scrollWidth <= innerWidth'
host set viewport 1280 720
host click '[data-square=e2]'
host wait --fn 'document.querySelectorAll(".target").length===2'
host click '[data-square=e5]'
host wait --text 'Escolha uma das casas marcadas'
host click '[data-square=e2]'
host wait --fn 'document.querySelectorAll(".target").length===0'
move host guest e2 e4
move guest host e7 e5
host wait --text 'e5'
host wait --fn 'getComputedStyle(document.querySelector(".cell.hot")).backgroundColor === "rgb(193, 250, 96)"'
host click '[data-action=confirm]'
host click '[data-action=resume]'
host wait --text 'Sua vez'
host click '[data-action=confirm]'
host click '[data-action=resign]'
relay host guest
guest wait --text 'Você venceu'
host wait --text 'Você desistiu'
host click '[data-action=home]'
host wait --fn '!document.querySelector("#online").checked'
if [[ "$url" == *simulated.html ]]; then
  host set viewport 390 844
  host click '#online'
  host wait --text 'Cloudflare'
  start_match online
  host wait --text 'Internet'
  guest wait --text 'Internet'
else
  start_match
fi
move host guest f2 f3
move guest host e7 e5
move host guest g2 g4
move guest host d8 h4
host wait --text 'Você perdeu'
guest wait --text 'Você venceu'
host wait '.warning[data-square=e1]'
guest wait '.warning[data-square=e1]'
host wait --fn 'document.querySelectorAll("button.cell").length===0'
host errors
guest errors
