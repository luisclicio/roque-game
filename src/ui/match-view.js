import { piece } from "./art.js";
import { names } from "./board.js";
import {
  btn,
  icon,
  mini,
  moves as log,
  translated,
  labels,
  clock,
} from "./components.js";
const reasons = {
  mate: "Xeque-mate. O rei está sob ataque e não tem defesa.",
  stalemate:
    "Afogamento. O rei não está em xeque, mas não há jogadas possíveis.",
  material: "Não há peças suficientes para dar xeque-mate.",
  repetition: "A mesma posição apareceu três vezes.",
  fifty: "Foram 50 jogadas de cada lado sem capturas nem avanço de peão.",
};
export class MatchView {
  constructor(view) {
    this.view = view;
  }
  render(
    match,
    {
      guided,
      connected,
      recovering,
      selected,
      promotion,
      confirming,
      message,
      pending,
      panelName,
      hiddenTips,
      score,
      duration,
      round,
    },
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
    const status =
      (match.computer
        ? labels[match.level]
        : this.view.online
          ? "Internet"
          : "Rede local") +
      " · Rodada " +
      round +
      " · " +
      (guided ? "Com guia" : "Sem guia");
    const context = (this.view.context = {
      game,
      side,
      network: !match.computer,
      status,
    });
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
          match.computer
            ? "Jogar novamente"
            : invited
              ? "Aceitar revanche"
              : "Pedir revanche",
          "rematch",
        ]);
        if (invited) actions.push(["Recusar", "decline"]);
      }
      actions.push(["Revisar partida", "replay"], ["Voltar ao início", "home"]);
      return this.view.page(title, body + " " + status, actions, {
        board,
        summary: `<div class="summary"><b>Você ${score.join(" × ")} ${match.computer ? "Computador" : "Oponente"}</b><small>${icon("clock")}${clock(duration)} · ${game.history.length} lances</small></div>`,
      });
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
        match.computer
          ? "O computador vence se você confirmar."
          : "A outra pessoa vence se você confirmar.",
        [
          ["Continuar jogando", "resume"],
          ["Confirmar desistência", "resign"],
        ],
        { board },
      );
    if (promotion != null)
      return this.view.page(
        "Promover peão",
        "Escolha uma peça para substituir seu peão.",
        [
          ...Array.from("qrbn", (p) => [names[p], "promote-" + p]),
          ["Cancelar", "cancel"],
        ],
        { board: { ...board, hot: [promotion] } },
      );
    if (pending)
      return this.view.page(
        "Confirmar lance?",
        "",
        [
          ["Confirmar", "commit"],
          ["Cancelar", "cancel"],
        ],
        { board: { ...board, hot: [pending.from, pending.to] } },
      );
    if (panelName === "options")
      return this.view.page(
        "Partida",
        status,
        [
          ["Continuar jogando", "resume"],
          ["Preferências", "settings"],
          ...(match.computer ? [["Salvar e sair", "save"]] : []),
          ["Desistir", "confirm"],
        ],
        { board },
      );
    if (panelName === "moves")
      return this.view.screen(
        "move-list",
        "<h1>Jogadas</h1><p>Escolha um lance para revisar a posição.</p>" +
          log(game) +
          btn("resume", "Continuar jogando", "cta"),
        board,
        context,
      );
    const n = game.history.length;
    const panel =
      '<div class="desktop"><h1>Partida</h1><p>' +
      status +
      "</p></div>" +
      (guided
        ? btn(
            "tips",
            hiddenTips ? "Mostrar dica" : this.hint(match, selected),
            "tip tipbox",
          )
        : "") +
      '<div class="bar">' +
      btn(
        "moves",
        icon("history") +
          "Jogadas" +
          (last ? " · " + Math.ceil(n / 2) + ". " + translated(last.san) : ""),
        "link",
      ) +
      (match.computer
        ? btn(
            "undo",
            icon("undo") + "Desfazer",
            "link",
            n < (side === "b" ? 2 : 1),
          )
        : "") +
      mini("options", "more", "Opções da partida") +
      '</div><div class="desktop">' +
      log(game) +
      "</div>";
    this.view.screen("play", panel, { ...board, interactive: myTurn }, context);
    this.view.feedback(message);
  }
  hint(match, selected) {
    const { game, myTurn } = match;
    if (!myTurn && match.computer) return "O computador está pensando.";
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
