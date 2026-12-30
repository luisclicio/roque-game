import { test, expect, afterEach } from "bun:test";
import { Window } from "happy-dom";
import { ChessApp } from "../src/app.js";
import { Invitation } from "../src/network/signaling.js";

const base = "https://example.invalid/chess/";
const id = "a".repeat(32);
const signal = (type, guided) =>
  Invitation.encode(
    base,
    id,
    {
      type,
      sdp: "v=0\r\nm=application 9 UDP/DTLS/SCTP webrtc-datachannel\r\n",
    },
    false,
    guided,
  );
const tick = () => new Promise((resolve) => setImmediate(resolve));
function createPair() {
  const clients = [];
  function createPeer(url, events, online, guided) {
    const index = clients.length;
    clients.push(events);
    return {
      id,
      host: async () => signal("offer", guided),
      join: async (offer) => {
        expect(offer.id).toBe(id);
        return signal("answer", guided);
      },
      connect: async () => clients.forEach((c) => c.open()),
      send: (data) =>
        clients[1 - index].message(JSON.parse(JSON.stringify(data))),
      close() {},
    };
  }
  return { clients, createPeer };
}

const windows = [];
afterEach(async () => {
  for (const env of windows.splice(0)) await env.close();
});
function mount(url = base, createPeer) {
  const env = new Window({ url });
  windows.push(env);
  const root = env.document.createElement("main");
  env.document.body.append(root);
  const app = new ChessApp(root, env, createPeer);
  app.start();
  const find = (selector) => root.querySelector(selector);
  const click = (selector) => {
    const element = find(selector);
    expect(element, String(selector)).toBeTruthy();
    element.click();
  };
  return {
    app,
    env,
    root,
    find,
    action: (name) => click('[data-action="' + name + '"]'),
    move: (...squares) =>
      squares.forEach((name) => click('button[data-square="' + name + '"]')),
  };
}
test("both training paths, all six diagrams, capture and checkmate", () => {
  const ui = mount();
  ui.action("learn");
  ui.action("guide");
  for (const [n, count] of [2, 14, 13, 8, 27, 8].entries()) {
    if (n) ui.action("guide-" + n);
    expect(ui.root.querySelectorAll(".target").length).toBe(count);
  }
  ui.action("learn");
  ui.move("d2");
  expect(ui.root.querySelectorAll(".target").length).toBe(2);
  ui.move("e2", "e3");
  expect(ui.root.textContent).toMatch(/uma casa/);
  ui.action("home");
  ui.action("learn");
  ui.move("e2", "e4");
  ui.action("task-1");
  ui.move("e4", "d5");
  ui.find("#exercise").value = "9";
  ui.find("#exercise").dispatchEvent(
    new ui.env.Event("change", { bubbles: true }),
  );
  ui.move("g6", "g7");
  expect(ui.root.textContent).toMatch(/Xeque-mate!/);
});
test("two windows exchange an invitation, play, cancel and resign", async () => {
  const { createPeer } = createPair();
  const host = mount(base, createPeer);
  host.action("friends");
  host.action("create");
  host.action("host");
  await tick();
  const guest = mount(host.find("textarea").value, createPeer);
  expect(guest.env.location.hash).toBe("");
  guest.action("accept");
  await tick();
  host.action("answer");
  host.find("textarea").value = "garbage";
  host.action("connect");
  expect(host.root.textContent).toMatch(/resposta completa/);
  host.find("textarea").value = guest.find("textarea").value;
  host.action("connect");
  await tick();
  expect(guest.find(".cell").dataset.square).toBe("h1");
  expect(guest.find("button.cell")).toBe(null);
  host.move("e2");
  expect(host.root.querySelectorAll(".target").length).toBe(2);
  host.move("e4");
  guest.move("e7", "e5");
  host.move("g1", "f3");
  guest.action("options");
  guest.action("confirm");
  guest.action("resume");
  expect(host.app.play.match.game.position).toStrictEqual(
    guest.app.play.match.game.position,
  );
  expect(guest.root.textContent).toMatch(/Cf3/);
  guest.action("options");
  guest.action("confirm");
  guest.action("resign");
  expect(host.root.textContent).toMatch(/Você venceu/);
  expect(guest.root.textContent).toMatch(/Você desistiu/);
  host.action("home");
  expect(host.app.play).toBe(null);
});
test("manual invitation rejects invalid input and cancellation ignores late links", async () => {
  let resolve;
  const ui = mount(base, () => ({
    host: () =>
      new Promise((r) => {
        resolve = r;
      }),
    close() {},
  }));
  ui.action("friends");
  ui.action("join");
  ui.find("textarea").value = "not a link";
  ui.action("generate");
  expect(ui.root.textContent).toMatch(/inválido/);
  ui.action("home");
  ui.action("friends");
  ui.action("create");
  ui.action("host");
  ui.action("home");
  resolve(signal("offer"));
  await tick();
  expect(ui.find("h1").textContent).toBe("Vamos jogar?");
});

