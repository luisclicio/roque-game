import { Computer } from "./chess/computer.js";
import { Game } from "./chess/game.js";
import { opposite } from "./chess/position.js";

export class ComputerMatch {
  computer = new Computer();
  game = new Game();
  constructor(side, guided) {
    this.side = side;
    this.guided = guided;
  }
  get myTurn() {
    return !this.game.result && this.game.position.side === this.side;
  }
  play(move) {
    return this.myTurn && this.game.play(move);
  }
  reply() {
    if (this.game.result || this.myTurn) return false;
    return this.game.play(this.computer.choose(this.game));
  }
  resign() {
    this.game.resign(this.side);
  }
  offerRematch() {
    if (!this.game.result) return;
    this.side = opposite(this.side);
    this.game = new Game();
  }
}
