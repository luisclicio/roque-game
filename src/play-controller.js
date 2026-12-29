import { color } from "./chess/position.js";
import { MatchView } from "./ui/match-view.js";

export class PlayController {
  get guided() {
    return this.match.guided;
  }
  close() {
    clearTimeout(this.timer);
  }
  connected = true;
  selected = null;
  promotion = null;
  confirming = false;
  constructor(match, view) {
    this.match = match;
    this.view = new MatchView(view);
  }
  recover(active) {
    this.recovering = active;
    this.render(active ? "" : "Conexão restabelecida.");
  }
  disconnect() {
    this.connected = false;
    this.recovering = false;
    this.render();
  }
  render(message = "") {
    this.close();
    if (
      this.match.computer &&
      !this.match.myTurn &&
      !this.match.game.result &&
      !this.confirming
    ) {
      this.timer = setTimeout(() => {
        this.match.reply();
        this.render();
      }, 400);
    }
    if (this.match.game.result) {
      this.selected = this.promotion = null;
      this.confirming = false;
    }
    this.view.render(this.match, {
      guided: this.guided,
      connected: this.connected,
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
      if (this.guided && !game.moves.some((m) => m.from === i))
        return this.render("Essa peça não pode se mover agora. Tente outra.");
      this.selected = i;
    } else {
      const target = game.moves.find(
        (m) => m.from === this.selected && m.to === i,
      );
      if (!target && !this.guided) return this.render("Lance inválido.");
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
  back() {
    if (this.promotion !== null) {
      this.promotion = this.selected = null;
      return this.render();
    }
    this.action(this.confirming ? "resume" : "confirm");
  }
  action(name) {
    if (this.recovering) return;
    if (this.connected && name === "rematch") this.match.offerRematch();
    if (this.connected && name === "decline") this.match.declineRematch();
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
