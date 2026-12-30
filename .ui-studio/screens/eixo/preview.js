import { InstallGuide } from "../../../src/ui/install-guide.js";
import paths from "./icons.json";
import {square} from "../../../src/chess/position.js";
import { Game } from "../../../src/chess/game.js";
import { Computer } from "../../../src/chess/computer.js";
import { Board, names } from "../../../src/ui/board.js";
import { piece } from "../../../src/ui/art.js";
import { TrainingController } from "../../../src/training/controller.js";
import { View } from "../../../src/ui/view.js";
import { renderAbout } from "../../../src/about.js";
import qr from "../../../src/vendor/qr/index.js";

const root = document.querySelector("main"),
  board = new Board(),
  bot = new Computer();
class LessonView extends View {
  render(...args) {
    super.render(...args);
    root.classList.toggle("plain",!prefs.coords);
    root.classList.toggle("contrast",prefs.contrast);
    const controls = {
      undo: "undo",
      guide: "pieces",
      home: "home",
      reply: "next",
      repeat: "again",
      hint: "guided",
      choose: "check",
      learn: "back",
    };
    for (const button of this.root.querySelectorAll(".actions [data-action]")) {
      const action = button.dataset.action;
      const name =
        controls[action] ||
        (action.startsWith("task-") || action.startsWith("guide-")
          ? "next"
          : null);
      if (name) button.insertAdjacentHTML("afterbegin", icon(name));
    }
  }
}
const training = new TrainingController(new LessonView(root));
const icon = (k) =>
  `<svg class="symbol" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${k === "more" ? 3 : 1.75}" stroke-linejoin="round" stroke-linecap="round"><path d="${paths[k]}"/></svg>`;
const actions = {
  install: "install",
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
  if (a === "waiting")
    return icon(view === "invite" && mode === "host" ? "qr" : "network");
  if (a === "home") return icon(view === "options" ? "save" : "home");
  if (a === "back")
    return icon(["resign", "moves"].includes(view) ? "play" : "check");
  if (a === "color0" || a === "color1")
    return '<span aria-hidden="true" class="swatch ' + a + '"></span>';
  if (a.startsWith("promote"))
    return (
      '<span class="promotion-piece" aria-hidden="true">' +
      piece(side === "w" ? a.at(-1).toUpperCase() : a.at(-1)) +
      "</span>"
    );
  return actions[a] ? icon(actions[a]) : "";
}
const btn = (a, text, cls = "", disabled = false) =>
  `<button type="button" data-go="${a}" class="${cls}" ${disabled ? "disabled" : ""}>${cls.includes("choice") ? "" : actionIcon(a)}${text}${a === "next" ? icon("next") : ""}</button>`;
const mini = (a, k, label) =>
  `<button class="mini" aria-label="${label}" title="${label}" data-go="${a}">${icon(k)}</button>`;
const row = (a, k, t, d, primary = false) =>
  btn(
    a,
    icon(k) + `<span>${t}<small>${d}</small></span>` + icon("next"),
    "choice " + (primary ? "cta" : ""),
  );
const toggle = (k, t) =>
  `<label class="connection">${icon(k)}${t}<input role="switch" data-pref="${k}" type="checkbox" ${prefs[k] ? "checked" : ""}></label>`;
const group = (key, t, items, index) =>
  `<fieldset><legend>${icon(key === "level" ? "level" : "pieces")}${t}</legend><div class="group">${items.map((v, i) => btn(key + i, v, i === index ? "chosen" : "")).join("")}</div></fieldset>`;
const title = (t, d = "") => `<h1>${t}</h1>${d ? "<p>" + d + "</p>" : ""}`;
const mainButton = (key, t) => btn(key, t, "cta");
const prefs = {
  guided: true,
  network: false,
  coords: true,
  contrast: false,
  confirm: false,
  animation: true,
  sound: false,
  vibration: false,
};
const labels = ["Iniciante", "Casual", "Intermediário", "Avançado"];
let view = "home",
  stack = [],
  game,
  side = "w",
  level = 1,
  shade = 0,
  selected = null,
  pending,
  notice = "",
  tips = true,
  timer,
  round = 0,
  score = [0, 0],
  started,
  review,
  network = false,
  drag,
  mode = "host";
