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
