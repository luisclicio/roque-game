import { Position, opposite, square } from "./position.js";

function notation(position, moves, move) {
  const { from, to, promotion } = move;
  const piece = position.board[from],
    type = piece.toUpperCase();
  if (type === "K" && Math.abs(to - from) === 2)
    return to > from ? "O-O" : "O-O-O";
  const captures =
    position.board[to] !== " " || (type === "P" && from % 8 !== to % 8);
  let text = type === "P" ? (captures ? square(from)[0] : "") : type;
  const others = moves.filter(
    (m) => m.from !== from && m.to === to && position.board[m.from] === piece,
  );
  if (type !== "P" && others.length) {
    const file = others.some((m) => m.from % 8 === from % 8);
    const rank = others.some(
      (m) => Math.floor(m.from / 8) === Math.floor(from / 8),
    );
    text += !file ? square(from)[0] : !rank ? square(from)[1] : square(from);
  }
  return (
    text +
    (captures ? "x" : "") +
    square(to) +
    (promotion ? "=" + promotion.toUpperCase() : "")
  );
}

export class Game {
  #counts = new Map();
  history = [];
  result = null;
  constructor(position = new Position()) {
    this.#update(position);
  }
  #update(position) {
    this.position = position;
    this.moves = [...position.legalMoves()];
    this.check = position.inCheck();
    const key = position.repetitionKey(this.moves);
    const count = (this.#counts.get(key) ?? 0) + 1;
    this.#counts.set(key, count);
    if (!this.moves.length)
      this.result = this.check
        ? { reason: "mate", winner: opposite(position.side) }
        : { reason: "stalemate" };
    else if (position.insufficientMaterial())
      this.result = { reason: "material" };
    else if (position.halfMoves >= 100) this.result = { reason: "fifty" };
    else if (count >= 3) this.result = { reason: "repetition" };
  }
  wouldRepeat(position) {
    if (position.halfMoves < 4) return false;
    const key = position.repetitionKey(
      position.passant < 0 ? [] : [...position.legalMoves()],
    );
    return (this.#counts.get(key) ?? 0) >= 2;
  }
  play({ from, to, promotion }) {
    if (this.result) return false;
    const move = this.moves.find(
      (m) => m.from === from && m.to === to && m.promotion === promotion,
    );
    if (!move) return false;
    const san = notation(this.position, this.moves, move);
    const target = this.position.board[to];
    const captured =
      target !== " "
        ? target
        : this.position.board[from].toLowerCase() === "p" && from % 8 !== to % 8
          ? this.position.side === "w"
            ? "p"
            : "P"
          : null;
    this.#update(this.position.after(move));
    this.history.push({
      ...move,
      captured,
      san:
        san + (this.check ? (this.result?.reason === "mate" ? "#" : "+") : ""),
    });
    return true;
  }
  resign(side) {
    if (!this.result)
      this.result = { reason: "resign", winner: opposite(side) };
  }
}