let saved = null,
  archive = [];
const demo = [
  "e2e4",
  "e7e5",
  "g1f3",
  "b8c6",
  "f1c4",
  "f8c5",
  "c2c3",
  "g8f6",
  "d2d4",
  "e5d4",
  "c3d4",
  "c5b4",
  "b1c3",
  "f6e4",
];
function replay(moves) {
  const g = new Game();
  const index = (s) => (8 - Number(s[1])) * 8 + "abcdefgh".indexOf(s[0]);
  for (const m of moves)
    g.play(
      typeof m === "string" ? { from: index(m), to: index(m.slice(2)) } : m,
    );
  return g;
}
const sample = replay(demo);
function go(to, replace = false) {
  if (!replace && view !== to) stack.push(view);
  view = to;
  notice = "";
  paint();
  scrollTo(0, 0);
}
function home() {
  if (game && !game.result && !network)
    saved = { game, side, started, level, guided: prefs.guided };
  training.reset();
  stack = [];
  game = null;
  network = false;
  go("home", true);
}
function back() {
  if (view === "play" && pending) {
    pending = null;
    selected = null;
    return paint();
  }
  if (view === "play") return go("resign");
  if (view === "recover" || view === "recovered") return go("play", true);
  if (["ended", "lost", "rematch-refused", "rematch-declined"].includes(view))
    return home();
  if (view === "result") return home();
  if (view === "learn" && root.querySelector(".library"))
    return training.action("learn");
  const prev = stack.pop() || "home";
  if (prev === "home") return home();
  go(prev, true);
}
function start(pair = false, again = false) {
  network = pair;
  selected = pending = null;
  game = new Game();
  started = Date.now();
  tips = true;
  if (again) side = side === "w" ? "b" : "w";
  else {
    side = pair
      ? mode === "host"
        ? "w"
        : "b"
      : shade === 2
        ? Math.random() < 0.5
          ? "w"
          : "b"
        : shade
          ? "b"
          : "w";
    score = [0, 0];
    round = 0;
  }
  round++;
  stack = [];
  go("play", true);
}
const mine = () => game.position.side === side;
function commit(move) {
  const capture = game.position.board[move.to] !== " ";
  if (!game.play(move)) return;
  if (prefs.vibration) navigator.vibrate?.(25);
  if (prefs.sound) clickSound(capture);
  selected = pending = null;
  notice = "";
  if (game.result) return finish();
  paint();
  if (
    !dropped &&
    prefs.animation &&
    !matchMedia("(prefers-reduced-motion: reduce)").matches
  ) {
    const el = root.querySelector('[data-index="' + move.to + '"] svg');
    const unit = el?.parentElement.offsetWidth;
    el?.animate(
      [
        {
          transform:
            "translate(" +
            ((move.from % 8) - (move.to % 8)) * unit * (side === "w" ? 1 : -1) +
            "px," +
            ((move.from >> 3) - (move.to >> 3)) *
              unit *
              (side === "w" ? 1 : -1) +
            "px)",
        },
        { transform: "none" },
      ],
      { duration: 175, easing: "ease-out" },
    );
  }
}
let audio,
  dropped = false;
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
function select(i) {
  if (view !== "play" || !mine() || pending) return;
  const move = game.moves.find((m) => m.from === selected && m.to === i);
  if (move) {
    if (move.promotion || prefs.confirm) {
      pending = move;
      return paint();
    }
    return commit(move);
  }
  notice = "";
  if (selected === i) selected = null;
  else if (game.moves.some((m) => m.from === i)) selected = i;
  else if (selected === null) notice = "Escolha primeiro uma peça sua.";
  else notice = "Lance inválido.";
  paint();
}
function finish() {
  const won = game.result.winner;
  if (won) score[won === side ? 0 : 1]++;
  archive.unshift({
    game,
    side,
    duration: Math.round((Date.now() - started) / 1000),
    network,
  });
  if (!network) saved = null;
  stack = [];
  go("result", true);
}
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
const translated = (s) =>
  s.replace(/[RNBQK]/g, (c) => ({ R: "T", N: "C", B: "B", Q: "D", K: "R" })[c]);