test("promotion waits for a choice and updates the remote board", async () => {
  const { createPeer, clients } = createPair();
  const white = mount(base, createPeer),
    black = mount(base, createPeer);
  white.action("friends");
  white.action("create");
  white.action("host");
  await tick();
  black.action("friends");
  black.action("join");
  black.find("textarea").value = white.find("textarea").value;
  black.action("generate");
  black.action("accept");
  await tick();
  white.action("answer");
  white.find("textarea").value = black.find("textarea").value;
  white.action("connect");
  await tick();
  white.move("a2", "a4");
  black.move("h7", "h5");
  white.move("a4", "a5");
  black.move("h5", "h4");
  white.move("a5", "a6");
  black.move("h4", "h3");
  white.move("a6", "b7");
  black.move("h3", "g2");
  white.move("b7", "a8");
  expect(white.find("h1").textContent).toBe("Promover peão");
  expect(black.app.play.match.game.position.board[0]).toBe("r");
  white.action("promote-n");
  expect(black.app.play.match.game.position.board[0]).toBe("N");
  expect(white.app.play.match.game.position.board).toBe(
    black.app.play.match.game.position.board,
  );
  clients[0].lost();
  expect(white.find("h1").textContent).toBe("Conexão perdida");
});

test("an invalid link can be dismissed without exposing it in page content", () => {
  const ui = mount(base + "#roque-v2=unreadable");
  expect(ui.env.location.hash).toBe("");
  expect(ui.find("h1").textContent).toBe("Confira o link");
  expect(ui.root.textContent).not.toMatch(/unreadable/);
  ui.action("home");
  expect(ui.find("[data-action=friends]")).toBeTruthy();
});

test("training supports text controls, a single board tab stop and returning from the guide", () => {
  const ui = mount();
  ui.action("learn");
  expect(ui.root.querySelectorAll('.cell[tabindex="0"]').length).toBe(1);
  ui.find("#choices").value = "52";
  ui.action("choose");
  expect(ui.find("#choices").textContent).toMatch(/2 casas para cima/);
  ui.action("guide");
  ui.action("learn");
  expect(ui.find("[data-square=e2]").classList.contains("hot")).toBe(true);
  ui.find("#choices").value = "36";
  ui.action("choose");
  expect(ui.root.textContent).toMatch(/duas casas/);
  ui.action("task-1");
  ui.action("hint");
  ui.action("hint");
  expect(ui.root.textContent).toMatch(/De e4 para d5/);
  ui.find("#choices").value = "27";
  ui.action("choose");
  expect(ui.find("progress").getAttribute("value")).toBe("2");
});

test("internet access requires per-game consent on both invitation paths", async () => {
  const modes = [];
  const peer = (url, events, online) => {
    modes.push(online);
    const link = (type) =>
      Invitation.encode(
        url,
        id,
        {
          type,
          sdp: "v=0\r\nm=application 9 UDP/DTLS/SCTP webrtc-datachannel\r\n",
        },
        online,
      );
    return {
      host: () => link("offer"),
      join: () => link("answer"),
      close() {},
    };
  };
  const host = mount(base, peer);
  host.action("friends");
  host.action("create");
  expect(host.find("#online").checked).toBe(false);
  host.action("network");
  expect(host.root.textContent).toMatch(/Cloudflare/);
  expect(modes).toStrictEqual([]);
  host.action("host");
  await tick();
  const link = host.find("textarea").value;
  expect(Invitation.parse(link, "offer").online).toBe(true);
  const guest = mount(link, peer);
  expect(guest.root.textContent).toMatch(/IP público/);
  guest.action("home");
  guest.action("friends");
  guest.action("join");
  guest.find("textarea").value = link;
  guest.action("generate");
  expect(guest.root.textContent).toMatch(/Cloudflare/);
  expect(modes).toStrictEqual([true]);
  guest.action("accept");
  await tick();
  expect(modes).toStrictEqual([true, true]);
  expect(Invitation.parse(guest.find("textarea").value, "answer").online).toBe(
    true,
  );
  host.action("back");
  host.action("friends");
  host.action("create");
  expect(host.find("#online").checked).toBe(false);
  host.action("network");
  host.action("network");
  host.action("host");
  expect(modes).toStrictEqual([true, true, false]);
});

