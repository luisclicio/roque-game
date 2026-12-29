import { Peer, NoCandidatesError } from "./network/peer.js";
import { Invitation } from "./network/signaling.js";
import { Match } from "./network/match.js";
import { View } from "./ui/view.js";
import { TrainingController } from "./training/controller.js";
import { PlayController } from "./play-controller.js";

const privacyNotice =
  "A Cloudflare (STUN) verá seu IP público. A outra pessoa também poderá vê-lo. Jogue só com quem conhece.";
const localIntro = "Jogue na mesma rede ou pratique sozinho antes de começar.";
const cancel = ["Cancelar", "home"];
export class ChessApp {
  constructor(
    root,
    environment,
    createPeer = (url, events, online) => new Peer(url, events, online),
  ) {
    this.root = root;
    this.env = environment;
    this.view = new View(root);
    this.training = new TrainingController(this.view);
    this.createPeer = createPeer;
    root.addEventListener("click", (event) => this.click(event));
  }
  start() {
    const { location, history } = this.env;
    this.home();
    if (!location.hash.startsWith(Invitation.prefix)) return;
    const link = location.href;
    history.replaceState(null, "", location.pathname + location.search);
    try {
      this.review(Invitation.parse(link, "offer"));
    } catch {
      this.view.page(
        "Confira o link",
        "Se recebeu uma resposta, cole o link na aba onde criou a partida. Para entrar, use o convite original.",
        [["Voltar ao início", "home"]],
      );
    }
  }
  review(invitation) {
    this.invitation = invitation;
    this.view.online = invitation.online;
    this.view.page(
      "Você joga de pretas",
      invitation.online
        ? privacyNotice
        : "Aceite apenas convites de pessoas que conhece. O próximo passo é gerar uma resposta.",
      [
        [
          invitation.online ? "Aceitar e ativar internet" : "Aceitar convite",
          "accept",
        ],
        cancel,
      ],
    );
  }
  reset() {
    this.view.online = false;
    this.peer?.close();
    this.peer = this.play = this.invitation = null;
    this.training.reset();
    this.link = "";
  }
  home() {
    this.reset();
    this.view.page(
      "Xadrez a dois",
      localIntro,
      [
        ["Criar partida", "host"],
        ["Entrar com convite", "join"],
        ["Aprender a jogar", "learn"],
      ],
      { connectionOption: true },
    );
  }
  lost() {
    if (this.play?.match.game.result) return;
    const online = this.view.online;
    this.reset();
    this.view.page(
      "Conexão perdida",
      online
        ? "Algumas redes bloqueiam a conexão direta. Mantenham as duas abas abertas e tentem outra rede ou um novo convite."
        : "Verifiquem se os aparelhos estão na mesma rede e se as duas abas continuam abertas. Criem um novo convite.",
      [["Voltar ao início", "home"]],
    );
  }
  async prepare(invitation, online = invitation?.online ?? false) {
    this.view.online = online;
    const side = invitation ? "b" : "w";
    this.view.page("Preparando o link…", "Mantenha esta aba aberta.", [cancel]);
    let peer;
    try {
      peer = this.createPeer(
        this.env.location.href,
        {
          open: () => {
            if (this.peer !== peer) return;
            this.play = new PlayController(new Match(side, peer), this.view);
            this.play.render();
          },
          message: (packet) => {
            if (peer === this.peer) this.play.receive(packet);
          },
          lost: () => {
            if (peer === this.peer) this.lost();
          },
        },
        online,
      );
      this.peer = peer;
      const link = await (invitation ? peer.join(invitation) : peer.host());
      if (this.peer !== peer || this.play) return;
      this.link = link;
      this.share(side);
    } catch (error) {
      if (peer && this.peer !== peer) return;
      this.reset();
      this.view.page(
        "Não foi possível conectar",
        error instanceof NoCandidatesError && !online
          ? "O navegador não encontrou uma conexão local para o jogo. Confira o acesso à rede local ou tente outro navegador."
          : "Use um navegador com WebRTC, confira a rede e tente gerar outro convite.",
        [["Voltar ao início", "home"]],
      );
    }
  }
  share(side) {
    const host = side === "w";
    this.view.page(
      host ? "Convide alguém" : "Envie a resposta",
      host
        ? "Envie este link para a outra pessoa. Mantenha esta aba aberta para colar a resposta."
        : "Envie este link a quem criou a partida. Aguarde aqui até a outra pessoa colar a resposta.",
      [
        [host ? "Copiar convite" : "Copiar resposta", "copy"],
        ...(host ? [["Já tenho a resposta", "answer"]] : []),
        cancel,
      ],
      { field: host ? "Convite" : "Resposta", output: this.link },
    );
  }
  async copy() {
    const peer = this.peer;
    const field = this.root.querySelector("textarea");
    field.select();
    try {
      await this.env.navigator.clipboard.writeText(field.value);
      if (field.isConnected && this.peer === peer)
        this.view.feedback("Link copiado. Envie para a outra pessoa.");
    } catch {
      if (field.isConnected)
        this.view.feedback(
          "Copie manualmente o texto selecionado e envie para a outra pessoa.",
        );
    }
  }
  async connect(text) {
    const peer = this.peer;
    try {
      if (Invitation.parse(text, "answer", peer.id).online !== this.view.online)
        throw Error("Unexpected connection mode");
    } catch {
      return this.view.feedback("Use a resposta completa deste convite.");
    }
    this.view.page("Conectando…", "Mantenham as duas abas abertas.", [cancel]);
    try {
      await peer.connect(text);
    } catch {
      if (peer === this.peer) this.lost();
    }
  }
  select(index) {
    if (this.play) return this.play.select(index);
    this.training.select(index);
  }
  click(event) {
    const cell = event.target.closest("button[data-index]");
    const action = event.target.closest("[data-action]")?.dataset.action;
    try {
      if (cell) {
        this.select(Number(cell.dataset.index));
        if (event.detail === 0)
          this.root
            .querySelector('button[data-index="' + cell.dataset.index + '"]')
            ?.focus({ preventScroll: true });
        return;
      }
      if (!action) return;
      if (action === "home") return this.home();
      if (this.play) return this.play.action(action);
      if (this.training.action(action)) return;
      const input = this.root.querySelector("textarea")?.value;
      switch (action) {
        case "network":
          return this.view.updateConnection(
            event.target.checked,
            event.target.checked ? privacyNotice : localIntro,
          );
        case "host":
          return this.prepare(null, this.root.querySelector("#online").checked);
        case "accept":
          return this.prepare(this.invitation);
        case "join":
          return this.view.page(
            "Entrar na partida",
            "Cole o convite recebido. Você joga de pretas.",
            [["Gerar resposta", "generate"], cancel],
            { field: "Cole o convite aqui" },
          );
        case "generate": {
          let invitation;
          try {
            invitation = Invitation.parse(input, "offer");
          } catch {
            return this.view.feedback(
              "Convite inválido. Cole o link completo.",
            );
          }
          if (invitation.online) return this.review(invitation);
          return this.prepare(invitation);
        }
        case "copy":
          return this.copy();
        case "answer":
          return this.view.page(
            "Cole a resposta",
            "Use o link que a outra pessoa enviou de volta.",
            [["Conectar", "connect"], ["Ver convite", "show"], cancel],
            { field: "Cole a resposta aqui" },
          );
        case "show":
          return this.share("w");
        case "connect":
          return this.connect(input);
      }
    } catch (error) {
      if (!this.play) throw error;
      this.lost();
    }
  }
}
