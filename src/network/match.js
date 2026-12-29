import { Game } from "../chess/game.js";
import { opposite } from "../chess/position.js";

export class Match {
  game = new Game();
  round = 1;
  rematch = "idle";

  // Both offers for the same finished round constitute consent. The ordered
  // channel delivers the second offer before any move in the next game.
  offerRematch() {
    if (!this.game.result || !["idle", "received"].includes(this.rematch))
      return;
    const round = this.round;
    this.#agree("sent");
    this.transport.send({ type: "rematch", round });
  }
  declineRematch() {
    if (this.rematch !== "received") return;
    this.rematch = "declined";
    this.transport.send({ type: "decline", round: this.round });
  }
  #agree(source) {
    if (this.rematch === "idle") {
      this.rematch = source;
    } else if (this.rematch !== source && this.rematch !== "declined") {
      this.round++;
      this.rematch = "idle";
      this.side = opposite(this.side);
      this.game = new Game();
    }
  }

  constructor(side, transport, guided = true) {
    this.guided = guided;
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
    if (packet?.type === "rematch" || packet?.type === "decline") {
      if (!this.game.result || packet.round !== this.round) return;
      if (packet.type === "rematch") this.#agree("received");
      else if (this.rematch === "sent") this.rematch = "declined";
      return;
    }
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