function moves(g) {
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
            i + 1 === (view === "review" ? review.index : g.history.length)
              ? "chosen"
              : "",
          ),
      )
      .join("") +
    "</div>"
  );
}
function openReview(g, s, index) {
  review = { game: g, side: s, index };
  go("review");
}
function player(g, s, me) {
  const white = s === "w",
    p = g.position.board,
    active = view !== "review" && !g.result && g.position.side === s;
  const lost = (w) =>
    [..."ppppppppnnbbrrq"]
      .map((k) => (w ? k.toUpperCase() : k))
      .filter(
        (k, i, arr) =>
          arr.slice(0, i + 1).filter((x) => x === k).length >
          p.split(k).length - 1,
      );
  const value = (arr) =>
    arr.reduce(
      (n, k) => n + { p: 1, n: 3, b: 3, r: 5, q: 9 }[k.toLowerCase()],
      0,
    );
  const taken = lost(!white),
    diff = value(taken) - value(lost(white));
  return `<div class="player"><i class="${white ? "pale" : ""}">${piece(white ? "p" : "P")}</i><strong>${me ? "Você" : network ? "Oponente" : "Computador"}</strong><span class="taken">${taken.map(piece).join("")}${diff > 0 ? " +" + diff : ""}</span>${active ? "<b>" + (g.check ? "Xeque" : me ? "Sua vez" : "Pensando…") + "</b>" : ""}</div>`;
}
function hasMatch() {
  return (
    Boolean(game) &&
    (["recover", "recovered", "lost", "ended"].includes(view) ||
      view.startsWith("rematch-") ||
      ["play", "resign", "result", "review", "moves", "options"].includes(view))
  );
}
function table() {
  const live = hasMatch();
  const g =
    view === "review"
      ? replay(review.game.history.slice(0, review.index))
      : live
        ? game
        : view === "home"
          ? replay(demo.slice(0, 8))
          : new Game();
  const s = view === "review" ? review.side : live ? side : "w";
  const last = g.history.at(-1);
  const active = view === "play" && mine();
  const cells = board.render({
    pos: g.position.board,
    flip: s === "b",
    interactive: active,
    hot: last ? [last.from, last.to] : [],
    marks: active && selected != null ? [selected] : [],
    warning: g.check
      ? g.position.board.indexOf(g.position.side === "w" ? "K" : "k")
      : null,
    dots:
      active && prefs.guided
        ? g.moves.filter((m) => m.from === selected).map((m) => m.to)
        : [],
  });
  return (
    '<div class="stage">' +
    (live ? player(g, s === "w" ? "b" : "w", false) : "") +
    cells +
    (live ? player(g, s, true) : "") +
    "</div>"
  );
}
const brand =
  '<b class="brand"><span class="logo"><i></i><i></i><i></i><i></i></span>Roque</b>';
const status = () =>
  network
    ? "Partida simulada · Rodada " + round
    : labels[level] + " · Rodada " + round;
