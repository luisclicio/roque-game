import { piece } from "./art.js";
import { names } from "./board.js";
import { button } from "./view.js";

const letters = { R: "T", N: "C", B: "B", Q: "D", K: "R" };
const translate = (move) =>
  move?.san.replace(/[RNBQK]/g, (p) => letters[p]) ?? "";
const reasons = {
  mate: "Xeque-mate. O rei está sob ataque e não tem defesa.",
  stalemate:
    "Afogamento. O rei não está em xeque, mas não há jogadas possíveis.",
  material: "Não há peças suficientes para dar xeque-mate.",
  repetition: "A mesma posição apareceu três vezes.",
  fifty: "Foram 50 jogadas de cada lado sem capturas nem avanço de peão.",
};
function history(moves) {
  if (!moves.length) return "<p>Aguardando a primeira jogada.</p>";
  const rows = [];
  for (let i = 0; i < moves.length; i += 2) {
    rows.push(
      `<div><span>${i / 2 + 1}.</span><span class="${i === moves.length - 1 ? "latest" : ""}">${translate(moves[i])}</span><strong class="${i === moves.length - 2 ? "latest" : ""}">${translate(moves[i + 1])}</strong></div>`,
    );
  }
  return '<div class="moves">' + rows.join("") + "</div>";
}
function player(me, white, turn, check) {
  const avatar = piece(white ? "p" : "P").replace(
    "<svg",
    '<svg style="background:' + (white ? "white" : "var(--black)") + '"',
  );
  return `<div class="person ${me ? "me" : "them"}">${avatar}${me ? "Você · " : ""}${white ? "Brancas" : "Pretas"}${me ? '<b class="' + (check ? "alert" : "") + '">' + turn + "</b>" : ""}</div>`;
}
export class MatchView {
  constructor(view) {
    this.view = view;
  }
  focusGuidance() {
    this.view.root
      .querySelector("[data-action=toggle-guidance]")
      ?.focus({ preventScroll: true });
  }
  render(
    match,
    { guided, connected, recovering, selected, promotion, confirming, message },
  ) {
    const { game, side, myTurn } = match;
    const { position, check, result, moves } = game;
    const last = game.history.at(-1);
    const targets = moves.filter((m) => m.from === selected);
    const suggested =
      game.history.length === 0 ? 52 : game.history.length === 1 ? 12 : null;
    const marks =
      guided &&
      myTurn &&
      selected == null &&
      suggested != null &&
      moves.some((m) => m.from === suggested)
        ? [suggested]
        : [];
    const board = {
      marks,
      pos: position.board,
      flip: side === "b",
      warning: check
        ? position.board.indexOf(position.side === "w" ? "K" : "k")
        : null,
      hot: selected != null ? [selected] : last ? [last.from, last.to] : [],
      dots: guided ? targets.map((m) => m.to) : [],
    };
    if (result) {
      const won = result.winner === side;
      const title = !result.winner
        ? "Empate"
        : won
          ? "Você venceu"
          : result.reason === "resign"
            ? "Você desistiu"
            : "Você perdeu";
      const body =
        result.reason === "resign"
          ? won
            ? "A outra pessoa desistiu."
            : "A partida terminou por desistência."
          : reasons[result.reason];
      const actions = [];
      let status = "";
      if (!connected) status = "A conexão foi encerrada.";
      else if (recovering) status = "Reconectando…";
      else if (match.rematch === "declined") status = "Revanche recusada.";
      else if (match.rematch === "sent")
        status = "Revanche solicitada. Aguardando a outra pessoa…";
      else {
        const invited = match.rematch === "received";
        status =
          (invited ? "A outra pessoa pediu revanche. " : "") +
          "Na revanche, você joga de " +
          (side === "w" ? "pretas." : "brancas.");
        actions.push([
          invited ? "Aceitar revanche" : "Pedir revanche",
          "rematch",
        ]);
        if (invited) actions.push(["Recusar", "decline"]);
      }
      actions.push(["Voltar ao início", "home"]);
      return this.view.page(title, body + " " + status, actions, { board });
    }
    if (recovering)
      return this.view.page(
        "Reconectando…",
        "A partida está pausada. Confira sua rede e mantenha esta aba aberta. O jogo volta sozinho se a conexão se recuperar em até 30 segundos.",
        [],
        { board },
      );
    if (confirming)
      return this.view.page(
        "Desistir da partida?",
        "A outra pessoa vence se você confirmar.",
        [
          ["Continuar jogando", "resume"],
          ["Confirmar desistência", "resign"],
        ],
        { board },
      );
    if (promotion != null)
      return this.view.page(
        "Promover peão",
        "Seu peão chegou ao outro lado! Escolha uma peça. A dama oferece mais opções de movimento.",
        Array.from("qrbn", (p) => [names[p], "promote-" + p]),
        { board: { ...board, hot: [promotion] } },
      );
    const turn = myTurn ? (check ? "Xeque" : "Sua vez") : "Aguarde";
    const tips = message || (guided ? this.hint(match, selected) : "");
    const switcher = `<label class="connection guidance">Modo guiado<input type="checkbox" role="switch" data-action="toggle-guidance" ${guided ? "checked" : ""} aria-describedby="guidance-info"></label><span class="sr-only" id="guidance-info">Mostra dicas e destinos possíveis só para você.</span>`;
    const panel =
      player(false, side === "b") +
      player(true, side === "w", turn, myTurn && check) +
      `<section>${switcher}${tips ? `<p class="tip" role="status">${tips}</p>` : ""}<b>Jogadas</b>${history(game.history)}</section>` +
      button("Desistir", "confirm");
    this.view.render(
      panel,
      { ...board, interactive: myTurn },
      { playing: true },
    );
    const list = this.view.root.querySelector(".moves");
    if (list) list.scrollTop = list.scrollHeight;
  }
  hint(match, selected) {
    const { game, myTurn } = match;
    if (!myTurn)
      return game.check
        ? "O outro rei está em xeque. Aguarde a defesa."
        : "É a vez da outra pessoa. Suas peças ficam embaixo.";
    if (selected != null) {
      const pieceType = game.position.board[selected].toLowerCase();
      const name = names[pieceType];
      const moves = game.moves.filter((m) => m.from === selected);
      if (
        pieceType === "k" &&
        moves.some((m) => Math.abs(m.to - selected) === 2)
      )
        return "Para fazer o roque, mova o rei duas casas em direção à torre.";
      if (
        pieceType === "p" &&
        moves.some((m) => m.to === game.position.passant)
      )
        return "Você pode capturar de passagem. Toque na diagonal vazia atrás do peão que acabou de avançar duas casas.";
      return (
        name +
        " · Toque em um ponto para mover ou em uma peça com círculo para capturar. Toque de novo para cancelar."
      );
    }
    if (game.check)
      return "Seu rei está sob ataque. Mova o rei, bloqueie o ataque ou capture a peça que ameaça.";
    if (!game.history.length)
      return "As brancas começam. Experimente o peão marcado ou escolha outra peça.";
    if (game.history.length === 1)
      return "Você joga de pretas. Experimente o peão marcado ou escolha outra peça.";
    return "Toque em uma das suas peças para ver onde ela pode ir.";
  }
}
