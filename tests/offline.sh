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
browser eval 'const promptEvent = new Event("beforeinstallprompt",{cancelable:true});promptEvent.prompt=()=>window.promptCalled=true;promptEvent.userChoice=Promise.resolve({outcome:"dismissed"});window.dispatchEvent(promptEvent)'
browser click '[data-install]'
browser wait '.install-help [data-confirm-install]'
browser wait --fn '!window.promptCalled && !document.querySelector(".install-help select")'
browser click '[data-confirm-install]'
browser wait --fn 'window.promptCalled===true && !document.querySelector(".install-help") && !document.querySelector("[data-install]").disabled'
browser click '[data-install]'
browser wait '.install-help'
browser wait --fn 'document.querySelector("[data-confirm-install]").hidden && !document.querySelector(".install-help select")'
browser eval 'history.back()'
browser wait --fn '!document.querySelector("dialog[open]") && !history.state?.roque'
browser eval 'const failedPrompt=new Event("beforeinstallprompt",{cancelable:true});failedPrompt.prompt=async()=>{throw Error("Unavailable")};window.dispatchEvent(failedPrompt)'
browser click '[data-install]'
browser wait '.install-help[open]'
browser click '[data-confirm-install]'
browser wait --fn 'document.querySelector("[data-confirm-install]").hidden'
browser eval 'window.dispatchEvent(new Event("appinstalled"))'
browser wait --fn '!document.querySelector("dialog[open]") && !history.state?.roque'
browser wait --text 'Roque instalado.'
browser wait --fn 'document.querySelector("[data-install]").offsetWidth===0'
kill "$server"
wait "$server" || true
server=""
browser reload
browser wait "[data-action=solo]"
browser click "[data-action=solo]"
browser click "[data-action=color1]"
browser click "[data-action=start]"
browser wait "button[data-square=e7]"
browser click "[data-square=e7]"
browser click "[data-square=e5]"
browser wait --fn 'document.querySelectorAll(".log span").length === 2'
browser eval 'history.back()'
browser wait '[data-action=resume]'
browser eval 'history.back()'
browser wait 'button[data-square=e7]'
browser click "[data-action=options]"
browser click "[data-action=confirm]"
browser click "[data-action=resign]"
browser click "[data-action=rematch]"
browser wait "button[data-square=e2]"
browser reload
browser wait '[data-action=learn]'
browser eval 'window.originalMain=document.querySelector("main");window.startLength=history.length;true'
browser click '.utilities [data-action=about]'
browser wait --fn 'location.hash==="#sobre" && history.state?.roque && window.originalMain===document.querySelector("main")'
browser eval 'history.back()'
browser wait '[data-action=learn]'
browser eval 'history.forward()'
browser wait '.about'
browser wait --fn 'window.originalMain===document.querySelector("main")'
browser wait --text 'Sobre o Roque'
browser wait --fn 'document.querySelectorAll(".collection svg").length===6 && document.documentElement.scrollWidth<=innerWidth'
browser click '.about nav a'
browser wait '[data-action=learn]'
browser wait --fn '!history.state?.roque && !location.hash'
browser click '[data-action=learn]'
browser click '[data-action=guide]'
browser click '[data-action=guide-1]'
browser eval 'history.back()'
browser wait '[data-action=guide]'
browser wait --fn 'history.length<=window.startLength+1 && history.state?.roque'
browser click '[data-square=e2]'
browser click '[data-square=e4]'
browser wait --text 'Você avançou'
browser eval 'Promise.all([import("./vendor/qr/index.js"),import("./vendor/qr/decode.js")]).then(()=>true)'
browser eval 'history.back()'
browser wait '.utilities'
browser open "http://127.0.0.1:$port/about.html"
browser wait '.about'
browser wait --fn 'location.hash==="#sobre" && location.pathname==="/"'
browser reload
browser wait '.about'
browser eval 'history.back()'
browser wait '.utilities'
browser wait --fn '!history.state?.roque && !location.hash'
