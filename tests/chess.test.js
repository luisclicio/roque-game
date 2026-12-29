import { test, expect } from "bun:test";
import { Game } from "../src/chess/game.js";
import { Position, square } from "../src/chess/position.js";

function perft(position, depth) {
  if (depth === 0) return 1;
  let count = 0;
  for (const move of position.legalMoves())
    count += perft(position.after(move), depth - 1);
  return count;
}
function position(fen, side = "w", rights = "") {
  return new Position(
    fen.replaceAll("/", "").replace(/\d/g, (n) => " ".repeat(Number(n))),
    side,
    rights,
  );
}
function play(game, sequence) {
  for (const uci of sequence.split(" ")) {
    const move = game.moves.find(
      (m) => square(m.from) + square(m.to) + (m.promotion ?? "") === uci,
    );
    expect(move, String(uci)).toBeTruthy();
    expect(game.play(move)).toBeTruthy();
  }
}
test("initial position and castling reference move counts", () => {
  expect(perft(new Position(), 4)).toBe(197281);
  const kiwipete = position(
    "r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R",
    "w",
    "KQkq",
  );
  expect(perft(kiwipete, 3)).toBe(97862);
});
test("castling relocates the rook and cannot pass through check", () => {
  const game = new Game(position("4k3/8/8/8/8/8/8/R3K2R", "w", "KQ"));
  play(game, "e1g1");
  expect(game.position.board.slice(56)).toBe("R    RK ");
  expect(game.position.rights).toBe("");
  const blocked = new Game(position("4kr2/8/8/8/8/8/8/R3K2R", "w", "KQ"));
  expect(blocked.play({ from: 60, to: 62 })).toBe(false);
  play(blocked, "e1c1");
  expect(blocked.history[0].san).toBe("O-O-O");
});
test("en passant removes only the passing pawn and expires immediately", () => {
  const game = new Game();
  play(game, "e2e4 a7a6 e4e5 d7d5");
  const other = new Game(game.position);
  play(game, "e5d6");
  expect(game.position.board[27]).toBe(" ");
  expect(game.history.at(-1).san).toBe("exd6");
  play(other, "h2h3 h7h6");
  expect(other.play({ from: 28, to: 19 })).toBe(false);
});
test("promotion requires a valid piece", () => {
  const game = new Game(position("7k/P7/8/8/8/8/8/7K"));
  expect(game.play({ from: 8, to: 0 })).toBe(false);
  expect(game.play({ from: 8, to: 0, promotion: "k" })).toBe(false);
  play(game, "a7a8q");
  expect(game.history[0].san).toBe("a8=Q+");
});
test("mate ends the game", () => {
  const game = new Game();
  play(game, "f2f3 e7e5 g2g4 d8h4");
  expect(game.result).toStrictEqual({ reason: "mate", winner: "b" });
  expect(game.history.at(-1).san).toBe("Qh4#");
  expect(game.play({ from: 52, to: 44 })).toBe(false);
});
test("draws by stalemate, insufficient material, repetition and move count", () => {
  expect(new Game(position("k7/2Q5/2K5/8/8/8/8/8", "b")).result.reason).toBe(
    "stalemate",
  );
  expect(new Game(position("7k/8/8/8/8/8/8/B6K")).result.reason).toBe(
    "material",
  );
  const game = new Game();
  play(game, "g1f3 g8f6 f3g1 f6g8 g1f3 g8f6 f3g1 f6g8");
  expect(game.result.reason).toBe("repetition");
  const late = position("7k/8/8/8/8/8/8/R6K");
  late.halfMoves = 99;
  const end = new Game(late);
  play(end, "a1a2");
  expect(end.result.reason).toBe("fifty");
});

test("pawn captures include the origin file only once when two pawns can capture", () => {
  const game = new Game(position("7k/8/8/3p4/2P1P3/8/8/7K"));
  play(game, "c4d5");
  expect(game.history[0].san).toBe("cxd5");
});

test("checking underpromotion ending in a draw is not checkmate", () => {
  const game = new Game(position("8/2P5/1k6/8/8/8/8/7K"));
  play(game, "c7c8n");
  expect(game.result.reason).toBe("material");
  expect(game.history[0].san).toBe("c8=N+");
});

test("pinned en passant cannot expose the king or alter the repetition key", () => {
  const pos = position("7k/8/8/r4pPK/8/8/8/8");
  const plain = pos.repetitionKey([...pos.legalMoves()]);
  pos.passant = 21;
  const game = new Game(pos);
  expect(game.play({ from: 30, to: 21 })).toBe(false);
  expect(pos.repetitionKey(game.moves)).toBe(plain);
});

test("a rook loses castling rights even after returning home", () => {
  const game = new Game(position("4k3/8/8/8/8/8/8/R3K2R", "w", "KQ"));
  play(game, "h1h2 e8e7 h2h1 e7e8");
  expect(game.position.rights).toBe("Q");
  expect(game.play({ from: 60, to: 62 })).toBe(false);
});

test("king cannot walk into an attack from a pinned knight", () => {
  const game = new Game(position("4k3/4n3/8/2K5/8/8/8/4R3"));
  expect(game.play({ from: 26, to: 27 })).toBe(false);
});

test("same-color bishops draw but opposite-color bishops can continue", () => {
  expect(new Game(position("7k/8/8/8/8/2b5/8/B6K")).result.reason).toBe(
    "material",
  );
  expect(new Game(position("7k/8/8/8/8/3b4/8/B6K")).result).toBe(null);
});
