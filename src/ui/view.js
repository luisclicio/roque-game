import { opening } from "../records.js";
import { brand, mini, player, btn, icon } from "./components.js";
import { menu } from "./menu.js";
import { initial } from "../chess/position.js";
import { piece, renderHeader } from "./art.js";
import { Board, names } from "./board.js";

export function button(label, action, primary = false) {
  return `<button class="${primary ? "primary" : ""}" data-action="${action}">${label}</button>`;
}
export class View {
  board = new Board();
  online = false;
  constructor(root, records) {
    this.records = records;
    this.root = root;
    this.live = root.ownerDocument.createElement("div");
    this.live.className = "sr-only";
    this.live.setAttribute("role", "status");
    this.live.setAttribute("aria-atomic", "true");
    root.after(this.live);
  }
  connectionStatus() {
    if (this.name !== "home" || !this.root.classList.contains("home")) return;
    const label = this.root.querySelector(".tools small");
    label.innerHTML =
      this.records.env.navigator.onLine === false
        ? icon("offline") + "Offline"
        : "";
  }
  storageNotice() {
    const notice = this.root.querySelector(".storage-warning");
    if (notice) notice.remove();
    if (!this.records?.failed) return;
    const container = this.root.querySelector(".panel,.copy");
    container?.insertAdjacentHTML(
      "beforeend",
      `<div role="alert" class="storage-warning">${icon("error")} Não foi possível salvar. Mantenha esta aba aberta para não perder o progresso.${btn("retry-save", "Tentar salvar")}</div>`,
    );
  }
  render(
    panel,
    board,
    {
      header = renderHeader(
        this.solo ? "Solo" : this.online ? "Internet" : undefined,
      ),
      playing = false,
      lesson = false,
    } = {},
  ) {
    this.name = "learn";
    this.root.ownerDocument.body.classList.toggle("lesson", lesson);
    this.root.className = playing ? "" : "setup";
    this.root.innerHTML = `<aside>${header}${panel}</aside>${this.board.render(board)}`;
    if (!this.records) return;
    this.root.classList.toggle("plain", !this.records.prefs.coords);
    this.root.classList.toggle("contrast", this.records.prefs.contrast);
    this.storageNotice();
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
  menu(name, ...options) {
    this.screen(
      name,
      menu(name, this.records, ...options),
      name === "home"
        ? { pos: opening.position.board, hot: [6, 21] }
        : undefined,
    );
  }
  screen(
    name,
    panel,
    board = { pos: initial },
    { game, side, network, status = "", review = false, busy = false } = {},
  ) {
    if (this.name !== name) this.root.ownerDocument.defaultView.scrollTo(0, 0);
    this.name = name;
    const { root } = this,
      prefs = this.records.prefs;
    root.ownerDocument.body.classList.remove("lesson");
    root.className =
      "eixo " +
      name +
      (game ? " match" : "") +
      (prefs.coords ? "" : " plain") +
      (prefs.contrast ? " contrast" : "");
    root.innerHTML =
      '<div class="top">' +
      (name === "home" ? "" : mini("back", "back", "Voltar")) +
      brand +
      '<div class="tools"><small>' +
      status +
      "</small>" +
      (name === "settings"
        ? mini("back", "close", "Fechar")
        : mini("settings", "settings", "Preferências")) +
      '</div></div><div class="layout"><div class="stage">' +
      (game
        ? player(game, side === "w" ? "b" : "w", false, network, review)
        : "") +
      this.board.render(board) +
      (game ? player(game, side, true, network, review) : "") +
      '</div><div class="panel">' +
      panel +
      '<div class="feedback" role="status"></div></div></div>';
    if (busy) root.querySelector("[data-action=settings]").disabled = true;
    this.storageNotice();
    this.connectionStatus();
    const log = root.querySelector(".log");
    if (log)
      log.scrollTop = review
        ? Math.max(0, (log.querySelector(".chosen")?.offsetTop || 0) - 70)
        : log.scrollHeight;
  }
  // Only local UI strings enter the templates. Links go into textarea.value.
  page(
    title,
    description,
    actions = [],
    {
      board,
      summary = "",
      field,
      output,
      connectionOption,
      address,
      busy = false,
    } = {},
  ) {
    const option = connectionOption
      ? `<label class="connection">${icon("network")}Jogar pela internet<input id="online" type="checkbox" role="switch" data-action="network" aria-describedby="connection-info" autocomplete="off"></label>`
      : "";
    const guide = connectionOption
      ? `<label class="connection">${icon("guided")}Modo guiado para os dois<input id="guided" type="checkbox" role="switch" checked autocomplete="off"></label>`
      : "";
    const input = address
      ? `<label for="local-ip">IPv4 do Wi-Fi</label><input id="local-ip" inputmode="decimal" spellcheck="false" autocomplete="off" placeholder="192.168.1.20" maxlength="15">`
      : field
        ? `<textarea aria-label="${field}" placeholder="${field}" rows="3" spellcheck="false" ${output ? "readonly" : ""}></textarea>`
        : "";
    this.screen(
      connectionOption ? "create" : board ? "match-panel" : "connect",
      `<h1>${title}</h1><p id="connection-info">${description}</p>${summary}${guide}${option}${input}` +
        actions
          .map(([label, action], i) =>
            btn(
              action,
              action.startsWith("promote-")
                ? '<span class="promotion-piece">' +
                    piece(
                      board.flip ? action.at(-1) : action.at(-1).toUpperCase(),
                    ) +
                    "</span>" +
                    label
                : label,
              i === 0
                ? "cta"
                : ["confirm", "resign"].includes(action)
                  ? "danger"
                  : "",
            ),
          )
          .join(""),
      board,
      board
        ? this.context
        : { status: this.online ? "Internet" : "Rede local", busy },
    );
    if (output) this.root.querySelector("textarea").value = output;
  }
  updateConnection(online, description) {
    this.root.querySelector(".tools small").textContent = online
      ? "Internet"
      : "Rede local";
    this.root.querySelector("#connection-info").textContent = description;
    this.root.querySelector('[data-action="host"]').innerHTML =
      icon("qr") + (online ? "Criar convite pela internet" : "Criar convite");
  }
  feedback(message) {
    const status = this.root.querySelector(".feedback");
    if (status) status.textContent = message;
  }
  guide(state) {
    const current = state.guide,
      count = 6;
    const progress = Array.from(
      { length: count },
      (_, i) => '<i class="' + (i < current ? "done" : "") + '"></i>',
    ).join("");
    const header = renderHeader().replace(
      /<svg.*Rede local/,
      "Peças" + " · " + current + " de " + count,
    );
    const library = state.guide
      ? '<div class="library">' +
        Array.from("prbnqk", (p, i) => {
          const active = state.guide === i + 1;
          return `<button aria-label="${names[p]}" aria-pressed="${active}" class="${active ? "active" : ""}" data-action="${i ? "guide-" + i : "guide"}">${piece(active ? p : p.toUpperCase())}</button>`;
        }).join("") +
        "</div>"
      : "";
    const actions = state.actions
      .map(([label, dest], i) => button(label, dest, i === 0))
      .join("");
    this.render(
      `<div class="copy"><div class="progress">${progress}</div><h1 tabindex="-1">${state.title}</h1><p>${state.body}</p><div class="feedback" role="status"></div>${library}<div class="actions">${actions}</div></div>`,
      state,
      { lesson: true, header },
    );
  }
}
