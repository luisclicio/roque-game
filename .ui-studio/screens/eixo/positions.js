import { Training } from "../../../src/training/training.js";
import { course } from "../../../src/training/course.js";
import { guides } from "../../../src/ui/lessons.js";
import { square } from "../../../src/chess/position.js";
const training = new Training();
const lessons = [];
for (const [index, exercise] of course.entries()) {
  training.start(index);
  for (let step = 0; step < (exercise.line?.length || 1); step++) {
    const { title, goal, hint, success } = training.task;
    const [from, to] = training.example;
    const pos = training.position.board;
    training.select(from);
    const dots = training.destinations;
    training.select(to);
    if (!training.finishedTurn) throw Error(title);
    lessons.push({
      title,
      goal,
      hint,
      success,
      from,
      to,
      pos,
      dots,
      after: training.position.board,
      move: square(from) + " → " + square(to),
      step,
      index,
    });
    if (training.awaitingReply) training.reply();
  }
}
console.log(JSON.stringify({ lessons, guides: Object.values(guides) }));
