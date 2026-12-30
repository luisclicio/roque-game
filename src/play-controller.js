import { effects } from "./ui/effects.js";
import { Review } from "./ui/review.js";
import { replay } from "./records.js";
import { color } from "./chess/position.js";
import { MatchView } from "./ui/match-view.js";

export class PlayController {
  get guided() {
    return this.match.guided;
  }
  close() {
    clearTimeout(this.timer);
  }
  connected = true;
  selected = null;
  promotion = null;
  confirming = false;
  score = [0, 0];
  round = 1;
  constructor(match, view, duration = 0) {
    this.started = Date.now() - 1000 * duration;
    this.current = match.game;
    this.screen = view;
    this.match = match;
    this.view = new MatchView(view);
  }
  recover(active) {
    this.recovering = active;
    this.render(active ? "" : "Conexão restabelecida.");
  }
  disconnect() {
    this.connected = false;
    this.recovering = false;
    this.render();
  }
  render(message = "") {
    this.close();
    const { game, side } = this.match;
    if (game !== this.current) {
      this.current = game;
      this.round++;
      this.cursor = null;
      this.started = Date.now();
      this.completed = false;
      this.previousCount = undefined;
      this.review = null;
    }
    const duration = Math.floor((Date.now() - this.started) / 1000);
    const changed = game.history.length !== this.previousCount;
    if (game.result && !this.completed) {
      this.completed = true;
      this.duration = duration;
      if (game.result.winner) this.score[game.result.winner === side ? 0 : 1]++;
      this.screen.records.record(this.match, duration);
      this.panelName = this.review = this.pending = null;
    } else if (changed && this.match.computer && !game.result)
      this.screen.records.record(this.match, duration);
    const moved = game.history.length > this.previousCount;
    this.previousCount = game.history.length;
    if (this.screen.name === "settings") {
      if (this.recovering || game.result)
        this.screen.feedback(
          this.recovering
            ? "Reconectando…"
            : "Partida encerrada. Feche as preferências para ver o resultado.",
        );
      else if (message) this.screen.feedback(message);
      else if (moved)
        this.screen.feedback(
          "Oponente jogou. Feche as preferências para voltar à partida.",
        );
      return;
    }
    if (this.review && !this.recovering) return;
    this.review = null;
    if (
      this.match.computer &&
      !this.panelName &&
      !this.match.myTurn &&
      !this.match.game.result &&
      !this.confirming
    ) {
      this.timer = setTimeout(() => {
        this.match.reply();
        this.render();
      }, 400);
    }
    if (this.match.game.result) {
      this.selected = this.promotion = null;
      this.confirming = false;
    }
    const root = this.screen.root,
      active = root.ownerDocument.activeElement;
    const hadFocus = root.contains(active);
    const focusedCell = hadFocus && active.matches("button.cell");
    const onBoard = focusedCell || (hadFocus && active.matches(".board"));
    const action = hadFocus ? active.dataset.action : null;
    this.cursor ??= side === "w" ? 52 : 12;
    this.view.render(this.match, {
      cursor: this.cursor,
      guided: this.guided,
      connected: this.connected,
      recovering: this.recovering,
      selected: this.selected,
      promotion: this.promotion,
      confirming: this.confirming,
      message,
      panelName: this.panelName,
      pending: this.pending,
      hiddenTips: this.hiddenTips,
      score: this.score,
      duration: this.duration,
      round: this.round,
    });
    if (hadFocus) {
      const focus =
        (onBoard
          ? (root.querySelector('button.cell[tabindex="0"]') ??
            root.querySelector(".play .board"))
          : action
            ? root.querySelector('[data-action="' + action + '"]')
            : null) ??
        root.querySelector('button.cell[tabindex="0"],.panel button,.board');
      focus?.focus({ preventScroll: true });
    }
    if (moved)
      effects(
        this.screen.root,
        this.screen.records.prefs,
        game.history.at(-1),
        this.dropped,
      );
  }
  receive(packet) {
    this.match.receive(packet);
    this.render();
  }
  navigate(event) {
    if (!event.target.matches("button.cell")) return;
    if (event.key === "Escape") {
      event.preventDefault();
      this.selected = null;
      this.render();
      return;
    }
    this.screen.board.navigate(event, this.match.side === "b");
    this.cursor = Number(
      this.screen.root.ownerDocument.activeElement.dataset.index,
    );
  }
  // The piece is already under the pointer, so don't slide it in again.
  drop(from, to) {
    this.selected = from;
    this.dropped = true;
    this.select(to);
    this.dropped = false;
  }
  // Keep an unfinished game with another person when the session ends.
  interrupt() {
    const { game, computer } = this.match;
    if (computer || game.result || !game.history.length) return false;
    game.result = { reason: "lost" };
    this.screen.records.record(
      this.match,
      Math.floor((Date.now() - this.started) / 1000),
    );
    return true;
  }
  select(i) {
    if (this.recovering) return;
    this.cursor = i;
    const { game, myTurn, side } = this.match;
    if (!myTurn || this.confirming || this.promotion !== null) return;
    if (i === this.selected) this.selected = null;
    else if (color(game.position.board[i]) === side) {
      if (this.guided && !game.moves.some((m) => m.from === i))
        return this.render("Essa peça não pode se mover agora. Tente outra.");
      this.selected = i;
    } else {
      const target = game.moves.find(
        (m) => m.from === this.selected && m.to === i,
      );
      if (!target && !this.guided && this.selected !== null)
        return this.render("Lance inválido.");
      if (!target)
        return this.render(
          this.selected === null
            ? "Escolha primeiro uma peça sua."
            : "Escolha uma das casas marcadas.",
        );
      if (target.promotion) this.promotion = i;
      else return this.commit(target);
    }
    this.render();
  }
  commit(move, approved = false) {
    if (!approved && this.screen.records.prefs.confirm) {
      this.promotion = null;
      this.pending = move;
      return this.render();
    }
    this.pending = null;
    this.match.play(move);
    this.selected = this.promotion = null;
    this.render();
  }
  back() {
    if (this.match.resigning) return;
    if (this.review || this.panelName || this.pending) {
      this.review = this.panelName = this.pending = null;
      return this.render();
    }
    if (this.promotion !== null) {
      this.promotion = this.selected = null;
      return this.render();
    }
    this.action(this.confirming ? "resume" : "confirm");
  }
  action(name) {
    if (this.recovering) return;
    if (this.review) return this.review.action(name);
    if (name === "tips") this.hiddenTips = !this.hiddenTips;
    if (name === "options" || name === "moves") this.panelName = name;
    if (name === "resume" || name === "confirm") this.panelName = null;
    if (name === "cancel") this.pending = this.selected = this.promotion = null;
    if (name === "commit" && this.pending)
      return this.commit(this.pending, true);
    const { game, side } = this.match;
    if (name === "replay" || name.startsWith("ply")) {
      this.close();
      this.review = new Review(
        this.screen,
        game,
        side,
        name === "replay" ? game.history.length : Number(name.slice(3)),
        !this.match.computer,
      );
      return;
    }
    if (
      name === "undo" &&
      this.match.computer &&
      game.history.length >= (side === "b" ? 2 : 1)
    ) {
      this.selected = null;
      this.match.game = this.current = replay(
        game.history.slice(0, this.match.myTurn ? -2 : -1),
      );
    }
    if (this.connected && name === "rematch") this.match.offerRematch();
    if (this.connected && name === "decline") this.match.declineRematch();
    if (name === "confirm") this.confirming = true;
    if (name === "resume") this.confirming = false;
    if (name === "resign" && this.confirming) this.match.resign();
    if (name.startsWith("promote-") && this.promotion !== null)
      return this.commit({
        from: this.selected,
        to: this.promotion,
        promotion: name.at(-1),
      });
    this.render();
  }
}
