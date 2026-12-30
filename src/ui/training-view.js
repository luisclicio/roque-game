import { icon } from "./components.js";
import { course } from "../training/course.js";
import { square } from "../chess/position.js";
import { button } from "./view.js";
import { names } from "./board.js";
import { piece, renderHeader } from "./art.js";

function direction(from, to) {
  const dx = (to % 8) - (from % 8),
    dy = Math.floor(from / 8) - Math.floor(to / 8);
  const distance = (n) =>
    Math.abs(n) === 1 ? "1 casa" : Math.abs(n) + " casas";
  const vertical = dy > 0 ? "para cima" : "para baixo";
  const horizontal = dx > 0 ? "à direita" : "à esquerda";
  if (Math.abs(dx) === Math.abs(dy))
    return distance(dx) + " na diagonal " + vertical + " " + horizontal;
  return [
    dy && distance(dy) + " " + vertical,
    dx && distance(dx) + " " + horizontal,
  ]
    .filter(Boolean)
    .join(" e ");
}

export class TrainingView {
  constructor(view) {
    this.view = view;
    this.root = view.root;
    this.live = this.root.ownerDocument.createElement("div");
    this.live.className = "sr-only";
    this.live.setAttribute("role", "status");
    this.live.setAttribute("aria-atomic", "true");
    this.root.after(this.live);
  }
  render(session, focus) {
    const {
      task,
      index,
      position,
      selected,
      finishedTurn: solved,
      help,
      feedback,
      last,
    } = session;
    const [source, destination] = session.example;
    const textOpen = this.root.querySelector(".practice details")?.open;
    const current = solved ? last[1] : (selected ?? source);
    const title = solved
      ? task.id === "mate"
        ? "Xeque-mate!"
        : session.awaitingReply
          ? "Boa jogada!"
          : session.line
            ? "Abertura concluída!"
            : "Muito bem!"
      : task.title;
    const progress = course
      .map(
        (item, i) =>
          `<option value="${i}" ${i === index ? "selected" : ""}>${i + 1}. ${item.title}${session.completed.has(i) ? " ✓" : ""}</option>`,
      )
      .join("");
    const completed = session.completed.size;
    const taskBar = `<div class="course"><label for="exercise">Exercício ${index + 1} de ${course.length}</label><select id="exercise">${progress}</select><progress value="${completed}" max="${course.length}" aria-label="Exercícios concluídos"></progress></div>`;
    const actions = solved
      ? this.successActions(session)
      : this.practiceActions(session);
    const subtitle = solved ? feedback : task.goal;
    const turn = session.line
      ? `<b class="turn">Jogada ${session.steps.length + (solved ? 0 : 1)} de ${session.line.length} · ${session.awaitingReply ? "Vez das pretas" : solved ? "Fim da aula" : "Sua vez"}</b>`
      : "";
    const undo = session.steps.length
      ? button("Voltar uma jogada", "undo")
      : "";
    const status = solved
      ? session.task.success
      : feedback || session.instruction;
    const summary = solved
      ? "Por que funcionou"
      : feedback
        ? "Tente de novo"
        : help
          ? "Dica"
          : selected !== null
            ? names[position.board[selected].toLowerCase()] +
              " em " +
              square(selected)
            : "Como jogar";
    const panel = `<div class="copy practice">${taskBar}
 <div class="objective">${turn}<h1 tabindex="-1">${title}</h1><p>${subtitle}</p></div>
 <div class="coach"><span aria-hidden="true">${piece(position.board[current])}</span><div><b>${summary}</b><p>${status}</p></div></div>
 ${actions}
 <div class="actions secondary">${undo}${button("Ver peças", "guide")}${button("Sair", "home")}</div>
 </div>`;
    this.view.render(
      panel,
      {
        pos: position.board,
        interactive: !solved,
        hot: solved || selected === null ? last : [selected],
        dots: solved ? [] : session.destinations,
        warning: position.inCheck()
          ? position.board.indexOf(solved ? "k" : "K")
          : null,
        marks: solved
          ? []
          : help === 2
            ? [destination]
            : selected === null && (help === 1 || index === 0)
              ? [source]
              : [],
        cursor: focus ?? current,
      },
      {
        lesson: true,
        header: renderHeader("Treino · " + completed + "/" + course.length),
      },
    );
    const target = this.root.querySelector(
      focus != null && !solved ? '[data-index="' + focus + '"]' : "h1",
    );
    const details = this.root.querySelector(".practice details");
    if (details && textOpen) details.open = true;
    target?.focus({ preventScroll: true });
    if (focus == null || solved) {
      const visible = this.root.querySelector(help ? ".board" : ".objective");
      visible.scrollIntoView?.({ block: "nearest" });
    }
    this.live.textContent = [title, subtitle, summary, status].join(". ");
  }
  successActions(session) {
    if (session.awaitingReply)
      return (
        '<div class="actions">' +
        button("Ver resposta das pretas", "reply", true) +
        "</div>"
      );
    const next = course.findIndex(
      (_, i) => i > session.index && !session.completed.has(i),
    );
    const pending =
      next < 0 ? course.findIndex((_, i) => !session.completed.has(i)) : next;
    return (
      '<div class="actions">' +
      (pending < 0
        ? button("Concluir e jogar", "home", true)
        : button(
            course[pending].line ? "Partida guiada" : "Próximo exercício",
            "task-" + pending,
            true,
          )) +
      button("Repetir exercício", "repeat") +
      "</div>"
    );
  }
  practiceActions(session) {
    const selected = session.selected !== null;
    const options = (selected ? session.destinations : session.sources)
      .map((i) => {
        const p = session.position.board[i];
        const action =
          p === " "
            ? ""
            : "Capturar " + names[p.toLowerCase()].toLowerCase() + " · ";
        const label = selected
          ? action + direction(session.selected, i)
          : names[p.toLowerCase()];
        return `<option value="${i}">${label} · ${square(i)}</option>`;
      })
      .join("");
    return `<div class="actions tools">${button(session.help === 2 ? "Ocultar dica" : session.help ? "Mostrar jogada" : "Dar uma dica", "hint")}${button(selected ? "Desmarcar" : "Recomeçar", "repeat")}</div>
 <details><summary>${icon("pieces")}Jogar por texto</summary><p>Escolha abaixo ou use as setas no tabuleiro e Enter para confirmar. Cada casa tem uma letra (coluna) e um número (linha).</p>
 <label for="choices">${selected ? "Destino" : "Peça branca"}</label>
 <select id="choices">${options}</select><div class="actions">${button(selected ? "Mover" : "Selecionar", "choose", true)}</div></details>`;
  }
}
