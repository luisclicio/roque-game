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
  constructor() {
    registerOffline();
    if (
      navigator.standalone ||
      matchMedia("(display-mode: standalone)").matches
    )
      document.body.classList.add("installed");
    window.addEventListener("beforeinstallprompt", (event) => {
      event.preventDefault();
      this.#prompt = event;
    });
    window.addEventListener("appinstalled", () => {
      this.#prompt = null;
      document.body.classList.add("installed");
      document.querySelector(".install-help")?.close();
    });
    document.addEventListener("click", (event) => {
      if (event.target.closest("[data-install]")) this.install();
    });
  }
  async install() {
    const prompt = this.#prompt;
    this.#prompt = null;
    if (prompt) {
      try {
        await prompt.prompt();
        await prompt.userChoice;
        return;
      } catch {
        /* Fall back to browser instructions. */
      }
    }
    const apple =
      /iPad|iPhone|iPod/.test(navigator.userAgent) ||
      (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
    const dialog = document.createElement("dialog");
    dialog.className = "qr install-help";
    dialog.setAttribute("aria-labelledby", "install-title");
    dialog.innerHTML = `<h2 id="install-title">Instalar Roque</h2><p>${apple ? "Abra o Roque no Safari, toque em Compartilhar e escolha Adicionar à Tela de Início." : "Abra o menu do navegador e procure Instalar aplicativo ou Adicionar à tela inicial. Se a opção não aparecer, tente abrir o jogo no Chrome ou Edge."}</p><p>Depois da primeira carga completa, você pode treinar sem internet.</p><form method="dialog" class="actions"><button class="primary">Entendi</button></form>`;
    dialog.onclose = () => dialog.remove();
    document.body.append(dialog);
    dialog.showModal();
  }
}
