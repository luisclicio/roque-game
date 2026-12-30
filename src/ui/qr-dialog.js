import { icon } from "./components.js";
import { QrLink } from "../network/qr-link.js";

function stop(stream) {
  stream?.getTracks().forEach((track) => track.stop());
}

export class QrDialog {
  #dialog;
  #timer;
  #stream;
  constructor(root, env) {
    this.root = root;
    this.env = env;
    root.ownerDocument.addEventListener("visibilitychange", () => {
      if (root.ownerDocument.hidden && this.#dialog?.querySelector("video"))
        this.close();
    });
  }
  close() {
    clearTimeout(this.#timer);
    stop(this.#stream);
    this.#stream = null;
    this.#dialog?.close();
    this.#dialog?.remove();
    this.#dialog = null;
  }
  #open(title, description, content, back) {
    this.close();
    const dialog = this.root.ownerDocument.createElement("dialog");
    dialog.className = "qr";
    dialog.setAttribute("aria-labelledby", "qr-title");
    dialog.innerHTML = `<h2 id="qr-title">${title}</h2><p>${description}</p>${content}<div role="status" class="feedback"></div><div class="actions"><button data-action="qr-close">${icon(back === "Voltar" ? "back" : "link")}${back}</button></div>`;
    this.#dialog = dialog;
    this.root.append(dialog);
    dialog.addEventListener("cancel", () => this.close());
    dialog.showModal();
    return dialog;
  }
  async display(image, link) {
    const { default: encode } = await import("../vendor/qr/index.js");
    const text = await QrLink.compact(link);
    image.src = encode(text, "data-url", {
      border: 4,
      scale: 6,
      ecc: text.length > 2200 ? "low" : "medium",
    });
    image.hidden = false;
  }
  async show(link, guest) {
    const dialog = this.#open(
      guest ? "Sua resposta" : "Seu convite",
      guest
        ? "Quem criou a partida deve ler este código na aba original do Roque. Aguarde aqui."
        : "No outro aparelho, abra o Roque e escolha Jogar com alguém → Entrar com convite → Ler QR Code.",
      '<img alt="QR Code da partida" hidden>',
      "Voltar",
    );
    const image = dialog.querySelector("img");
    try {
      await this.display(image, link);
      if (dialog !== this.#dialog) return;
      if (!guest)
        dialog
          .querySelector(".actions")
          .insertAdjacentHTML(
            "afterbegin",
            `<button class="primary" data-action="scan-answer">${icon("qr")}Ler resposta</button>`,
          );
    } catch {
      dialog.querySelector(".feedback").textContent =
        "Não foi possível gerar o código. Compartilhe o link por mensagem.";
    }
  }
  async scan(answer, onRead) {
    const dialog = this.#open(
      answer ? "Ler resposta" : "Ler convite",
      "Enquadre o código inteiro. A imagem fica neste aparelho.",
      '<video muted autoplay playsinline aria-label="Câmera"></video>',
      answer ? "Colar resposta" : "Colar convite",
    );
    const video = dialog.querySelector("video");
    const status = dialog.querySelector(".feedback");
    try {
      status.textContent = "Aguardando permissão para usar a câmera…";
      const stream = await this.env.navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: "environment" }, width: { ideal: 1280 } },
        audio: false,
      });
      if (dialog !== this.#dialog) return stop(stream);
      this.#stream = stream;
      video.srcObject = stream;
      await video.play();
      const { default: decode } = await import("../vendor/qr/decode.js");
      if (dialog !== this.#dialog) return;
      const canvas = dialog.ownerDocument.createElement("canvas");
      const ctx = canvas.getContext("2d", { willReadFrequently: true });
      status.textContent = "";
      const scan = async () => {
        if (dialog !== this.#dialog) return;
        const size = Math.min(video.videoWidth, video.videoHeight);
        const side = Math.min(960, size);
        let text;
        if (size > 0) {
          if (canvas.width !== side) canvas.width = canvas.height = side;
          ctx.drawImage(
            video,
            (video.videoWidth - size) / 2,
            (video.videoHeight - size) / 2,
            size,
            size,
            0,
            0,
            side,
            side,
          );
          try {
            text = decode(ctx.getImageData(0, 0, side, side));
          } catch {
            /* No readable code in this frame. */
          }
        }
        if (text) {
          try {
            const link = await QrLink.expand(text);
            if (dialog !== this.#dialog) return;
            onRead(link);
            this.close();
            return;
          } catch {
            status.textContent = answer
              ? "Leia a resposta deste convite."
              : "Leia um convite do Roque.";
          }
        }
        if (dialog === this.#dialog) this.#timer = setTimeout(scan, 200);
      };
      await scan();
    } catch {
      if (dialog !== this.#dialog) return;
      stop(this.#stream);
      video.hidden = true;
      status.textContent =
        "Câmera indisponível. Confira a permissão no navegador ou use o link.";
    }
  }
}
