import { Training } from "./training.js";
import { TrainingView } from "../ui/training-view.js";
import { guides } from "../ui/lessons.js";
import { course } from "./course.js";

export class TrainingController {
  constructor(view) {
    this.view = view;
    this.panel = new TrainingView(view);
    const root = view.root;
    root.addEventListener("change", (event) => {
      if (event.target.id === "exercise")
        this.action("task-" + event.target.value);
    });
    root.addEventListener("keydown", (event) => this.navigate(event));
  }
  reset() {
    this.session = null;
    this.panel.live.textContent = "";
  }
  action(action) {
    if (action === "learn") this.session ??= new Training();
    if (!this.session) return false;
    if (Object.hasOwn(guides, action)) {
      this.view.guide(guides[action]);
      this.view.root.querySelector("h1").focus({ preventScroll: true });
      return true;
    }
    const s = this.session;
    if (action === "choose") {
      const i = Number(this.view.root.querySelector("#choices").value);
      this.select(i);
      const details = this.view.root.querySelector("details");
      if (details) {
        details.open = true;
        this.view.root.querySelector("#choices").focus();
      }
      return true;
    }
    if (action === "reply") s.reply();
    if (action === "undo") s.undo();
    if (action === "repeat") {
      if (s.selected != null) s.select(s.selected);
      else s.start(s.index);
    }
    if (action === "hint") s.assist();
    if (action.startsWith("task-")) {
      const index = Number(action.slice(5));
      if (course[index]) s.start(index);
    }
    this.panel.render(s);
    return true;
  }
  select(i) {
    this.session.select(i);
    this.panel.render(this.session, i);
  }
  navigate(event) {
    if (!this.session || !event.target.matches("button.cell")) return;
    const cell = event.target,
      i = Number(cell.dataset.index);
    const delta = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -8, ArrowDown: 8 }[
      event.key
    ];
    if (event.key === "Escape") {
      event.preventDefault();
      this.action("repeat");
      return;
    }
    if (!delta) return;
    event.preventDefault();
    if ((delta === -1 && i % 8 === 0) || (delta === 1 && i % 8 === 7)) return;
    const next = this.view.root.querySelector(
      '[data-index="' + (i + delta) + '"]',
    );
    if (next) {
      cell.tabIndex = -1;
      next.tabIndex = 0;
      next.focus();
    }
  }
}