test("LAN retries create a fresh peer with an explicitly supplied private IP", async () => {
  const calls = [];
  let closed = 0,
    lost;
  const ui = mount(base, (_url, events, online) => {
    lost = events.lost;
    return {
      host(address) {
        calls.push([online, address]);
        return signal("offer");
      },
      close() {
        closed++;
      },
    };
  });
  ui.action("friends");
  ui.action("create");
  ui.action("host");
  await tick();
  expect(ui.find("[data-action=local-ip]")).toBe(null);
  lost();
  ui.action("advanced");
  ui.action("local-ip");
  expect(closed).toBe(1);
  ui.find("#local-ip").value = "8.8.8.8";
  ui.action("host-ip");
  expect(ui.root.textContent).toContain("IPv4 privado");
  expect(calls.length).toBe(1);
  ui.find("#local-ip").value = "192.168.2.4";
  ui.action("host-ip");
  await tick();
  expect(calls).toStrictEqual([
    [false, undefined],
    [false, "192.168.2.4"],
  ]);
  expect(ui.root.textContent).toContain("inclui seu IP local");
  lost();
  ui.action("advanced");
  ui.action("local-ip");
  expect(ui.find("#local-ip").value).toBe("");
  ui.action("home");
  ui.action("friends");
  ui.action("create");
  ui.action("network");
  ui.action("host");
  await tick();
  expect(ui.find('[data-action="local-ip"]')).toBe(null);
});

test("a short interruption pauses input and resumes the same game", async () => {
  const { createPeer, clients } = createPair();
  const host = mount(base, createPeer);
  host.action("friends");
  host.action("create");
  host.action("host");
  await tick();
  const guest = mount(host.find("textarea").value, createPeer);
  guest.action("accept");
  await tick();
  host.action("answer");
  host.find("textarea").value = guest.find("textarea").value;
  host.action("connect");
  await tick();
  host.move("e2", "e4");
  clients[1].recovering(true);
  expect(guest.find("h1").textContent).toBe("Reconectando…");
  expect(guest.find("button.cell")).toBeNull();
  clients[1].recovering(false);
  guest.move("e7", "e5");
  expect(host.app.play.match.game.history.length).toBe(2);
  expect(guest.app.play.match.game.position).toStrictEqual(
    host.app.play.match.game.position,
  );
});

test("a denied camera preserves manual entry and never connects", async () => {
  const { createPeer, clients } = createPair();
  const ui = mount(base, createPeer);
  ui.action("friends");
  ui.action("join");
  ui.find("textarea").value = "pending";
  ui.action("scan-invite");
  await tick();
  expect(ui.find("dialog .feedback").textContent).toContain(
    "Câmera indisponível",
  );
  ui.action("qr-close");
  expect(ui.find("textarea").value).toBe("pending");
  expect(clients.length).toBe(0);
});

test("QR approval preserves privacy and closing a pending scan stops late media", async () => {
  const ui = mount();
  ui.action("friends");
  ui.action("join");
  let resolve;
  let stopped = false;
  Object.defineProperty(ui.env.navigator, "mediaDevices", {
    value: { getUserMedia: () => new Promise((r) => (resolve = r)) },
  });
  ui.action("scan-invite");
  ui.action("qr-close");
  resolve({
    getTracks: () => [
      {
        stop() {
          stopped = true;
        },
      },
    ],
  });
  await tick();
  expect(stopped).toBe(true);
  expect(ui.find("dialog")).toBeNull();
});

