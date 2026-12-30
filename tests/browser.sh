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
    "$1" get text .panel >&2
    exit 1
  fi
}
bun scripts/serve.js "$port" &
server=$!
sleep 1
kill -0 "$server"
host open "$url"
host wait '[data-action=learn]'
for size in 320x568 360x640 390x844 768x1024 960x850 1280x800; do
  host set viewport "${size%x*}" "${size#*x}"
  host wait --fn 'document.documentElement.scrollWidth <= innerWidth && document.documentElement.scrollHeight <= Math.max(innerHeight, Math.ceil(document.querySelector("main").getBoundingClientRect().bottom + scrollY)) && document.querySelectorAll(".cell").length===64 && Math.abs(document.querySelector(".board").offsetWidth-document.querySelector(".board").offsetHeight)<2'
done
host click '[data-action=learn]'
host click '[data-square=e2]'
host press ArrowUp
host press Enter
host wait --text 'Você avançou uma casa'
for pair in e4d5 b1c3 c1f4 a2h2 d4d7 e3f3 c1e3 e1g1 g6g7; do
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
# Feed rendered QR pixels into the other browser's camera input.
scan_code() {
  local sender=$1 receiver=$2 target=$3 img

  "$sender" wait --fn 'document.querySelector("img.code")?.naturalWidth > 0'
  img=$("$sender" eval 'document.querySelector("img.code").src')
  [[ $img =~ ^\"data:image/gif\;base64,[A-Za-z0-9+/=]+\"$ ]] || return 1
  printf "%s" "(async()=>{
    const img = new Image();
    img.src = $img;
    await img.decode();
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 800;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle='white';ctx.fillRect(0,0,800,800);
    ctx.drawImage(img,50,50,700,700);
    navigator.mediaDevices.getUserMedia = async () => {
      const stream = canvas.captureStream(5);
      window.cameraTrack = stream.getVideoTracks()[0];
      window.cameraTrack.requestFrame();
      const timer=setInterval(()=>window.cameraTrack.readyState==='ended'?clearInterval(timer):ctx.drawImage(img,50,50,700,700),100);
      return stream;
    };
  })()" | "$receiver" eval --stdin >/dev/null
  "$receiver" click "[data-action=$target]"
  "$receiver" wait --fn 'window.cameraTrack?.readyState==="ended"'
}

start_qr_match() {
  host click '[data-action=host]'
  wait_for_link host
  guest open "$url"
  guest click "[data-action=friends]"
  guest click '[data-action=join]'
  scan_code host guest scan-invite
  guest wait --text 'Cloudflare'
  guest click '[data-action=accept]'
  wait_for_link guest
  scan_code guest host scan-answer
  host wait 'button[data-square=e2]'
  relay host guest
}
check_share() {
  "$1" wait --fn '(() => {const image=document.querySelector("img.code"), field=document.querySelector("textarea");return image?.naturalWidth>0 && image.offsetWidth>0 && field.offsetWidth>0 && field.getBoundingClientRect().top>=image.getBoundingClientRect().bottom && document.documentElement.scrollWidth<=innerWidth})()'
  "$1" eval 'Object.defineProperty(navigator,"clipboard",{configurable:true,value:{writeText:async text=>{window.copied=text}}})' >/dev/null
  "$1" click '[data-action=copy]'
  "$1" wait --fn 'window.copied===document.querySelector("textarea").value && !!document.querySelector("img.code").offsetWidth'
}
start_match() {
  host click '[data-action=host]'
  wait_for_link host
  host eval 'window.initialOffer=document.querySelector("textarea").value;true'
  host click '[data-action=qr]'
  host wait 'dialog[open]'
  host eval 'history.back()'
  host wait --fn '!document.querySelector("dialog[open]") && document.querySelector("textarea")?.value===window.initialOffer'
  check_share host
  host click '[data-action=answer]'
  host eval 'history.back()'
  host wait --fn 'document.querySelector("textarea")?.value===window.initialOffer'
  offer=$(host get value textarea)
  guest open about:blank
  guest open "$offer" >/dev/null
  guest set viewport 390 844
  if [[ ${1:-} == online ]]; then guest wait --text 'Cloudflare'; fi
  guest click '[data-action=accept]'
  wait_for_link guest
  check_share guest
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
host click "[data-action=friends]"
host click "[data-action=create]"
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
host focus '[data-square=e2]'
host press Enter
host press ArrowUp
host press ArrowUp
host press Enter
relay host guest
host wait --fn 'document.activeElement.matches(".board")'
guest focus '[data-square=e7]'
guest press Enter
guest press ArrowUp
guest press ArrowUp
guest press Enter
relay guest host
host wait --fn 'document.activeElement.dataset.square==="e4" && [...document.querySelectorAll("button.cell")].filter(cell=>!cell.tabIndex).length===1'
host wait --text 'e5'
host wait --fn 'document.querySelectorAll(".cell.hot").length===2 && getComputedStyle(document.querySelector(".cell.hot")).backgroundColor === "rgb(145, 173, 108)"'
host eval 'history.back()'
host wait '[data-action=resume]'
host eval 'history.back()'
host wait --text 'Sua vez'
host click "[data-action=options]"
host click '[data-action=confirm]'
host click '[data-action=resign]'
relay host guest
relay guest host
guest wait --text 'Você venceu'
host wait --text 'Você desistiu'
host eval 'history.back()'
host wait "[data-action=friends]"
host click "[data-action=friends]"
host click "[data-action=create]"
host click "#guided"
host wait --fn '!document.querySelector("#online").checked'
if [[ "$url" == *simulated.html ]]; then
  host set viewport 390 844
  host click '#online'
  host wait --text 'Cloudflare'
  start_qr_match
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
# A rematch keeps the same connection and reverses colors.
guest click '[data-action=rematch]'
relay guest host
host wait --text 'Aceitar revanche'
host click '[data-action=rematch]'
relay host guest
guest wait 'button[data-square=e2]'
guest click '[data-square=e2]'
guest wait --fn 'document.querySelectorAll(".target,.capture,.marked,.tip").length===0'
guest click '[data-square=e4]'
relay guest host
host wait --text 'e4'
host wait --text "Sem guia"
move host guest e7 e5
guest wait --text 'e5'

# Small phones must keep the saved-game actions in reach.
host open about:blank
host open "$url"
host set viewport 320 568
host click '[data-action=solo]'
host wait --fn 'document.querySelector("[data-action=start]").getBoundingClientRect().bottom<=innerHeight'
host click '[data-action=start]'
host click '[data-action=options]'
host click '[data-action=save]'
host wait '[data-action=continue]'
host wait --fn 'document.querySelector(".utilities").getBoundingClientRect().bottom<=innerHeight && document.documentElement.scrollWidth<=innerWidth'
host click '[data-action=continue]'
host click '[data-square=e2]'
host click '[data-square=e4]'
host wait 'button[data-square=e2]'
host wait --fn 'document.querySelector(".bar").getBoundingClientRect().bottom<=innerHeight && document.querySelector(".last-move").offsetWidth>0'
