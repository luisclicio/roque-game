import { color } from "./position.js";

const values = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 0 };

// Score material, development and pawn progress from the side to move.
function evaluate(position) {
  let total = 0;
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
  }
  return total;
}

// Negamax with alpha-beta pruning. Check legal replies even at the horizon
// so mate and stalemate take precedence over material.
function search(position, depth, alpha, beta) {
  const moves = position.legalMoves();
  const first = moves.next();
  if (first.done) return position.inCheck() ? -100000 - depth : 0;
  if (position.halfMoves >= 100 || position.insufficientMaterial()) return 0;
  if (!depth) return evaluate(position);
  let best = -Infinity;
  for (const move of [first.value, ...moves]) {
    best = Math.max(
      best,
      -search(position.after(move), depth - 1, -beta, -alpha),
    );
    alpha = Math.max(alpha, best);
    if (alpha >= beta) break;
  }
  return best;
}

export class Computer {
  choose(game) {
    if (game.result) return null;
    let best = -Infinity;
    let choices = [];
    for (const move of game.moves) {
      // Keep ties exact so equally good moves can vary across games.
      const score = -search(game.position.after(move), 1, -Infinity, 1 - best);
      if (score > best) {
        best = score;
        choices = [];
      }
      if (score === best) choices.push(move);
    }
    return choices[Math.floor(Math.random() * choices.length)];
  }
}
