import { Game } from "../chess/game.js";
import { opposite } from "../chess/position.js";

export class Match {
  game = new Game();
  round = 1;
  resigning = false;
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
      this.resigning = false;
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
    return (
      !this.resigning &&
      !this.game.result &&
      this.game.position.side === this.side
    );
  }
  play(move) {
    if (!this.myTurn || !this.game.play(move)) return false;
    this.transport.send({
      type: "move",
      ply: this.game.history.length,
      from: move.from,
      to: move.to,
      promotion: move.promotion,
      round: this.round,
    });
    return true;
  }
  resign() {
    if (this.game.result || this.resigning) return;
    this.resigning = true;
    this.#sendDecision("resign");
  }
  #sendDecision(type) {
    this.transport.send({
      type,
      round: this.round,
      ply: this.game.history.length,
    });
  }
  receive(packet) {
    if (!Number.isInteger(packet?.round))
      throw Error("Invalid remote move: missing round");
    if (packet.round !== this.round) return;
    if (packet?.type === "rematch" || packet?.type === "decline") {
      if (!this.game.result || packet.round !== this.round) return;
      if (packet.type === "rematch") this.#agree("received");
      else if (this.rematch === "sent") this.rematch = "declined";
      return;
    }
    if (this.game.result) return;
    // On an ordered channel any move sent before an acknowledgement
    // arrives first, so a terminal move always takes precedence.
    const ply = this.game.history.length;
    if (packet.type === "resign-ack") {
      if (!this.resigning || packet.ply !== ply)
        throw Error("Unexpected acknowledgement");
      this.resigning = false;
      this.game.resign(this.side);
      return;
    }
    if (packet.type === "resign") {
      if (
        packet.ply !== ply &&
        !(
          ply > 0 &&
          packet.ply === ply - 1 &&
          this.game.position.side !== this.side
        )
      )
        throw Error("Unexpected resignation");
      if (this.resigning) {
        this.resigning = false;
        this.game.result = { reason: "mutual" };
      } else {
        this.game.resign(opposite(this.side));
        this.#sendDecision("resign-ack");
      }
      return;
    }
    if (
      packet?.type !== "move" ||
      this.game.position.side === this.side ||
      packet.ply !== this.game.history.length + 1 ||
      !this.game.play(packet)
    )
      throw Error("Invalid remote move");
    if (this.game.result) this.resigning = false;
  }
}
