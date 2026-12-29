// Board indices run from a8 (0) to h1 (63). Uppercase pieces are white.
export const square = (i) => "abcdefgh"[i % 8] + (8 - Math.floor(i / 8));
export const color = (p) =>
  p === " " ? null : p === p.toUpperCase() ? "w" : "b";
export const opposite = (side) => (side === "w" ? "b" : "w");
const asSide = (piece, side) =>
  side === "w" ? piece.toUpperCase() : piece.toLowerCase();
const straight = [
  [0, 1],
  [0, -1],
  [1, 0],
  [-1, 0],
];
const diagonal = [
  [1, 1],
  [1, -1],
  [-1, 1],
  [-1, -1],
];
const all = [...straight, ...diagonal];
const jumps = diagonal.flatMap(([x, y]) => [
  [2 * x, y],
  [x, 2 * y],
]);
const paths = { r: straight, b: diagonal, q: all, k: all, n: jumps };
const corners = { 0: "q", 7: "k", 56: "Q", 63: "K" };
function offset(i, x, y) {
  const file = (i % 8) + x,
    rank = Math.floor(i / 8) + y;
  return file >= 0 && file < 8 && rank >= 0 && rank < 8 ? rank * 8 + file : -1;
}
export const initial =
  "rnbqkbnr" + "p".repeat(8) + " ".repeat(32) + "P".repeat(8) + "RNBQKBNR";

export class Position {
  constructor(
    board = initial,
    side = "w",
    rights = "KQkq",
    passant = -1,
    halfMoves = 0,
  ) {
    Object.assign(this, { board, side, rights, passant, halfMoves });
  }
  // Attacks differ from legal moves: pinned pieces still guard squares.
  attacked(index, by) {
    const is = (i, p) => this.board[i] === asSide(p, by);
    if ([-1, 1].some((x) => is(offset(index, x, by === "w" ? 1 : -1), "p")))
      return true;
    if (jumps.some(([x, y]) => is(offset(index, x, y), "n"))) return true;
    for (const [x, y] of all) {
      for (let d = 1; d <= 7; d++) {
        const i = offset(index, x * d, y * d);
        if (i < 0) break;
        if (this.board[i] === " ") continue;
        if (is(i, "q") || is(i, x * y ? "b" : "r") || (d === 1 && is(i, "k")))
          return true;
        break;
      }
    }
    return false;
  }
  inCheck(side = this.side) {
    return this.attacked(this.board.indexOf(asSide("k", side)), opposite(side));
  }
  *pawnMoves(from) {
    const dy = this.side === "w" ? -1 : 1;
    const next = offset(from, 0, dy);
    const destinations = [];
    if (this.board[next] === " ") {
      destinations.push(next);
      if (
        Math.floor(from / 8) === (dy < 0 ? 6 : 1) &&
        this.board[next + dy * 8] === " "
      )
        destinations.push(next + dy * 8);
    }
    for (const x of [-1, 1]) {
      const to = offset(from, x, dy);
      if (
        to >= 0 &&
        (to === this.passant || color(this.board[to]) === opposite(this.side))
      )
        destinations.push(to);
    }
    for (const to of destinations) {
      if (to < 8 || to >= 56) {
        for (const promotion of "qrbn") yield { from, to, promotion };
      } else yield { from, to };
    }
  }
  *castles(from) {
    if (from !== (this.side === "w" ? 60 : 4) || this.inCheck()) return;
    for (const sign of [1, -1]) {
      const right = asSide(sign === 1 ? "k" : "q", this.side);
      const rook = from + (sign === 1 ? 3 : -4);
      if (
        !this.rights.includes(right) ||
        this.board[rook] !== asSide("r", this.side)
      )
        continue;
      if (
        this.board.slice(Math.min(from, rook) + 1, Math.max(from, rook)).trim()
      )
        continue;
      if (!this.attacked(from + sign, opposite(this.side)))
        yield { from, to: from + 2 * sign };
    }
  }
  *candidates(from) {
    const piece = this.board[from];
    if (!piece || color(piece) !== this.side) return;
    const type = piece.toLowerCase();
    if (type === "p") {
      yield* this.pawnMoves(from);
      return;
    }
    if (type === "k") yield* this.castles(from);
    for (const [x, y] of paths[type]) {
      for (let d = 1; d <= 7; d++) {
        const to = offset(from, x * d, y * d);
        if (to < 0 || color(this.board[to]) === this.side) break;
        yield { from, to };
        if (type === "k" || type === "n" || this.board[to] !== " ") break;
      }
    }
  }
  *legalMoves(onlyFrom) {
    for (let from = onlyFrom ?? 0; from <= (onlyFrom ?? 63); from++) {
      for (const move of this.candidates(from)) {
        if (!this.after(move).inCheck(this.side)) yield move;
      }
    }
  }
  // Only call with a generated move. Game.play checks external input.
  after({ from, to, promotion }) {
    const board = [...this.board],
      piece = board[from],
      type = piece.toLowerCase();
    let rights = this.rights;
    if (type === "k") {
      rights = rights.replace(this.side === "w" ? /[KQ]/g : /[kq]/g, "");
      if (Math.abs(to - from) === 2) {
        const rook = to > from ? from + 3 : from - 4;
        board[(from + to) / 2] = board[rook];
        board[rook] = " ";
      }
    }
    for (const i of [from, to])
      if (corners[i]) rights = rights.replace(corners[i], "");
    if (type === "p" && to === this.passant)
      board[from - (from % 8) + (to % 8)] = " ";
    const passant =
      type === "p" && Math.abs(to - from) === 16 ? (from + to) / 2 : -1;
    const clock = type === "p" || board[to] !== " " ? 0 : this.halfMoves + 1;
    board[to] = promotion ? asSide(promotion, this.side) : piece;
    board[from] = " ";
    return new Position(
      board.join(""),
      opposite(this.side),
      rights,
      passant,
      clock,
    );
  }
  repetitionKey(moves) {
    const ep =
      this.passant >= 0 &&
      moves.some(
        (m) =>
          m.to === this.passant && this.board[m.from].toLowerCase() === "p",
      );
    return [this.board, this.side, this.rights, ep ? this.passant : -1].join(
      "/",
    );
  }
  insufficientMaterial() {
    const other = [...this.board].flatMap((p, i) =>
      " kK".includes(p) ? [] : [i],
    );
    if (other.length <= 1)
      return !other.length || "bBnN".includes(this.board[other[0]]);
    return (
      other.every((i) => this.board[i].toLowerCase() === "b") &&
      new Set(other.map((i) => (Math.floor(i / 8) + (i % 8)) % 2)).size === 1
    );
  }
}
