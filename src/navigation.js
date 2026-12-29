// Like Zás, keep at most one disposable entry above the home screen.
// Neither moves nor connection details belong in browser history.
export class Navigation {
  #dropping = false;
  #timeout;
  constructor(app) {
    this.app = app;
    this.env = app.env;
    const { document, history, location } = this.env;
    this.base = location.pathname + location.search;
    const about = location.hash === "#sobre";
    if (about && !history.state?.roque) {
      history.replaceState(null, "", this.base);
    }
    this.env.addEventListener("popstate", () => {
      clearTimeout(this.#timeout);
      if (!this.#dropping) {
        if (location.hash === "#sobre" && !app.play) app.about();
        else if (!history.state?.roque) this.back();
      }
      this.#dropping = false;
      this.sync();
    });
    // Screen replacements and native dialogs can also originate outside clicks.
    const observer = new this.env.MutationObserver(() => this.sync());
    observer.observe(app.root, { childList: true });
    observer.observe(document.body, { childList: true });
    document.addEventListener("close", () => this.sync(), true);
    if (about) app.about();
    this.sync();
  }
  sync() {
    if (this.#dropping) return;
    const { history, document } = this.env;
    const home =
      this.app.root.querySelector(".utilities") &&
      !document.querySelector("dialog[open]");
    if (!home) {
      const about = this.app.root.classList.contains("about");
      const url = this.base + (about ? "#sobre" : "");
      if (!history.state?.roque) history.pushState({ roque: true }, "", url);
      else if (this.env.location.hash !== (about ? "#sobre" : ""))
        history.replaceState({ roque: true }, "", url);
    } else if (history.state?.roque) {
      this.#dropping = true;
      history.back();
      this.#timeout = setTimeout(() => {
        this.#dropping = false;
      }, 1000);
    }
  }
  back() {
    const { root, play, training } = this.app;
    const dialog = this.env.document.querySelector("dialog[open]");
    if (dialog) {
      if (root.contains(dialog)) this.app.qr.close();
      else dialog.close();
      return;
    }
    if (play && !play.match.game.result) return play.back();
    if (training.session && root.querySelector(".library"))
      return training.action("learn");
    if (root.querySelector('[data-action="show"]')) return this.app.share("w");
    this.app.home();
  }
}
