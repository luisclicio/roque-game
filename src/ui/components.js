import { piece } from "./art.js";
const paths = {
  offline:
    "M3 3l18 18M5 6a15 15 0 0 0-3 2m7-3a15 15 0 0 1 13 3M5 12a11 11 0 0 1 5-2m5 0 4 2M8 16q4-3 8 0m-4 4h.01",
  players:
    "M2 20v-2a6 6 0 0 1 12 0v2 M8 4a3.5 3.5 0 1 0 .01 0M16 5a3 3 0 0 1 0 6m1 3q5 0 5 6",
  cpu: "M4 4h16v13H4zM8 21h8m-4-4v4M9 10v1m6-1v1",
  learn: "M2 6q5-2 10 1 5-3 10-1v13q-5-2-10 1-5-3-10-1ZM12 7v13",
  settings: "M3 6h4m4 0h10M3 18h10m4 0h4M7 4h4v4H7zM13 16h4v4h-4z",
  history: "M3 11a9 9 0 1 1 2 7M3 5v6h6m3-4v6l3 2",
  next: "M9 5l7 7-7 7",
  back: "M15 5l-7 7 7 7",
  undo: "M9 5l-6 6 6 6M3 11h10q8 0 8 8",
  flag: "M5 22V3q4-2 8 0t7 0v11q-3 2-7 0t-8 0",
  more: "M5 12h.1m6.9 0h.1m6.9 0h.1",
  close: "M5 5l14 14M5 19L19 5",
  check: "M4 12l5 5L20 6",
  info: "M12 3a9 9 0 1 0 .01 0M12 11v5m0-9v.5",
  install: "M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5",
  create: "M12 4v16M4 12h16",
  join: "M13 4h7v16h-7M3 12h12m-5-5 5 5-5 5",
  qr: "M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h3v3h4m-7 4h3m4 0h.01M21 14h.01",
  network:
    "M12 2a10 10 0 1 1-.01 0M2 12h20M12 2C6 7 6 17 12 22C18 17 18 7 12 2",
  guided: "M8 15Q1 8 8 4Q12 1 16 4Q23 8 16 15L15 17H9ZM10 21h4",
  coords: "M4 4h16v16H4ZM4 10h16M4 15h16M10 4v16M15 4v16",
  contrast: "M12 3a9 9 0 1 1-.01 0M12 3v18M15 6v12m3-10v8",
  animation: "M2 8h7M4 12h3M2 16h7M12 5l10 7-10 7z",
  sound: "M3 9h4l5-4v14l-5-4H3zM16 9q3 3 0 6m3-9q6 6 0 12",
  vibration: "M8 4h8v16H8zM4 7v10m16-10v10M1 10v4m22-4v4",
  confirm: "M4 4h16v16H4zM8 12l3 3 5-6",
  link: "M9 8l3-3a5 5 0 0 1 7 7l-3 3M15 16l-3 3a5 5 0 0 1-7-7l3-3M9 15l6-6",
  copy: "M9 9h12v12H9zM5 15H3V3h12v2",
  play: "M7 4l13 8-13 8z",
  error: "M12 3L2 21h20ZM12 10v4m0 3v.1",
  home: "M3 11l9-8 9 8M5 10v11h5v-7h4v7h5V10",
  save: "M4 3h13l4 4v14H4zM8 3v6h8V3M8 21v-7h9v7",
  again: "M4 10a8.5 8.5 0 1 1 1 7M4 4v6h6",
  review: "M10 3a7 7 0 1 1-.01 0M15 15l6 6M7 10h6m-3-3v6",
  shuffle:
    "M3 6h3c5 0 7 12 12 12h3m-3-3 3 3-3 3M3 18h3q2 0 4-3m4-6q2-3 4-3h3m-3-3 3 3-3 3",
  level: "M4 19v-3m5 3v-7m5 7V8m5 11V4",
  share: "M12 3v12M7 8l5-5 5 5M5 12H3v9h18v-9h-2",
  pieces: "M5 20q0-4 4-6l1-3a5 5 0 1 1 4 0l1 3q4 2 4 6zM9 14h6",
  clock: "M12 3a9 9 0 1 0 .01 0M12 7v5l3 2",
};
const icon = (k) =>
  `<svg class="symbol" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${k === "more" ? 3 : 1.75}" stroke-linejoin="round" stroke-linecap="round"><path d="${paths[k]}"/></svg>`;
