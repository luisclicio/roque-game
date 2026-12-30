import { Records, replay, example } from "./records.js";
import { Review } from "./ui/review.js";
import { icon, btn } from "./ui/components.js";
import { enableDrag } from "./ui/effects.js";
import { renderAbout } from "./about.js";
import { QrDialog } from "./ui/qr-dialog.js";
import { QrLink } from "./network/qr-link.js";
import { isPrivateIPv4 } from "./network/local-address.js";
import { Peer, NoCandidatesError } from "./network/peer.js";
import { Invitation } from "./network/signaling.js";
import { ComputerMatch } from "./computer-match.js";
import { Match } from "./network/match.js";
import { View } from "./ui/view.js";
import { TrainingController } from "./training/controller.js";
import { PlayController } from "./play-controller.js";

const privacyNotice =
  "A Cloudflare (STUN) verá seu IP público. A outra pessoa também poderá vê-lo. Jogue só com quem conhece.";
const localIntro =
  "Você joga de brancas. O modo guiado mostra dicas e destinos possíveis para os dois.";
const cancel = ["Cancelar", "home"];
export class ChessApp {
  constructor(
    root,
    environment,
    createPeer = (url, events, online, guided) =>
      new Peer(url, events, online, guided),
  ) {
    this.root = root;
    this.title = root.ownerDocument.title;
    this.env = environment;
    this.records = new Records(environment);
    this.view = new View(root, this.records);
    for (const event of ["online", "offline"])
      environment.addEventListener(event, () => this.view.connectionStatus());
    enableDrag(root, () => this.play);
    root.addEventListener("keydown", (event) => this.play?.navigate(event));
    root.addEventListener("change", ({ target }) => {
      const key = target.dataset.pref;
      if (!Object.hasOwn(this.records.prefs, key)) return;
      this.records.prefs[key] = target.checked;
      root.classList.toggle("plain", !this.records.prefs.coords);
      root.classList.toggle("contrast", this.records.prefs.contrast);
      this.records.persist();
      this.view.storageNotice();
    });
    this.qr = new QrDialog(root, environment);
    this.training = new TrainingController(this.view);
    this.createPeer = createPeer;
    root.addEventListener("click", (event) => this.click(event));
  }
  async start() {
    const { location, history } = this.env;
    this.home();
    if (/^#roque-(v1|qr)=/.test(location.hash)) {
      history.replaceState(null, "", location.pathname + location.search);
      return this.view.page(
        "Convite de uma versão antiga",
        "Atualizem o Roque nos dois aparelhos e criem um novo convite.",
        [["Voltar ao início", "home"]],
      );
    }
    const compressed = location.hash.startsWith(QrLink.prefix);
    if (!compressed && !location.hash.startsWith(Invitation.prefix)) return;
    const link = location.href;
    history.replaceState(null, "", location.pathname + location.search);
    if (compressed)
      this.view.page("Lendo convite…", "Só um instante.", [cancel], {
        busy: true,
      });
    const pending = this.root.firstElementChild;
    try {
      const decoded = compressed ? await QrLink.expand(link) : link;
      if (pending !== this.root.firstElementChild) return;
      this.review(Invitation.parse(decoded, "offer"));
    } catch {
      if (pending !== this.root.firstElementChild) return;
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
      (invitation.guided
        ? "Modo guiado para os dois. "
        : "Sem dicas para os dois. ") +
        (invitation.online
          ? privacyNotice
          : "Aceite apenas convites de pessoas que conhece. O próximo passo é gerar uma resposta."),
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
    this.view.live.textContent = "";
    this.previous = null;
    this.reviewing = null;
    this.qr.close();
    this.view.online = this.view.solo = false;
    this.play?.close();
    this.peer?.close();
    this.peer = this.play = this.invitation = null;
    this.training.reset();
    this.link = "";
    this.manualAddress = false;
  }
  about() {
    renderAbout(this.root, this.env);
    this.root
      .querySelector("#share")
      .insertAdjacentHTML("afterbegin", icon("share"));
    this.root.querySelector("nav a").innerHTML =
      icon("back") + "Voltar ao jogo";
    this.env.scrollTo(0, 0);
  }
  home() {
    const fromAbout = this.root.classList.contains("about");
    this.root.ownerDocument.body.classList.remove("reading");
    this.root.ownerDocument.title = this.title;
    this.reset();
    this.view.menu("home");
    if (fromAbout)
      this.root
        .querySelector('[data-action="about"]')
        .focus({ preventScroll: true });
  }
  lost(reason) {
    if (this.play?.match.game.result) return this.play.disconnect();
    const waiting = !this.play,
      guest = this.guest,
      online = this.view.online,
      interrupted = this.play?.interrupt();
    this.reset();
    this.view.online = online && waiting && !guest;
    const retry = guest
      ? ["Entrar com novo convite", "join"]
      : ["Criar novo convite", online ? "retry-online" : "retry-local"];
    let message = online
      ? "A rede pode bloquear a conexão direta. Tentem outro Wi-Fi ou troquem quem cria a partida."
      : "Confiram se estão no mesmo Wi-Fi, fora da rede de visitantes, e se o navegador permite acesso à rede local.";
    if (online && this.env.navigator.onLine === false)
      message =
        "O navegador indica que o aparelho está sem rede. Reconecte o Wi-Fi e tente de novo.";
    else if (reason === "answer")
      message =
        "O navegador não conseguiu aplicar a resposta. Usem um convite novo e mantenham as duas abas abertas.";
    else if (waiting && guest)
      message =
        "A resposta perdeu a validade. Peça um novo convite e mantenha o jogo aberto enquanto a outra pessoa lê sua resposta.";
    else if (reason === "timeout" && waiting)
      message =
        "A resposta chegou, mas o outro aparelho não respondeu a tempo. Voltem às abas originais do jogo e confiram a rede.";
    if (interrupted) message += " A partida ficou em Minhas partidas.";
    this.view.page(
      waiting ? "Não foi possível conectar" : "Conexão perdida",
      message,
      [
        ...(waiting ? [retry] : []),
        ...(interrupted ? [["Revisar partida", "past0"]] : []),
        ...(waiting && !guest && !online
          ? [["Opções avançadas", "advanced"]]
          : []),
        ["Voltar ao início", "home"],
      ],
    );
  }
  scan(answer) {
    return this.qr.scan(answer, (link) => {
      if (answer) {
        const parsed = Invitation.parse(link, "answer", this.peer.id);
        if (parsed.online !== this.view.online)
          throw Error("Incorrect network mode");
        return this.connect(link);
      }
      this.review(Invitation.parse(link, "offer"));
    });
  }
  localAddress() {
    this.reset();
    this.view.page(
      "IP deste aparelho",
      "Nos detalhes do Wi-Fi, procure o endereço IPv4 deste aparelho. O novo convite incluirá esse IP. Compartilhe só com quem está na mesma rede e em quem você confia.",
      [["Criar convite com IP", "host-ip"], cancel],
      { address: true },
    );
  }
  async prepare(invitation, online = invitation?.online ?? false, address) {
    this.guest = Boolean(invitation);
    this.manualAddress = Boolean(address);
    this.view.online = online;
    const guided = invitation?.guided ?? this.guided;
    const side = invitation ? "b" : "w";
    this.view.page(
      "Preparando o link…",
      "Mantenha esta aba aberta.",
      [cancel],
      { busy: true },
    );
    let peer;
    try {
      peer = this.createPeer(
        this.env.location.href,
        {
          open: () => {
            if (this.peer !== peer || this.play) return;
            this.qr.close();
            this.play = new PlayController(
              new Match(side, peer, guided),
              this.view,
            );
            this.play.render();
            if (this.view.name === "settings")
              this.view.feedback(
                "Partida conectada. Feche as preferências para jogar.",
              );
          },
          message: (packet) => {
            if (peer === this.peer) this.play.receive(packet);
          },
          recovering: (active) => {
            if (peer === this.peer) this.play?.recover(active);
          },
          lost: (reason) => {
            if (peer === this.peer) this.lost(reason);
          },
        },
        online,
        guided,
      );
      this.peer = peer;
      const link = await (invitation
        ? peer.join(invitation)
        : peer.host(address));
      if (this.peer !== peer || this.play) return;
      this.link = link;
      this.share(side);
    } catch (error) {
      if (peer && this.peer !== peer) return;
      this.reset();
      this.view.page(
        "Não foi possível conectar",
        address
          ? "Confira o IPv4 deste aparelho e a permissão de rede local. O navegador precisa disponibilizar um endereço de conexão."
          : error instanceof NoCandidatesError
            ? "O navegador não encontrou uma rota de rede. Confira o Wi-Fi e a permissão de rede local ou tente outro navegador."
            : "Use um navegador com WebRTC, confira a rede e tente gerar outro convite.",
        [["Voltar ao início", "home"]],
      );
    }
  }
  share(side) {
    const host = side === "w";
    const description = host
      ? this.manualAddress
        ? "Este convite inclui seu IP local. Compartilhe só com quem vai jogar."
        : "Etapa 1 de 3 · Mostre o código ou envie o link. Depois, leia ou cole a resposta."
      : "Etapa 2 de 3 · Mostre o código ou envie o link e aguarde aqui.";
    this.view.screen(
      "invite",
      `<h1>${host ? "Mostre o convite" : "Envie a resposta"}</h1><p>${description}</p>
 <button class="expand-code" data-action="qr" aria-label="Ampliar QR Code"><img class="code" alt="QR Code da partida" hidden></button>
 <textarea readonly rows="1" aria-label="${host ? "Link do convite" : "Link da resposta"}"></textarea>
 ${btn("copy", host ? "Copiar link do convite" : "Copiar link da resposta", host ? "" : "cta")}
 ${host ? btn("scan-answer", "Ler resposta", "cta") + btn("answer", "Colar resposta") : ""}`,
      undefined,
      { status: this.view.online ? "Internet" : "Rede local" },
    );
    const image = this.root.querySelector(".code");
    this.root.querySelector("textarea").value = this.link;
    const settings = this.root.querySelector("[data-action=settings]");
    settings.disabled = true;
    this.qr
      .display(image, this.link)
      .catch(() => {
        if (!image.isConnected) return;
        image.parentElement.remove();
        this.view.feedback("QR Code indisponível. Compartilhe o link.");
      })
      .finally(() => {
        settings.disabled = false;
      });
  }
  async copy() {
    const peer = this.peer;
    const field = this.root.querySelector("textarea");
    try {
      await this.env.navigator.clipboard.writeText(field.value);
      if (field.isConnected && this.peer === peer)
        this.view.feedback("Link copiado. Envie para a outra pessoa.");
    } catch {
      if (field.isConnected) {
        field.select();
        this.view.feedback(
          "Copie manualmente o texto selecionado e envie para a outra pessoa.",
        );
      }
    }
  }
  answer() {
    return this.view.page(
      "Receba a resposta",
      "Leia o QR Code da outra pessoa ou cole o link que ela enviou de volta.",
      [
        ["Ler QR Code", "scan-answer"],
        ["Conectar", "connect"],
        ["Ver convite", "show"],
        cancel,
      ],
      { field: "Cole a resposta aqui" },
    );
  }
  async expandInput(field, action) {
    const original = field.value;
    const settings = this.root.querySelector("[data-action=settings]");
    settings.disabled = true;
    try {
      const text = await QrLink.expand(original.trim());
      if (!field.isConnected || field.value !== original) return;
      if (action === "connect") return this.connect(text);
      this.review(Invitation.parse(text, "offer"));
    } catch {
      if (field.isConnected && field.value === original)
        this.view.feedback("Link inválido. Copie o endereço completo.");
    } finally {
      settings.disabled = false;
    }
  }
  async connect(text) {
    const peer = this.peer;
    try {
      const answer = Invitation.parse(text, "answer", peer.id);
      if (answer.online !== this.view.online || answer.guided !== this.guided)
        throw Error("Unexpected connection mode");
    } catch {
      return this.view.feedback("Use a resposta completa deste convite.");
    }
    this.view.page(
      "Conectando…",
      "Voltem às abas do jogo nos dois aparelhos. Se o navegador pedir, permita o acesso à rede local.",
      [cancel],
      { busy: true },
    );
    try {
      await peer.connect(text);
    } catch {
      if (peer === this.peer) this.lost("answer");
    }
  }
  select(index) {
    if (this.play) return this.play.select(index);
    this.training.select(index);
  }
  back() {
    if (this.view.name === "settings") {
      this.root.replaceChildren(...this.previous.nodes);
      this.root.className = this.previous.classes;
      this.view.name = this.previous.name;
      this.root.classList.toggle("plain", !this.records.prefs.coords);
      this.root.classList.toggle("contrast", this.records.prefs.contrast);
      this.previous = null;
      if (this.play?.review) this.play.review.render();
      else if (this.play) this.play.render();
      this.view.storageNotice();
      this.root
        .querySelector("[data-action=settings]")
        ?.focus({ preventScroll: true });
      return;
    }
    if (this.reviewing) {
      this.reviewing = null;
      return this.view.menu("history");
    }
    if (this.play && (!this.play.match.game.result || this.play.review))
      return this.play.back();
    if (this.root.querySelector('[data-action="show"]')) return this.share("w");
    if (this.root.querySelector("#online,[data-action=generate]"))
      return this.view.menu("friends");
    this.home();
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
      if (event.target.closest("a")) {
        if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey)
          return;
        event.preventDefault();
      }
      if (action === "retry-save") {
        const ok = this.records.persist();
        this.view.storageNotice();
        if (ok) this.view.feedback("Progresso salvo.");
        return;
      }
      if (action === "about") return this.about();
      if (action === "home") return this.home();
      if (action === "save" && this.play?.match.computer) {
        if (this.records.persist()) return this.home();
        return this.view.feedback("Não foi possível salvar neste aparelho.");
      }
      if (action === "back") return this.back();
      if (action === "settings") {
        this.play?.close();
        this.previous = {
          name: this.view.name,
          classes: this.root.className,
          nodes: [...this.root.childNodes],
        };
        this.view.menu("settings");
        this.root.querySelector("#coords").focus({ preventScroll: true });
        return;
      }
      if (this.play) return this.play.action(action);
      if (this.reviewing) return this.reviewing.action(action);
      if (action === "history" || action === "friends")
        return this.view.menu(action);
      if (action === "example" || action.startsWith("past")) {
        const record = this.records.archive[Number(action.slice(4))];
        try {
          this.reviewing = new Review(
            this.view,
            record ? replay(record.moves) : example,
            record?.side ?? "w",
            undefined,
            Boolean(record && record.level == null),
            record?.result,
          );
        } catch {
          this.view.feedback("Partida indisponível.");
        }
        return;
      }
      if (/^(color|level)\d$/.test(action)) {
        this[action.slice(0, -1)] = Number(action.at(-1));
        this.view.menu(
          "solo",
          this.color,
          this.level,
          this.root.querySelector("#guided").checked,
        );
        this.root.querySelector('[data-action="' + action + '"]').focus();
        return;
      }
      if (this.training.action(action)) return;
      const field = this.root.querySelector("textarea");
      const input = field?.value;
      if (
        (action === "generate" || action === "connect") &&
        input?.includes(QrLink.prefix)
      )
        return this.expandInput(field, action);
      switch (action) {
        case "network":
          return this.view.updateConnection(
            event.target.checked,
            event.target.checked ? privacyNotice : localIntro,
          );
        case "qr":
          return this.qr.show(this.link, this.guest);
        case "qr-close": {
          const scanning = this.root.querySelector("dialog video");
          this.qr.close();
          if (scanning) {
            if (this.view.name === "invite") this.answer();
            this.root.querySelector("textarea")?.focus();
          }
          return;
        }
        case "scan-invite":
          return this.scan(false);
        case "scan-answer":
          return this.scan(true);
        case "retry-local":
          return this.prepare();
        case "retry-online":
          return this.prepare(null, true);
        case "advanced":
          return this.view.page(
            "Opções avançadas",
            "Se os aparelhos não se encontram no mesmo Wi-Fi, tente um convite com o IP local de quem cria.",
            [["Usar IP do Wi-Fi", "local-ip"], cancel],
          );
        case "local-ip":
          return this.localAddress();
        case "host-ip": {
          const address = this.root.querySelector("#local-ip").value.trim();
          if (!isPrivateIPv4(address))
            return this.view.feedback(
              "Use o IPv4 privado deste aparelho, como 192.168.1.20. Não use o IP do roteador.",
            );
          return this.prepare(null, false, address);
        }
        case "create":
          return this.view.page(
            "Xadrez a dois",
            localIntro,
            [["Criar convite", "host"], cancel],
            { connectionOption: true },
          );
        case "solo":
          this.color = 0;
          this.level = 1;
          return this.view.menu("solo");
        case "start":
        case "continue": {
          const saved = action === "continue" ? this.records.saved : null;
          const side =
            saved?.side ??
            (this.color === 2
              ? Math.random() < 0.5
                ? "w"
                : "b"
              : this.color
                ? "b"
                : "w");
          const match = new ComputerMatch(
            side,
            saved?.guided ?? this.root.querySelector("#guided").checked,
            saved?.level ?? this.level,
          );
          if (saved) match.game = replay(saved.moves);
          this.view.solo = true;
          this.play = new PlayController(match, this.view, saved?.duration);
          return this.play.render();
        }
        case "host":
          this.guided = this.root.querySelector("#guided").checked;
          return this.prepare(null, this.root.querySelector("#online").checked);
        case "accept":
          return this.prepare(this.invitation);
        case "join":
          this.view.online = false;
          return this.view.page(
            "Entrar na partida",
            "Leia o QR Code ou cole o link de quem criou a partida.",
            [
              ["Ler QR Code", "scan-invite"],
              ["Conferir convite", "generate"],
              cancel,
            ],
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
          return this.review(invitation);
        }
        case "copy":
          return this.copy();
        case "answer":
          return this.answer();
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