function scenarioPanel(frame) {
  const field = frame.field
    ? '<input id="example-field" aria-label="' +
      frame.title +
      '" value="' +
      frame.field +
      '">'
    : "";
  const lens = frame.scan
    ? '<div class="camera-demo">' + icon("qr") + "Leitor simulado</div>"
    : "";
  return (
    title(frame.title, frame.body) +
    (frame.qr ? '<img class="code" alt="QR Code de exemplo" src="' + qr("Roque Demo", "data-url", { border: 4, scale: 6 }) + '">' : "") +
    field +
    lens +
    frame.actions
      .map(([label, dest, k], i) =>
        btn("scene:" + dest, icon(k) + label, i === 0 ? "cta" : ""),
      )
      .join("")
  );
}
function scenario(dest) {
  if (dest === "home" || (dest === "friends" && game)) {
    home();
    if (dest === "friends") go("friends");
    return;
  }
  if (dest === "lost" && game && !game.result) {
    game.result = { reason: "lost" };
    archive.unshift({
      game,
      side,
      duration: Math.round((Date.now() - started) / 1000),
      network,
    });
  }
  if (dest === "rematch-start") return start(true, true);
  if (dest === "pair-after") return go("play", true);
  if (dest === "line-2") return openReview(game, side, game.history.length);
  if (dest === "reading") return go("reading");
  if (dest.startsWith("accept")) {
    prefs.guided = !dest.endsWith("-free");
    prefs.network = dest.includes("-online");
    mode = "guest";
    return go("accept");
  }
  if (["invite", "ip-invite", "response", "response-free"].includes(dest))
    return go("invite");

  if (dest.startsWith("pair-black")) return start(true);
  if (dest === "learn") training.reset();
  if (dest === "create") mode = "host";
  if (dest === "join") mode = "guest";
  if (dest === "recovered") return go("recovered", true);
  if (["lost", "ended", "rematch-refused", "rematch-declined"].includes(dest))
    stack = [];
  go(dest);
}
function panel() {
  switch (view) {
    case "home":
      return (
        title("Vamos jogar?", "Escolha como quer jogar hoje.") +
        (saved
          ? row(
              "continue",
              "history",
              "Continuar partida",
              "Contra o computador",
              true,
            )
          : "") +
        row(
          "friends",
          "players",
          "Jogar com alguém",
          "Na mesma rede ou pela internet",
          !saved,
        ) +
        row(
          "solo",
          "cpu",
          "Contra o computador",
          "Escolha a cor e a dificuldade",
        ) +
        row(
          "learn",
          "learn",
          "Aprender a jogar",
          "Treine com exercícios guiados",
        ) +
        "<footer>" +
        btn("history", icon("history") + "Minhas partidas", "link") +
        btn("install", "Instalar", "link") +
        btn("about", "Sobre", "link") +
        "</footer>"
      );
    case "friends":
      return (
        title("Jogar com alguém", "Cada pessoa joga no próprio aparelho.") +
        row("create", "create", "Criar partida", "Você joga de brancas", true) +
        row("join", "join", "Entrar com convite", "Você joga de pretas")
      );
    case "create":
      return (
        title(
          "Criar partida",
          "As dicas e os destinos possíveis valem para os dois jogadores.",
        ) +
        toggle("guided", "Modo guiado") +
        toggle("network", "Jogar pela internet") +
        "<p>" +
        (prefs.network
          ? "O serviço STUN da Cloudflare poderá ver seu IP."
          : "Conecte os dois aparelhos à mesma rede.") +
        "</p>" +
        mainButton("invite", "Criar convite")
      );
    case "join":
      return (
        title("Entrar com convite", "Use a câmera ou cole o link recebido.") +
        mainButton("scan", "Ler QR Code") +
        '<input aria-label="Link do convite" placeholder="Cole o convite aqui" id="url">' +
        btn("verify", "Conferir convite")
      );
    case "accept":
      return (
        title(
          "Você joga de pretas",
          "Modo guiado " +
            (prefs.guided ? "ativado" : "desativado") +
            " para os dois. " +
            (prefs.network
              ? "A Cloudflare e a outra pessoa poderão ver seu IP público."
              : "Convite de demonstração."),
        ) + mainButton("invite", "Aceitar convite")
      );
    case "invite": {
      const host = mode === "host";
      const label = host ? "convite" : "resposta";
      return (
        title(host ? "Mostre o convite" : "Envie a resposta",
          host ? "Etapa 1 de 3 · Mostre o código ou envie o link. Depois, leia ou cole a resposta." : "Etapa 2 de 3 · Mostre o código ou envie o link e aguarde aqui.") +
        '<button class="zoom-code" data-go="scene:' + (host ? "link" : "response-link") + '" aria-label="Ampliar QR Code"><img class="code" alt="QR Code de exemplo" src="' +
        qr("Roque Demo", "data-url", { border: 4, scale: 6 }) + '"></button>' +
        '<input readonly value="https://roque.invalid/#' + label + '" aria-label="Link de exemplo">' +
        btn("copy", host ? "Copiar link do convite" : "Copiar link da resposta", host ? "" : "cta") +
        (host ? mainButton("waiting", "Ler resposta") + btn("scene:answer", icon("link") + "Colar resposta") : btn("waiting", "Aguardar conexão"))
      );
    }
    case "waiting":
      return (
        title("Conectando…", "Etapa 3 de 3 · Aguarde o outro aparelho.") +
        mainButton("paired", "Concluir simulação") +
        btn("error", "Simular falha de conexão") +
        btn("scene:timeout", "Simular tempo esgotado") +
        btn("scene:failed-answer", "Simular resposta rejeitada")
      );
    case "error":
      return (
        title(
          "Não foi possível conectar",
          "Confiram a rede e o convite nos dois aparelhos.",
        ) +
        mainButton("friends", "Tentar novamente") +
        btn("scene:advanced", icon("settings") + "Opções avançadas") +
        btn("home", "Voltar ao início")
      );
    case "solo":
      return (
        title("Contra o computador", "As brancas começam.") +
        group("color", "Suas peças", ["Brancas", "Pretas", "Sorteio"], shade) +
        group("level", "Dificuldade", labels, level) +
        toggle("guided", "Modo guiado") +
        mainButton("start", "Começar partida")
      );
    case "settings":
      return (
        title("Preferências", "Ajuste a experiência neste aparelho.") +
        toggle("coords", "Coordenadas") +
        toggle("contrast", "Alto contraste") +
        toggle("animation", "Animar peças") +
        toggle("sound", "Sons") +
        toggle("vibration", "Vibração") +
        toggle("confirm", "Confirmar cada lance") +
        mainButton("back", "Concluir")
      );
    case "history":
      return (
        title(
          "Minhas partidas",
          archive.length
            ? archive.length +
                (archive.length === 1 ? " partida" : " partidas") +
                " nesta prévia."
            : "Jogue uma partida para ver seu histórico aqui.",
        ) +
        (saved ? mainButton("continue", "Continuar partida") : "") +
        archive
          .map(({ game: g, side: s, duration }, i) =>
            row(
              "past" + i,
              "history",
              result(g, s),
              g.history.length + (g.history.length === 1 ? " lance" : " lances") + " · " + clock(duration),
            ),
          )
          .join("") +
        row(
          "example",
          "learn",
          "Revisar exemplo",
          "Abertura italiana · 14 lances",
        )
      );
    case "play": {
      const n = game.history.length,
        last = game.history.at(-1);
      if (pending)
        return (
          title(pending.promotion ? "Promover peão" : "Confirmar lance?") +
          (pending.promotion
            ? [..."qrbn"].map((k) => btn("promote" + k, names[k])).join("")
            : mainButton("commit", "Confirmar")) +
          btn("cancel", "Cancelar")
        );
      return (
        '<div class="desktop">' +
        title("Partida", status()) +
        "</div>" +
        (last?`<span class="last-move">${square(last.from)} → ${square(last.to)}${last.san===square(last.to)?"":" · "+translated(last.san)}</span>`:"")+
        (prefs.guided
          ? btn(
              "tips",
              tips
                ? mine()
                  ? selected == null
                    ? "Escolha uma peça para ver seus destinos."
                    : "Toque em uma casa marcada para mover."
                  : "Aguarde a resposta das " +
                    (side === "w" ? "pretas." : "brancas.")
                : "Mostrar dica",
              "tipbox",
            )
          : "") +
        '<div class="bar">' +
        btn(
          "moves",
          icon("history") +
            "Lances" +
            (last
              ? `<span class="desktop">· ${Math.ceil(n/2)}. ${translated(last.san)}</span>`
              : ""),
          "link",
        ) +
        (!network
          ? btn(
              "undo",
              icon("undo") + "Desfazer",
              "link",
              n < (side === "b" ? 2 : 1),
            )
          : "") +
        mini("options", "more", "Opções da partida") +
        '</div><div class="desktop">' +
        moves(game) +
        "</div>"
      );
    }
    case "options":
      return (
        title("Partida", status()) +
        btn("settings", "Preferências") +
        (!network
          ? btn("home", "Salvar e sair")
          : btn("scene:recover", icon("network") + "Simular queda de conexão") +
            btn(
              "opponent-resigned",
              icon("flag") + "Simular desistência do oponente",
            )) +
        btn("resign", "Desistir", "danger")
      );
    case "moves":
      return (
        title("Lances", "Escolha um lance para revisar a posição.") +
        moves(game) +
        mainButton("back", "Continuar jogando")
      );
    case "resign":
      return (
        title("Desistir da partida?", "O adversário vence se você confirmar.") +
        mainButton("back", "Continuar jogando") +
        btn("finish", "Confirmar desistência", "danger")
      );
    case "result":
      return (
        title(
          result(game, side),
          {
            mate: "Xeque-mate",
            resign: "Desistência",
            stalemate: "Afogamento",
          }[game.result.reason] ?? "Empate",
        ) +
        `<div class="summary"><b>Você  ${score[0]} × ${score[1]}  ${network ? "Oponente" : "Computador"}</b><small>${icon("clock")}${clock(archive[0].duration)} · ${game.history.length} ${game.history.length === 1 ? "lance" : "lances"}</small></div>` +
        (network
          ? mainButton("again", "Pedir revanche") +
            btn(
              "scene:rematch-received",
              icon("players") + "Simular pedido recebido",
            ) +
            btn("scene:ended", icon("network") + "Simular desconexão")
          : mainButton("again", "Revanche")) +
        btn("replay", "Revisar partida") +
        btn("home", "Voltar ao início")
      );
    case "review":
      return (
        title(
          "Revisar partida",
          (review.game.result?.reason==="resign"?(review.game.result.winner===review.side?"Oponente desistiu":"Você desistiu")+" · ":"")+"Lance " + review.index + " de " + review.game.history.length,
        ) +
        '<div class="bar">' +
        btn("prev", "Anterior", "", !review.index) +
        btn(
          "next",
          "Próximo",
          "",
          review.index === review.game.history.length,
        ) +
        "</div>" +
        moves(review.game) +
        btn("back", "Concluir revisão")
      );
    default:
      return scenarioPanel(window.scenarios[view]);
  }
}
function paint() {
  clearTimeout(timer);
  document.title = "Roque · Eixo";
  document.body.classList.remove("reading", "lesson");
  if (view === "learn") return training.action("learn");
  if (view === "about") {
    renderAbout(root, window);
    root
      .querySelector("#share")
      .insertAdjacentHTML("afterbegin", icon("share"));
    root.querySelector("nav a").innerHTML = icon("back") + "Voltar ao jogo";
    root.querySelector("#share").onclick = () => {
      root.querySelector(".feedback").textContent =
        "Compartilhamento simulado.";
    };
    return;
  }
  root.className =
    "eixo " +
    view +
    (prefs.coords ? "" : " plain") +
    (prefs.contrast ? " contrast" : "");
  const inGame = hasMatch();
  root.classList.toggle("match", inGame);
  root.innerHTML =
    '<div class="top">' +
    (view === "home" ? brand : mini("back", "back", "Voltar") + brand) +
    '<div class="tools">' +
    (view === "play" ? "<small>" + status() + "</small>" : "") +
    (view === "settings"
      ? mini("back", "close", "Fechar")
      : mini("settings", "settings", "Preferências")) +
    '</div></div><div class="layout">' +
    table() +
    '<div class="panel">' +
    panel() +
    '<div role="status">' +
    notice +
    "</div></div></div>";
  const log = root.querySelector(".log");
  if (log)
    log.scrollTop =
      view === "review"
        ? Math.max(0, log.querySelector(".chosen")?.offsetTop - 70 || 0)
        : log.scrollHeight;
  if (view === "play" && !mine())
    timer = setTimeout(() => {
      commit(bot.choose(game,network?3:level));
    }, 650);
}
const installation = new InstallGuide();
function act(a) {
  if (a.startsWith("scene:")) return scenario(a.slice(6));
  if (a === "opponent-resigned") {
    game.resign(side === "w" ? "b" : "w");
    return finish();
  }
  if (a === "scan") return go("permission-invite");
  if (a === "verify")
    return go(root.querySelector("#url").value.trim() ? "reading" : "invalid");
  if (a === "waiting" && view === "invite")
    return go(mode === "host" ? "permission-answer" : "guest-wait");
  if (a === "invite" && view === "create") return go("prepare");
  if (a === "again" && network) return go("rematch-sent");

  if (a === "install") {
    installation.open(() => {
      installation.close();
      notice = "Instalação simulada.";
      paint();
    });
    history.pushState({ install: true }, "");
    installation.dialog.addEventListener(
      "close",
      () => {
        if (history.state?.install) history.back();
      },
      { once: true },
    );
    return;
  }
  if (a === "home") return home();
  if (a === "back") return back();
  if (a === "start") return start();
  if (a === "again") return start(network, true);
  if (a === "paired") return start(true);
  if (a === "create" || a === "join") mode = a === "create" ? "host" : "guest";
  if (a === "copy") {
    const input = root.querySelector("input");
    input.select();
    root.querySelector("[role=status]").textContent = "Cópia simulada.";
    return;
  }
  if (a === "learn") training.reset();
  if (a === "continue") {
    ({ game, side, started, level } = saved);
    prefs.guided = saved.guided;
    saved = null;
    network = false;
    selected = pending = null;
    stack = [];
    return go("play", true);
  }
  if (a === "finish") {
    game.resign(side);
    return finish();
  }
  if (a === "commit") return commit(pending);
  if (a.startsWith("promote"))
    return commit({ ...pending, promotion: a.at(-1) });
  if (a === "cancel") selected = pending = null;
  else if (a === "undo") {
    selected = null;
    game = replay(game.history.slice(0, mine() ? -2 : -1));
  } else if (a === "example")
    return openReview(sample, "w", sample.history.length);
  else if (a === "replay") return openReview(game, side, game.history.length);
  else if (a.startsWith("past")) {
    const item = archive[+a.slice(4)];
    return openReview(item.game, item.side, item.game.history.length);
  } else if (a.startsWith("ply")) {
    const i = +a.slice(3);
    if (view !== "review") return openReview(game, side, i);
    review.index = i;
  } else if (a === "prev" || a === "next")
    review.index += a === "prev" ? -1 : 1;
  else if (a === "tips") tips = !tips;
  else if (a.startsWith("level")) level = +a.at(-1);
  else if (a.startsWith("color")) shade = +a.at(-1);
  else return go(a);
  paint();
}
root.addEventListener("change", (e) => {
  const k = e.target.dataset.pref;
  if (k) {
    prefs[k] = e.target.checked;
    paint();
    root
      .querySelector('[data-pref="' + k + '"]')
      .focus({ preventScroll: true });
  }
});
root.addEventListener("click", (e) => {
  const cell = e.target.closest("button.cell");
  if (cell)
    return view === "learn"
      ? training.select(+cell.dataset.index)
      : select(+cell.dataset.index);
  const a = e.target.closest("[data-action]")?.dataset.action;
  if (a === "home") {
    e.preventDefault();
    return home();
  }
  if (a && view === "learn") return training.action(a);
  const button = e.target.closest("[data-go]");
  if (button) act(button.dataset.go);
});
root.addEventListener("pointerdown", (e) => {
  const el = e.target.closest("button.cell");
  if (
    !el ||
    view !== "play" ||
    !game.moves.some((m) => m.from === +el.dataset.index)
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
  const target = document
    .elementFromPoint(e.clientX, e.clientY)
    ?.closest("button.cell");
  selected = +d.el.dataset.index;
  dropped = true;
  if (target && target !== d.el) select(+target.dataset.index);
  else paint();
  dropped = false;
});
root.addEventListener("pointercancel", () => {
  drag = null;
  paint();
});
window.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && view !== "home" && !e.defaultPrevented) back();
});
window.addEventListener("popstate", () => {
  if (installation.dialog?.open) return installation.close();
  if (view !== "home") back();
});
new MutationObserver(() => {
  if (view !== "home" && !history.state?.eixo)
    history.pushState({ eixo: true }, "");
  else if (view === "home" && history.state?.eixo) history.back();
}).observe(root, { childList: true });
paint();
