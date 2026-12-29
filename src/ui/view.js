import { initial } from "../chess/position.js";
import { piece, renderHeader } from "./art.js";
import { Board, names } from "./board.js";

export function button(label, action, primary = false) {
  return `<button class="${primary ? "primary" : ""}" data-action="${action}">${label}</button>`;
}
export class View {
  board = new Board();
  online = false;
  constructor(root) {
    this.root = root;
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
    this.root.ownerDocument.body.classList.toggle("lesson", lesson);
    this.root.className = playing ? "" : "setup";
    this.root.innerHTML = `<aside>${header}${panel}</aside>${this.board.render(board)}`;
  }
  // Only local UI strings enter the templates. Links go into textarea.value.
  page(
    title,
    description,
    actions = [],
    {
      board = { pos: initial },
      field,
      output,
      connectionOption,
      solo,
      address,
    } = {},
  ) {
    const option = connectionOption
      ? `<label class="connection">Jogar pela internet<input id="online" type="checkbox" role="switch" data-action="network" aria-describedby="connection-info" autocomplete="off"></label>`
      : "";
    const guide =
      connectionOption || solo
        ? `<label class="connection">Modo guiado${solo ? "" : " para os dois"}<input id="guided" type="checkbox" role="switch" checked autocomplete="off"></label>`
        : "";
    const input = address
      ? `<label for="local-ip">IPv4 do Wi-Fi</label><input id="local-ip" inputmode="decimal" spellcheck="false" autocomplete="off" placeholder="192.168.1.20" maxlength="15">`
      : field
        ? `<textarea aria-label="${field}" placeholder="${field}" rows="3" spellcheck="false" ${output ? "readonly" : ""}></textarea>`
        : "";
    this.render(
      `<div class="copy"><h1>${title}</h1><p id="connection-info">${description}</p>${guide}${option}${input}<div class="feedback" role="status"></div><div class="actions">${actions.map(([label, action], i) => button(label, action, i === 0 && (action !== "home" || actions.length === 1))).join("")}</div></div>`,
      board,
    );
    if (output) this.root.querySelector("textarea").value = output;
  }
  updateConnection(online, description) {
    this.root.querySelector("header").outerHTML = renderHeader(
      online ? "Internet" : undefined,
    );
    this.root.querySelector("#connection-info").textContent = description;
    this.root.querySelector('[data-action="host"]').textContent = online
      ? "Criar convite pela internet"
      : "Criar convite";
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