test("guidance is shared and rematches reuse the channel with colors reversed", async () => {
  const { createPeer, clients } = createPair();
  const host = mount(base, createPeer);
  host.action("friends");
  host.action("create");
  host.find("#guided").click();
  host.action("host");
  await tick();
  const guest = mount(host.find("textarea").value, createPeer);
  expect(guest.root.textContent).toContain("Sem dicas para os dois");
  guest.action("accept");
  await tick();
  host.action("answer");
  host.find("textarea").value = guest.find("textarea").value;
  host.action("connect");
  await tick();
  expect(host.find("[role=switch]")).toBeNull();
  expect(host.find(".tip,.marked")).toBeNull();
  host.move("e2");
  expect(host.find(".target,.capture")).toBeNull();
  host.move("e5");
  expect(host.app.play.match.game.history.length).toBe(0);
  host.move("e4");
  expect(guest.find(".tip,.marked,[role=switch]")).toBeNull();
  guest.action("options");
  guest.action("confirm");
  guest.action("resign");
  host.action("rematch");
  expect(host.root.textContent).toContain("Aguardando");
  expect(guest.root.textContent).toContain("Aceitar revanche");
  guest.action("rematch");
  expect(guest.find(".cell").dataset.square).toBe("a8");
  expect(host.find(".cell").dataset.square).toBe("h1");
  expect(host.find(".tip,.marked")).toBeNull();
  expect(host.app.play.match.game.history).toHaveLength(0);
  expect(clients).toHaveLength(2);
  guest.move("f2", "f3");
  host.move("e7", "e5");
  guest.move("g2", "g4");
  host.move("d8", "h4");
  guest.action("rematch");
  host.action("decline");
  expect(guest.root.textContent).toContain("Revanche recusada");
  expect(host.find("[data-action=rematch]")).toBeNull();
  clients[0].lost();
  expect(host.root.textContent).toContain("Você venceu");
  expect(host.root.textContent).toContain("conexão foi encerrada");
});

test("solo play has its own fixed guidance and cancels pending replies on exit", async () => {
  const ui = mount();
  ui.action("solo");
  ui.find("#guided").click();
  ui.action("start");
  expect(ui.root.textContent).toContain("Computador");
  ui.move("e2");
  expect(ui.find(".tip,.marked,.target")).toBeNull();
  ui.move("e4");
  const match = ui.app.play.match;
  ui.action("options");
  ui.action("confirm");
  ui.action("resign");
  ui.action("rematch");
  expect(match.side).toBe("b");
  expect(match.guided).toBe(false);
  ui.app.home();
  await Bun.sleep(500);
  expect(match.game.history).toHaveLength(0);
  expect(ui.find("[data-action=solo]")).toBeTruthy();
});

test("solo settings, confirmation, undo, saved play and review share the same legal moves", () => {
  const ui = mount();
  ui.action("settings");
  ui.find("#confirm").click();
  ui.find("#coords").click();
  ui.action("back");
  expect(ui.root.classList.contains("plain")).toBe(true);
  ui.action("solo");
  ui.action("level3");
  ui.action("start");
  expect(ui.app.play.match.level).toBe(3);
  ui.move("e2", "e4");
  expect(ui.app.play.match.game.history).toHaveLength(0);
  ui.action("commit");
  ui.action("undo");
  expect(ui.app.play.match.game.history).toHaveLength(0);
  ui.move("d2", "d4");
  ui.action("commit");
  ui.action("options");
  ui.action("save");
  ui.action("continue");
  expect(ui.app.play.match.game.history[0].san).toBe("d4");
  ui.action("moves");
  ui.action("ply1");
  ui.action("prev");
  expect(ui.find("[data-square=d2] svg")).toBeTruthy();
  ui.action("next");
  expect(ui.find("[data-square=d4] svg")).toBeTruthy();
  ui.app.back();
  ui.action("options");
  ui.action("confirm");
  ui.action("resign");
  ui.action("home");
  expect(ui.find("[data-action=continue]")).toBeNull();
  ui.action("history");
  ui.action("past0");
  expect(ui.find("[data-square=d4] svg")).toBeTruthy();
  ui.app.back();
  ui.action("example");
  expect(ui.root.textContent).toContain("14 de 14");
});

test("saved games restore from local storage without network choices or invitation data", () => {
  const ui = mount();
  ui.action("solo");
  ui.action("start");
  ui.move("e2", "e4");
  ui.app.home();
  const root = ui.env.document.createElement("main");
  const restored = new ChessApp(root, ui.env);
  restored.start();
  root.querySelector("[data-action=continue]").click();
  expect(restored.play.match.game.history[0].san).toBe("e4");
  restored.reset();
  expect(ui.env.localStorage.getItem("roque.v1")).not.toContain("roque-v2=");
});