const actions = {
  home: "home",
  back: "back",
  "host-ip": "qr",
  "local-ip": "network",
  "retry-online": "again",
  "retry-save": "save",
  "retry-local": "again",
  show: "back",
  join: "join",
  learn: "learn",
  host: "qr",
  qr: "qr",
  "scan-invite": "qr",
  "scan-answer": "qr",
  generate: "check",
  accept: "check",
  answer: "link",
  connect: "network",
  rematch: "again",
  resume: "play",
  confirm: "flag",
  decline: "close",
  advanced: "settings",
  save: "save",

  about: "info",
  invite: "qr",
  scan: "qr",
  verify: "check",
  link: "link",
  copy: "copy",
  paired: "check",
  error: "error",
  friends: "again",
  start: "play",
  continue: "play",
  commit: "check",
  cancel: "close",
  tips: "guided",
  settings: "settings",
  resign: "flag",
  finish: "flag",
  again: "again",
  replay: "review",
  prev: "back",
  color2: "shuffle",
};

function actionIcon(a) {
  if (a === "color0" || a === "color1")
    return '<span aria-hidden="true" class="swatch ' + a + '"></span>';
  return actions[a] ? icon(actions[a]) : "";
}
const btn = (a, text, cls = "", disabled = false) =>
  `<button type="button" data-action="${a}" class="${cls}" ${/^(level|color)\d$/.test(a) ? 'aria-pressed="' + (cls === "chosen") + '"' : ""} ${disabled ? "disabled" : ""}>${cls.includes("choice") ? "" : a === "back" && cls === "cta" ? icon("check") : actionIcon(a)}${text}${a === "next" ? icon("next") : ""}</button>`;
const mini = (a, k, label) =>
  `<button class="mini" aria-label="${label}" title="${label}" data-action="${a}">${icon(k)}</button>`;
const row = (a, k, t, d, primary = false) =>
  btn(
    a,
    icon(k) + `<span>${t}<small>${d}</small></span>` + icon("next"),
    "choice " + (primary ? "cta" : ""),
  );
const toggle = (k, t, prefs) =>
  `<label class="connection">${icon(k)}${t}<input role="switch" id="${k}" data-pref="${k}" type="checkbox" ${prefs[k] ? "checked" : ""}></label>`;
const group = (key, t, items, index) =>
  `<fieldset><legend>${icon(key === "level" ? "level" : "pieces")}${t}</legend><div class="group">${items.map((v, i) => btn(key + i, v, i === index ? "chosen" : "")).join("")}</div></fieldset>`;
const title = (t, d = "") => `<h1>${t}</h1>${d ? "<p>" + d + "</p>" : ""}`;
const mainButton = (key, t) => btn(key, t, "cta");
const labels = ["Iniciante", "Casual", "Intermediário", "Avançado"];
const brand =
  '<b class="brand"><span class="logo"><i></i><i></i><i></i><i></i></span>Roque</b>';
function result(g, s) {
  if (g.result.reason === "lost") return "Partida interrompida";
  return !g.result.winner
    ? "Empate"
    : g.result.winner === s
      ? "Você venceu"
      : g.result.reason === "resign"
        ? "Você desistiu"
        : "Você perdeu";
}
function clock(seconds) {
  return (
    Math.floor(seconds / 60) +
    " min " +
    String(seconds % 60).padStart(2, "0") +
    " s"
  );
}
const plies = (n) => n + (n === 1 ? " lance" : " lances");
const translated = (s) =>
  s.replace(/[RNBQK]/g, (c) => ({ R: "T", N: "C", B: "B", Q: "D", K: "R" })[c]);
function moves(g, index = g.history.length) {
  if (!g.history.length) return "<p>Nenhum lance ainda.</p>";
  return (
    '<div class="log">' +
    g.history
      .map(
        (m, i) =>
          (i % 2 ? "" : "<span>" + (i / 2 + 1) + ".</span>") +
          btn(
            "ply" + (i + 1),
            translated(m.san),
            i + 1 === index ? "chosen" : "",
          ),
      )
      .join("") +
    "</div>"
  );
}
function player(g, s, me, network, review = false) {
  const white = s === "w",
    p = g.position.board,
    active = !review && !g.result && g.position.side === s;
  const taken = g.history
    .map((move) => move.captured)
    .filter((piece) => piece && (piece === piece.toLowerCase()) === white);
  const values = { p: 1, n: 3, b: 3, r: 5, q: 9 };
  const diff = [...p].reduce(
    (sum, piece) =>
      sum +
      ((piece === piece.toUpperCase()) === white ? 1 : -1) *
        (values[piece.toLowerCase()] ?? 0),
    0,
  );
  return `<div class="player"><i class="${white ? "pale" : ""}">${piece(white ? "p" : "P")}</i><strong>${me ? "Você" : network ? "Oponente" : "Computador"}</strong><span class="taken">${taken.map(piece).join("")}${diff > 0 ? " +" + diff : ""}</span>${active ? "<b>" + (g.check ? "Xeque" : me ? "Sua vez" : network ? "Vez do oponente" : "Pensando…") + "</b>" : ""}</div>`;
}

export {
  brand,
  icon,
  mini,
  btn,
  row,
  toggle,
  group,
  title,
  mainButton,
  labels,
  translated,
  plies,
  moves,
  player,
  result,
  clock,
};
