import { replay } from "../records.js";
import { title, btn, moves } from "./components.js";
export class Review {
  constructor(
    view,
    game,
    side,
    index = game.history.length,
    network = false,
    outcome = game.result,
  ) {
    Object.assign(this, { view, game, side, index, network, outcome });
    this.render();
  }
  action(name) {
    if (name === "prev") this.index--;
    else if (name === "next") this.index++;
    else if (name.startsWith("ply")) this.index = Number(name.slice(3));
    else return false;
    this.render();
    return true;
  }
  render() {
    const count = this.game.history.length;
    this.index = Math.max(0, Math.min(this.index, count));
    const g = replay(this.game.history.slice(0, this.index)),
      last = g.history.at(-1);
    const reason = this.outcome?.reason;
    const summary =
      reason === "resign"
        ? this.outcome.winner === this.side
          ? "Oponente desistiu"
          : "Você desistiu"
        : {
            lost: "Conexão perdida",
            mate: "Xeque-mate",
            mutual: "Desistência simultânea",
            repetition: "Empate por repetição",
            material: "Material insuficiente",
            fifty: "Regra dos 50 lances",
            stalemate: "Afogamento",
          }[reason];
    this.view.screen(
      "review",
      title(
        "Revisar partida",
        (summary ? summary + " · " : "") +
          "Lance " +
          this.index +
          " de " +
          count,
      ) +
        '<div class="bar">' +
        btn("prev", "Anterior", "", !this.index) +
        btn("next", "Próximo", "", this.index === count) +
        "</div>" +
        moves(this.game, this.index) +
        btn("back", "Concluir revisão", "cta"),
      {
        pos: g.position.board,
        flip: this.side === "b",
        hot: last ? [last.from, last.to] : [],
      },
      { game: g, side: this.side, review: true, network: this.network },
    );
  }
}
