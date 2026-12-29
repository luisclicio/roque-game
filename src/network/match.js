import { Game } from "../chess/game.js";
import { opposite } from "../chess/position.js";

export class Match {
  game = new Game();
  constructor(side, transport) {
    this.side = side;
    this.transport = transport;
  }
  get myTurn() {
    return !this.game.result && this.game.position.side === this.side;
  }
  play(move) {
    if (!this.myTurn || !this.game.play(move)) return false;
    this.transport.send({
      type: "move",
      ply: this.game.history.length,
      ...move,
    });
    return true;
  }
  resign() {
    if (this.game.result) return;
    this.transport.send({ type: "resign" });
    this.game.resign(this.side);
  }
  receive(packet) {
    if (this.game.result) return;
    if (packet?.type === "resign") {
      this.game.resign(opposite(this.side));
      return;
    }
    if (
      packet?.type !== "move" ||
      this.myTurn ||
      packet.ply !== this.game.history.length + 1 ||
      !this.game.play(packet)
    )
      throw Error("Invalid remote move");
  }
}
