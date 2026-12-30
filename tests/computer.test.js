import { test, expect } from "bun:test";
import { ComputerMatch } from "../src/computer-match.js";

test("the computer opens as white and respects turn order", () => {
  const match = new ComputerMatch("b", true);
  expect(match.play(match.game.moves[0])).toBe(false);
  expect(match.reply()).toBe(true);
  expect(match.reply()).toBe(false);
  expect(match.play(match.game.moves[0])).toBe(true);
  expect(match.reply()).toBe(true);
  expect(match.game.history).toHaveLength(3);
});

test("the computer takes mate in one and stops playing", () => {
  const match = new ComputerMatch("w", false);
  for (const [from, to] of [
    [53, 45],
    [12, 28],
    [54, 38],
  ])
    expect(match.game.play({ from, to })).toBe(true);
  expect(match.reply()).toBe(true);
  expect(match.game.result).toEqual({ reason: "mate", winner: "b" });
  expect(match.reply()).toBe(false);
});

test("each difficulty finds a forced mate and scores threefold repetition as a draw", async () => {
  const { Position, initial } = await import("../src/chess/position.js");
  const { Game } = await import("../src/chess/game.js");
  for (let level = 0; level < 4; level++) {
    const match = new ComputerMatch("w", true, level);
    for (const [from, to] of [
      [53, 45],
      [12, 28],
      [54, 38],
    ])
      match.game.play({ from, to });
    match.reply();
    expect(match.game.result?.reason).toBe("mate");
    // Black is down a queen. Returning the knight wins a draw.
    match.game = new Game(new Position(initial.replace("q", " ")));
    const cycle = [
      [62, 45],
      [6, 21],
      [45, 62],
      [21, 6],
    ];
    for (const [from, to] of [...cycle, ...cycle.slice(0, 3)])
      expect(match.game.play({ from, to })).toBe(true);
    expect(match.reply()).toBe(true);
    expect(match.game.result?.reason).toBe("repetition");
  }
});