test("QR and copy are available together and scanner fallback keeps the original invitation", async () => {
  const { createPeer: peer } = createPair();
  const ui = mount(base, peer);
  ui.action("friends");
  ui.action("create");
  ui.action("host");
  await tick();
  const link = ui.find("textarea").value;
  expect(ui.find(".code")).toBeTruthy();
  expect(ui.find("[data-action=copy]")).toBeTruthy();
  ui.action("scan-answer");
  ui.action("qr-close");
  expect(ui.find("textarea").readOnly).toBe(false);
  ui.app.back();
  expect(ui.find("textarea").value).toBe(link);
  ui.app.home();
});

test("malformed unfinished game cannot erase a valid archive", async () => {
  const { Records } = await import("../src/records.js");
  const ui = mount();
  const archive = [
    {
      side: "w",
      moves: [],
      duration: 3,
      result: { reason: "resign", winner: "b" },
    },
  ];
  ui.env.localStorage.setItem(
    "roque.v1",
    JSON.stringify({
      archive,
      saved: {
        side: "w",
        guided: true,
        level: 2,
        duration: 10,
        moves: [{ from: 52, to: 28 }],
      },
    }),
  );
  const records = new Records(ui.env);
  expect(records.saved).toBeNull();
  records.prefs.coords = false;
  expect(records.persist()).toBe(true);
  expect(new Records(ui.env).archive).toEqual(archive);
});
test("a failed autosave stays visible and clears after successful retry", () => {
  const ui = mount();
  const { records } = ui.app;
  records.env = {
    localStorage: {
      setItem() {
        throw Error("quota");
      },
    },
  };
  ui.action("solo");
  ui.action("start");
  expect(ui.find(".storage-warning")).toBeTruthy();
  ui.move("e2");
  expect(ui.find(".storage-warning")).toBeTruthy();
  records.env = ui.env;
  ui.move("e4");
  expect(ui.find(".storage-warning")).toBeNull();
  ui.app.home();
});
test("training restores progress and board preferences", () => {
  const ui = mount();
  ui.action("settings");
  ui.find("#coords").click();
  ui.find("#contrast").click();
  ui.action("back");
  ui.action("learn");
  ui.move("e2", "e4");
  ui.find("#exercise").value = "10";
  ui.find("#exercise").dispatchEvent(
    new ui.env.Event("change", { bubbles: true }),
  );
  ui.move("e2", "e4");
  ui.action("reply");
  ui.action("home");
  const root = ui.env.document.createElement("main");
  ui.env.document.body.append(root);
  const app = new ChessApp(root, ui.env);
  app.start();
  root.querySelector("[data-action=learn]").click();
  expect(root.matches(".plain.contrast")).toBe(true);
  expect(app.training.session.completed.has(0)).toBe(true);
  expect(app.training.session.index).toBe(10);
  expect(app.training.session.steps.length).toBe(1);
  expect(app.training.session.awaitingReply).toBe(false);
});
test("a remote move updates the game behind preferences without closing them", async () => {
  const { createPeer, clients } = createPair();
  const host = mount(base, createPeer);
  host.action("friends");
  host.action("create");
  host.action("host");
  await tick();
  const guest = mount(host.find("textarea").value, createPeer);
  guest.action("accept");
  await tick();
  host.action("answer");
  host.find("textarea").value = guest.find("textarea").value;
  host.action("connect");
  guest.action("settings");
  host.move("e2", "e4");
  clients[1].recovering(true);
  clients[1].recovering(false);
  expect(guest.find("h1").textContent).toBe("Preferências");
  guest.action("back");
  guest.move("e7", "e5");
  expect(host.app.play.match.game.history.length).toBe(2);
});
test("compressed links can be pasted on both sides", async () => {
  const { QrLink } = await import("../src/network/qr-link.js");
  const { createPeer } = createPair();
  const host = mount(base, createPeer);
  host.action("friends");
  host.action("create");
  host.action("host");
  await tick();
  const guest = mount(base, createPeer);
  guest.action("friends");
  guest.action("join");
  for (const [ui, type, action] of [
    [guest, "offer", "generate"],
    [host, "answer", "connect"],
  ]) {
    const link = Invitation.encode(base, id, {
      type,
      sdp: "v=0\r\nm=application 9 UDP/DTLS/SCTP webrtc-datachannel\r\n".repeat(
        10,
      ),
    });
    const field = ui.find("textarea");
    field.value = await QrLink.compact(link);
    expect(field.value).toContain(QrLink.prefix);
    await ui.app.expandInput(field, action);
    if (type === "offer") {
      guest.action("accept");
      await tick();
      host.action("answer");
    }
  }
  expect(host.app.play.match.side).toBe("w");
  expect(guest.app.play.match.side).toBe("b");
});
test("read-only review retains resignation in completed and archived games", () => {
  const ui = mount();
  ui.action("solo");
  ui.action("start");
  ui.action("options");
  ui.action("confirm");
  ui.action("resign");
  ui.action("replay");
  expect(ui.root.textContent).toContain("Você desistiu");
  ui.app.back();
  ui.action("home");
  ui.action("history");
  ui.action("past0");
  expect(ui.root.textContent).toContain("Você desistiu");
  expect(ui.root.textContent).toContain("Concluir revisão");
});

