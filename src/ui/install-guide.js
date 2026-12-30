import { icon } from "./components.js";
export const installLabel = icon("install") + "Instalar Roque";

const manualInstall = {
  ios: "Toque em Compartilhar e depois em Adicionar à Tela de Início.",
  android: "No menu do aparelho, toque em Adicionar à tela inicial.",
  desktop: "Procure Instalar no menu do navegador.",
};
export function deviceFor({ userAgent, platform, maxTouchPoints }) {
  if (
    /iPhone|iPad|iPod/.test(userAgent) ||
    (platform === "MacIntel" && maxTouchPoints > 1)
  )
    return "ios";
  return /Android/i.test(userAgent) ? "android" : "desktop";
}

export class InstallGuide {
  open(install) {
    if (this.dialog?.open) {
      if (install) this.offer(install);
      return;
    }
    const dialog = document.createElement("dialog");
    this.dialog = dialog;
    dialog.className = "qr install-help";
    dialog.setAttribute("aria-labelledby", "install-title");
    dialog.setAttribute("aria-describedby", "install-description");
    dialog.innerHTML = `<div class="install-heading"><span class="logo" aria-hidden="true"><i></i><i></i><i></i><i></i></span><h2 id="install-title">Instalar Roque</h2></div>
    <p id="install-description"></p>
    <form method="dialog" class="actions"><button type="button" class="primary" data-confirm-install>${installLabel}</button><button>Agora não</button></form>`;
    this.offer(install);
    dialog.onclose = () => dialog.remove();
    document.body.append(dialog);
    dialog.showModal();
  }
  offer(install) {
    const button = this.dialog.querySelector("[data-confirm-install]");
    this.dialog.querySelector("p").textContent = install
      ? "Abra pelo ícone e jogue offline contra o computador."
      : manualInstall[deviceFor(navigator)];
    button.hidden = !install;
    button.onclick = install ?? null;
    button.nextElementSibling.innerHTML = install
      ? icon("close") + "Agora não"
      : icon("check") + "Entendi";
  }
  close() {
    this.dialog?.close();
  }
}
