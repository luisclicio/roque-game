import { square, color } from "../chess/position.js";
import { piece } from "./art.js";

export const names = {
  p: "Peão",
  r: "Torre",
  b: "Bispo",
  n: "Cavalo",
  q: "Dama",
  k: "Rei",
};
const describe = (p) =>
  p === " "
    ? "Casa vazia"
    : names[p.toLowerCase()] +
      " das " +
      (color(p) === "w" ? "brancas" : "pretas");

export class Board {
  navigate(event, flip = false) {
    const cell = event.target;
    const delta =
      { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -8, ArrowDown: 8 }[event.key] *
      (flip ? -1 : 1);
    if (!delta) return;
    event.preventDefault();
    const index = Number(cell.dataset.index);
    if ((delta === 1 && index % 8 === 7) || (delta === -1 && index % 8 === 0))
      return;
    const next = cell.parentElement.querySelector(
      '[data-index="' + (index + delta) + '"]',
    );
    if (!next) return;
    cell.tabIndex = -1;
    next.tabIndex = 0;
    next.focus();
  }
  render({
    pos,
    flip = false,
    hot = [],
    dots = [],
    warning,
    marks = [],
    interactive = false,
    cursor,
  }) {
    const cells = Array.from(pos, (_, z) => {
      const i = flip ? 63 - z : z,
        p = pos[i],
        name = square(i);
      const classes = ["cell"];
      if (((z % 8) + Math.floor(z / 8)) % 2) classes.push("dark");
      if (hot.includes(i)) classes.push("hot");
      if (i === warning) classes.push("warning");
      if (dots.includes(i)) classes.push(p === " " ? "target" : "capture");
      if (marks.includes(i)) classes.push("marked");
      const tag = interactive ? "button" : "div";
      const hint = dots.includes(i)
        ? p === " "
          ? "Mover para "
          : "Capturar em "
        : "";
      const semantics = !interactive
        ? p === " " && !hint && !hot.includes(i)
          ? 'role="img" aria-hidden="true"'
          : 'role="img"'
        : cursor == null
          ? ""
          : `tabindex="${i === cursor ? 0 : -1}"`;
      const state = [
        warning === i ? "em xeque" : "",
        marks.includes(i) ? "sugestão" : "",
        hot.includes(i) ? "em destaque" : "",
      ]
        .filter(Boolean)
        .join(", ");
      return `<${tag} ${semantics} class="${classes.join(" ")}" data-index="${i}" data-square="${name}" aria-label="${hint}${name}, ${describe(p)} ${state}">${piece(p)}${z % 8 ? "" : "<span>" + name[1] + "</span>"}${z >= 56 ? "<small>" + name[0] + "</small>" : ""}</${tag}>`;
    }).join("");
    return (
      '<div class="board" role="group" tabindex="-1" aria-label="Tabuleiro">' +
      cells +
      "</div>"
    );
  }
}
