import { test, expect } from "bun:test";
import { Training } from "../src/training/training.js";
import { course, indexOfSquare } from "../src/training/course.js";

function attempt(session, notation) {
  session.select(indexOfSquare(notation.slice(0, 2)));
  session.select(indexOfSquare(notation.slice(2)));
}

test("all exercises start in legal positions and both hint levels lead to a valid solution", () => {
  const session = new Training();
  course.forEach((task, i) => {
    session.start(i);
    expect(task.position.board.length).toBe(64);
    expect(task.position.inCheck("b"), String(task.id)).toBe(false);
    do {
      session.reply();
      session.assist();
      expect(session.selected).toBe(null);
      session.assist();
      expect(
        session.destinations.includes(session.example[1]),
        String(task.id),
      ).toBeTruthy();
      session.select(session.example[1]);
    } while (session.awaitingReply);
    expect(session.solved, String(task.id)).toBe(true);
    expect(session.completed.size).toBe(i + 1);
  });
});
test("legal alternatives work without following a prescribed line", () => {
  const session = new Training();
  for (const [id, line] of [
    ["first", "a2a4"],
    ["first", "d2d3"],
    ["queen", "d4d7"],
    ["queen", "d4g7"],
    ["check", "e1d1"],
    ["check", "c1e3"],
  ]) {
    session.start(course.findIndex((c) => c.id === id));
    attempt(session, line);
    expect(session.solved, String(line)).toBeTruthy();
  }
  expect(session.completed.size).toBe(3);
});
test("illegal, non-goal and unsafe moves explain the problem without advancing", () => {
  const session = new Training();
  for (const [id, line, message] of [
    ["first", "e2e5", /primeira/],
    ["capture", "e4e5", /permitido/],
    ["king", "e1d2", /sob ataque/],
    ["check", "c1b2", /continuaria/],
    ["mate", "g6h6", /escapar/],
    ["mate", "g6f7", /afogamento/],
  ]) {
    session.start(course.findIndex((c) => c.id === id));
    attempt(session, line);
    expect(session.solved, String(line)).toBe(false);
    expect(session.feedback).toMatch(message);
    expect(session.position).toBe(session.task.position);
  }
});
test("the guided opening waits for the learner and can rewind a whole turn", () => {
  const session = new Training();
  session.start(course.findIndex((t) => t.id === "opening"));
  attempt(session, "d2d4");
  expect(session.feedback).toBeTruthy();
  attempt(session, "e2e4");
  expect(session.position.side).toBe("b");
  expect(session.awaitingReply).toBe(true);
  session.reply();
  expect(session.position.board[indexOfSquare("e5")]).toBe("p");
  session.undo();
  expect(session.position).toBe(course[session.index].position);
  for (const move of ["e2e4", "g1f3", "f1c4", "e1g1"]) {
    attempt(session, move);
    session.reply();
  }
  expect(session.solved).toBe(true);
  expect(session.position.board.slice(61, 63)).toBe("RK");
  session.undo();
  expect(session.position.board[60]).toBe("K");
  expect(session.solved).toBe(false);
});
