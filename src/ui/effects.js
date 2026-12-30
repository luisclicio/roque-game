let audio;
function clickSound(capture) {
  try {
    audio ??= new AudioContext();
    const o = audio.createOscillator(),
      gain = audio.createGain();
    o.frequency.value = capture ? 220 : 410;
    gain.gain.value = 0.08;
    gain.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + 0.07);
    o.connect(gain).connect(audio.destination);
    o.start();
    o.stop(audio.currentTime + 0.08);
  } catch {}
}

export function effects(root, prefs, move, dropped = false) {
  if (prefs.sound) clickSound(move.san.includes("x"));
  if (prefs.vibration) root.ownerDocument.defaultView.navigator.vibrate?.(30);
  if (
    dropped ||
    !prefs.animation ||
    root.ownerDocument.defaultView.matchMedia?.(
      "(prefers-reduced-motion: reduce)",
    ).matches
  )
    return;
  const cell = (i) => root.querySelector('[data-index="' + i + '"]');
  const target = cell(move.to),
    source = cell(move.from);
  if (!source || !target) return;
  const a = source.getBoundingClientRect(),
    b = target.getBoundingClientRect();
  target
    .querySelector("svg")
    ?.animate?.(
      [
        { transform: "translate(" + (a.x - b.x) + "px," + (a.y - b.y) + "px)" },
        { transform: "none" },
      ],
      { duration: 170 },
    );
}
export function enableDrag(root, controller) {
  let drag;
  root.addEventListener("pointerdown", (e) => {
    const el = e.target.closest("button.cell");
    if (
      !el ||
      !root.classList.contains("play") ||
      !controller().match.game.moves.some((m) => m.from === +el.dataset.index)
    )
      return;
    drag = { el, x: e.clientX, y: e.clientY, id: e.pointerId };
    el.setPointerCapture(e.pointerId);
  });
  root.addEventListener("pointermove", (e) => {
    if (!drag || drag.id !== e.pointerId) return;
    const dx = e.clientX - drag.x,
      dy = e.clientY - drag.y;
    if (Math.hypot(dx, dy) < 6) return;
    drag.active = true;
    drag.el.style.zIndex = 8;
    drag.el.querySelector("svg").style.transform =
      "translate(" + dx + "px," + dy + "px)";
  });
  root.addEventListener("pointerup", (e) => {
    if (!drag) return;
    const d = drag;
    drag = null;
    if (!d.active) return;
    d.el.querySelector("svg").style.transform = "";
    d.el.style.zIndex = "";
    const target = root.ownerDocument
      .elementFromPoint(e.clientX, e.clientY)
      ?.closest("button.cell");
    const play = controller();
    if (!play) return;
    const from = +d.el.dataset.index;
    if (target && target !== d.el) play.drop(from, +target.dataset.index);
    else {
      play.selected = from;
      play.render();
    }
  });
  root.addEventListener("pointercancel", () => {
    if (!drag) return;
    drag = null;
    controller()?.render();
  });
}
