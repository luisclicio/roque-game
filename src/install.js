import { InstallGuide } from "./ui/install-guide.js";
export function registerOffline() {
  if (
    !navigator.serviceWorker ||
    (location.protocol !== "https:" &&
      !new URLSearchParams(location.search).has("pwa"))
  )
    return;
  navigator.serviceWorker
    .register("./sw.js", { updateViaCache: "none" })
    .then((reg) => {
      document.addEventListener("visibilitychange", () => {
        if (!document.hidden) reg.update().catch(() => {});
      });
    })
    .catch(() => console.warn("Offline cache unavailable"));
}
export class Installation {
  #prompt;
  #busy = false;
  #guide = new InstallGuide();
  constructor() {
    registerOffline();
    const standalone = matchMedia("(display-mode: standalone)");
    const sync = () =>
      document.body.classList.toggle(
        "installed",
        standalone.matches || navigator.standalone === true,
      );
    sync();
    standalone.addEventListener?.("change", sync);
    window.addEventListener("beforeinstallprompt", (event) => {
      event.preventDefault();
      this.#prompt = event;
      if (this.#guide.dialog?.open) this.#guide.offer(() => this.install());
    });
    window.addEventListener("appinstalled", () => {
      this.#prompt = null;
      document.body.classList.add("installed");
      this.#guide.close();
      const feedback = document.querySelector(".home .feedback");
      if (document.querySelector(".utilities") && feedback)
        feedback.textContent = "Roque instalado.";
    });
    document.addEventListener("click", (event) => {
      const button = event.target.closest("[data-install]");
      if (
        button &&
        !this.#busy &&
        !document.body.classList.contains("installed")
      )
        this.#guide.open(this.#prompt ? () => this.install() : null);
    });
  }
  async install() {
    if (this.#busy || document.body.classList.contains("installed")) return;
    const prompt = this.#prompt;
    if (!prompt) return;
    this.#prompt = null;
    this.#busy = true;
    const button = this.#guide.dialog.querySelector("[data-confirm-install]");
    button.disabled = true;
    try {
      await prompt.prompt();
      await prompt.userChoice;
      this.#guide.close();
    } catch {
      if (button.isConnected && !document.body.classList.contains("installed"))
        this.#guide.offer(null);
    } finally {
      button.disabled = false;
      this.#busy = false;
    }
  }
}
