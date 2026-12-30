import { color, square } from "../chess/position.js";
import { course, indexOfSquare, rules } from "./course.js";
import { names } from "../ui/board.js";

export class Training {
  completed = new Set();
  constructor(saved) {
    const valid = (i) => Number.isInteger(i) && i >= 0 && i < course.length;
    this.start(valid(saved?.index) ? saved.index : 0);
    if (Array.isArray(saved?.completed))
      this.completed = new Set(saved.completed.filter(valid));
    if (
      !this.line ||
      !Number.isInteger(saved?.steps) ||
      saved.steps > this.line.length
    )
      return;
    // Rebuild the guided line from the course, never from a stored board.
    for (let i = 0; i < saved.steps; i++) {
      const [from, to] = this.example;
      this.select(from);
      this.select(to);
      if (this.awaitingReply && (i + 1 < saved.steps || !saved.awaitingReply))
        this.reply();
    }
  }
  start(index) {
    this.index = index;
    this.line = course[index].line;
    this.steps = [];
    this.awaitingReply = false;
    this.task = this.line?.[0] ?? course[index];
    this.position = course[index].position;
    this.moves = [...this.position.legalMoves()];
    this.selected = null;
    this.solved = false;
    this.feedback = "";
    this.help = 0;
    this.last = [];
  }
  get finishedTurn() {
    return this.solved || this.awaitingReply;
  }
  reply() {
    if (!this.awaitingReply) return;
    const from = indexOfSquare(this.task.reply.slice(0, 2)),
      to = indexOfSquare(this.task.reply.slice(2));
    const move = [...this.position.legalMoves(from)].find((m) => m.to === to);
    if (!move) throw Error("Invalid opening reply");
    this.position = this.position.after(move);
    this.last = [from, to];
    this.task = this.line[this.steps.length];
    this.moves = [...this.position.legalMoves()];
    this.awaitingReply = false;
    this.feedback = "";
  }
  undo() {
    if (!this.steps.length) return;
    const prior = this.steps.pop();
    this.task = this.line[this.steps.length];
    this.position = prior.position;
    this.last = prior.last;
    this.moves = [...this.position.legalMoves()];
    this.awaitingReply = this.solved = false;
    this.selected = null;
    this.help = 0;
    this.feedback = "";
  }
  get example() {
    const { example } = this.task;
    return [
      indexOfSquare(example.slice(0, 2)),
      indexOfSquare(example.slice(2)),
    ];
  }
  get choices() {
    return this.moves.filter((m) => m.from === this.selected);
  }
  get destinations() {
    return this.choices.map((m) => m.to);
  }
  get sources() {
    return [...new Set(this.moves.map((m) => m.from))];
  }
  get instruction() {
    if (this.solved) return this.task.success;
    if (this.help === 2)
      return (
        this.task.hint +
        " De " +
        square(this.example[0]) +
        " para " +
        square(this.example[1]) +
        "."
      );
    if (this.help === 1) return this.task.hint;
    if (this.selected !== null)
      return rules[this.position.board[this.selected].toLowerCase()];
    return this.task.instruction || rules[this.task.piece.toLowerCase()];
  }
  assist() {
    if (this.help === 2) {
      this.help = 0;
      this.selected = null;
      return;
    }
    this.help++;
    this.selected = null;
    this.feedback = "";
    if (this.help === 2) this.selected = this.example[0];
  }
  select(i) {
    if (this.finishedTurn) return;
    const p = this.position.board[i];
    this.feedback = "";
    this.help = 0;
    if (i === this.selected) {
      this.selected = null;
      return;
    }
    if (color(p) === "w") {
      if (!this.sources.includes(i)) {
        this.feedback = this.position.inCheck()
          ? "Seu rei está em xeque. Escolha uma peça que possa interromper o ataque."
          : "Essa peça não tem caminho livre. Tente outra peça branca.";
        return;
      }
      this.selected = i;
      return;
    }
    if (this.selected === null) {
      this.feedback =
        p === " "
          ? "Esta casa está vazia. Comece escolhendo uma peça branca."
          : "Essa peça é das pretas. Primeiro escolha a peça branca que vai jogar.";
      return;
    }
    const move = this.choices.find((m) => m.to === i);
    if (!move) {
      this.feedback = this.explain(i);
      return;
    }
    const next = this.position.after(move);
    const accepted = this.line
      ? square(move.from) + square(move.to) === this.task.example
      : this.task.accept(move, next);
    if (!accepted) {
      this.feedback = this.task.retry;
      if (this.task.id === "mate") {
        if (next.inCheck())
          this.feedback =
            "É xeque, mas o rei ainda pode escapar ou capturar a dama. Tente protegê-la com seu rei.";
        else if (next.legalMoves().next().done)
          this.feedback =
            "O rei ficou sem jogadas, mas não está sob ataque. Isso seria empate por afogamento. Tente dar xeque também.";
      }
      return;
    }
    const movedPiece = this.position.board[move.from];
    if (this.line)
      this.steps.push({ position: this.position, last: this.last });
    this.position = next;
    this.awaitingReply = Boolean(this.task.reply);
    this.solved = !this.awaitingReply;
    if (this.solved) this.completed.add(this.index);
    this.last = [move.from, move.to];
    this.selected = null;
    const distance = move.to === move.from - 16 ? "duas casas" : "uma casa";
    this.feedback =
      this.task.id === "first"
        ? "Você avançou " + distance + "."
        : names[movedPiece.toLowerCase()] +
          " de " +
          square(move.from) +
          " para " +
          square(move.to) +
          ".";
  }
  explain(i) {
    const type = this.position.board[this.selected].toLowerCase();
    if ([...this.position.candidates(this.selected)].some((m) => m.to === i)) {
      return type === "k"
        ? "Essa casa está sob ataque. O rei não pode ir para lá."
        : "Seu rei continuaria em xeque. Interrompa a linha de ataque da torre.";
    }
    if (type === "p") {
      if (i > this.selected)
        return "O peão branco não anda para trás. Avance em direção ao topo.";
      if (i % 8 !== this.selected % 8 && this.position.board[i] === " ")
        return "O peão só vai na diagonal para capturar. Para avançar, siga em frente.";
    }
    return rules[type] + " Tente uma das casas marcadas.";
  }
}