test("settings cannot detach a pending QR code, and remain available after it resolves", async () => {
  const { createPeer } = createPair();
  const ui = mount(base, createPeer);
  const pending = Promise.withResolvers();
  ui.app.qr.display = () => pending.promise;
  ui.action("friends");
  ui.action("create");
  ui.action("host");
  await tick();
  const link = ui.find("textarea").value;
  expect(ui.find("[data-action=settings]").disabled).toBe(true);
  pending.resolve();
  await tick();
  ui.action("settings");
  expect(ui.find("h1").textContent).toBe("Preferências");
  ui.action("back");
  expect(ui.find("textarea").value).toBe(link);
  ui.app.home();
});

test("solo keyboard focus survives computer replies and Escape clears selection", async () => {
  const ui = mount();
  ui.action("solo");
  ui.action("start");
  const key = (key) =>
    ui.env.document.activeElement.dispatchEvent(
      new ui.env.KeyboardEvent("keydown", { key, bubbles: true }),
    );
  ui.find("[data-square=e2]").focus();
  ui.move("e2");
  key("Escape");
  expect(ui.app.play.selected).toBeNull();
  ui.move("e2");
  key("ArrowUp");
  key("ArrowUp");
  expect(ui.env.document.activeElement.dataset.square).toBe("e4");
  ui.env.document.activeElement.click();
  await Bun.sleep(600);
  expect(ui.env.document.activeElement.dataset.square).toBe("e4");
  expect(ui.root.querySelectorAll('button.cell[tabindex="0"]').length).toBe(1);
  expect(ui.app.view.live.textContent).toContain("Sua vez");
  ui.app.home();
});

test("a lost connection archives the unfinished game for review", async () => {
  const { clients, createPeer } = createPair();
  const host = mount(base, createPeer);
  host.action("friends");
  host.action("create");
  host.action("host");
  await tick();
  const guest = mount(host.find("textarea").value, createPeer);
  guest.action("accept");
  await tick();
  host.action("answer");
  host.find("textarea").value = guest.find("textarea").value;
  host.action("connect");
  await tick();
  host.move("e2", "e4");
  clients[0].lost();
  expect(host.find("h1").textContent).toBe("Conexão perdida");
  expect(host.app.records.archive).toHaveLength(1);
  host.action("past0");
  expect(host.root.textContent).toMatch(/Conexão perdida · Lance 1 de 1/);
  host.action("back");
  expect(host.root.textContent).toMatch(/Partida interrompida/);
  expect(host.root.textContent).toMatch(/1 lance ·/);
});

test("a dropped piece does not slide again and unguided taps explain themselves", () => {
  const ui = mount();
  ui.action("solo");
  ui.find("#guided").checked = false;
  ui.action("start");
  ui.move("e5");
  expect(ui.find(".feedback").textContent).toBe(
    "Escolha primeiro uma peça sua.",
  );
  let slides = 0;
  ui.env.SVGElement.prototype.animate = () => slides++;
  ui.app.play.drop(52, 36);
  expect(ui.app.play.match.game.history).toHaveLength(1);
  expect(slides).toBe(0);
  ui.action("undo");
  ui.move("e2", "e4");
  expect(slides).toBe(1);
});

test("only the check lesson starts with the king in check", async () => {
  const { course } = await import("../src/training/course.js");
  expect(course.filter((c) => c.position.inCheck()).map((c) => c.id)).toEqual([
    "check",
  ]);
});
