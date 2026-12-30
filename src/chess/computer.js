import { color } from "./position.js";

const values = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 0 };

function chase(prey, hunter) {
  const row = Math.floor(prey / 8),
    file = prey % 8;
  const edge = Math.abs(row - 3.5) + Math.abs(file - 3.5);
  const gap =
    Math.abs(row - Math.floor(hunter / 8)) + Math.abs(file - (hunter % 8));
  return edge * 10 + (14 - gap) * 4;
}

// Score material, development and pawn progress from the side to move.
function evaluate(position) {
  let total = 0,
    white = 0,
    black = 0;
  for (let index = 0; index < 64; index++) {
    const piece = position.board[index];
    if (piece === " ") continue;
    const side = color(piece),
      type = piece.toLowerCase();
    const row = Math.floor(index / 8);
    const center = 7 - Math.abs(row - 3.5) - Math.abs((index % 8) - 3.5);
    let value = values[type];
    if (type === "p")
      value += center * 3 + (side === "w" ? 6 - row : row - 1) * 6;
    if (type === "n" || type === "b") value += center * 7;
    total += side === position.side ? value : -value;
    if (type !== "k") side === "w" ? white++ : black++;
  }
  // Against a lone king, drive it to the edge and bring our own king closer.
  // Material alone never shows the way to checkmate.
  if (!white !== !black) {
    const strong = white ? "w" : "b";
    const bonus = chase(
      position.board.indexOf(white ? "k" : "K"),
      position.board.indexOf(white ? "K" : "k"),
    );
    total += strong === position.side ? bonus : -bonus;
  }
  return total;
}

// Try the most valuable captures first so alpha-beta can discard more lines.
function ordered({ board }, moves) {
  const gain = ({ from, to, promotion }) =>
    (promotion ? values[promotion] : 0) +
    (board[to] === " "
      ? 0
      : 10 * values[board[to].toLowerCase()] -
        values[board[from].toLowerCase()] / 10);
  return moves
    .map((move) => ({ move, gain: gain(move) }))
    .sort((a, b) => b.gain - a.gain)
    .map(({ move }) => move);
}

const timeout = Symbol("timeout");

class Search {
  quiet = false;
  constructor(game) {
    this.game = game;
    this.deadline = Infinity;
  }
  // Negamax with alpha-beta pruning. Check legal replies even at the horizon
  // so mate and stalemate take precedence over material.
  score(position, depth, alpha, beta) {
    if (performance.now() > this.deadline) throw timeout;
    const moves = position.legalMoves();
    const first = moves.next();
    if (first.done) return position.inCheck() ? -100000 - depth : 0;
    if (
      position.halfMoves >= 100 ||
      position.insufficientMaterial() ||
      this.game.wouldRepeat(position)
    )
      return 0;
    if (!depth)
      return this.quiet
        ? this.settle(position, alpha, beta)
        : evaluate(position);
    let best = -Infinity;
    for (const move of ordered(position, [first.value, ...moves])) {
      best = Math.max(
        best,
        -this.score(position.after(move), depth - 1, -beta, -alpha),
      );
      alpha = Math.max(alpha, best);
      if (alpha >= beta) break;
    }
    return best;
  }
  // Finish pending captures before scoring, so a trade is not judged halfway.
  settle(position, alpha, beta) {
    if (performance.now() > this.deadline) throw timeout;
    const check = position.inCheck();
    let best = check ? -100000 : evaluate(position);
    if (best >= beta) return best;
    alpha = Math.max(alpha, best);
    const moves = [...position.legalMoves()].filter(
      ({ to, promotion }) =>
        check || promotion === "q" || position.board[to] !== " ",
    );
    for (const move of ordered(position, moves)) {
      best = Math.max(best, -this.settle(position.after(move), -beta, -alpha));
      alpha = Math.max(alpha, best);
      if (alpha >= beta) break;
    }
    return best;
  }
}

export class Computer {
  // Only the strongest level looks further ahead. The time budget keeps slow
  // devices responsive, and the depth limit makes tests repeatable.
  constructor({ budget = 300, depth = 12 } = {}) {
    this.budget = budget;
    this.depth = depth;
  }
  choose(game, level = 3) {
    if (game.result) return null;
    // One pawn is worth 100. Limit mistakes instead of choosing arbitrary
    // legal moves, and keep the search window exact within the whole band.
    const tolerance = [320, 120, 35, 0][level] ?? 0;
    const strongest = tolerance === 0;
    const search = new Search(game);
    const end = performance.now() + this.budget;
    let ranked = this.#rank(search, game, game.moves, 1, tolerance);
    // Always finish the quick first pass, then follow captures and deepen
    // while time remains.
    search.quiet = true;
    search.deadline = end;
    for (let depth = 1; strongest && depth <= this.depth; depth++) {
      if (ranked[0].score > 90000) break;
      try {
        const moves = ranked.map(({ move }) => move);
        ranked = this.#rank(search, game, moves, depth, tolerance);
      } catch (error) {
        if (error !== timeout) throw error;
        break;
      }
    }
    const choices = ranked.filter(
      ({ score }) => score >= ranked[0].score - tolerance,
    );
    return choices[Math.floor(Math.random() * choices.length)].move;
  }
  #rank(search, game, moves, depth, tolerance) {
    let best = -Infinity;
    const scores = [];
    for (const move of moves) {
      const score = -search.score(
        game.position.after(move),
        depth,
        -Infinity,
        1 - best + tolerance,
      );
      best = Math.max(best, score);
      scores.push({ move, score });
    }
    return scores.sort((a, b) => b.score - a.score);
  }
}
