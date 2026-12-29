import { color } from "./chess/position.js";
import { MatchView } from "./ui/match-view.js";

export class PlayController {
  selected = null;
  promotion = null;
  confirming = false;
  constructor(match, view) {
    this.match = match;
    this.view = new MatchView(view);
  }
  recover(active) {
    if (this.match.game.result) return;
    this.recovering = active;
    this.render(active ? "" : "Conexão restabelecida.");
  }
  render(message = "") {
    this.view.render(this.match, {
      recovering: this.recovering,
      selected: this.selected,
      promotion: this.promotion,
      confirming: this.confirming,
      message,
    });
  }
  receive(packet) {
    this.match.receive(packet);
    this.render();
  }
  select(i) {
    if (this.recovering) return;
    const { game, myTurn, side } = this.match;
    if (!myTurn || this.confirming || this.promotion !== null) return;
    if (i === this.selected) this.selected = null;
    else if (color(game.position.board[i]) === side) {
      if (!game.moves.some((m) => m.from === i))
        return this.render("Essa peça não pode se mover agora. Tente outra.");
      this.selected = i;
    } else {
      const target = game.moves.find(
        (m) => m.from === this.selected && m.to === i,
      );
      if (!target)
        return this.render(
          this.selected === null
            ? "Escolha primeiro uma peça sua."
            : "Escolha uma das casas marcadas.",
        );
      if (target.promotion) this.promotion = i;
      else return this.commit(target);
    }
    this.render();
  }
  commit(move) {
    this.match.play(move);
    this.selected = this.promotion = null;
    this.render();
  }
  action(name) {
    if (this.recovering) return;
    if (name === "confirm") this.confirming = true;
    if (name === "resume") this.confirming = false;
    if (name === "resign" && this.confirming) this.match.resign();
    if (name.startsWith("promote-") && this.promotion !== null)
      return this.commit({
        from: this.selected,
        to: this.promotion,
        promotion: name.at(-1),
      });
    this.render();
  }
}
