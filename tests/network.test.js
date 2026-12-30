import { test, expect, afterEach } from "bun:test";
import { Invitation } from "../src/network/signaling.js";
import { Match } from "../src/network/match.js";
import { Peer } from "../src/network/peer.js";

const originalPeer = globalThis.RTCPeerConnection;
afterEach(() => {
  globalThis.RTCPeerConnection = originalPeer;
});
const base = "https://example.invalid/game/";
const sdp =
  "v=0\r\nm=application 9 UDP/DTLS/SCTP webrtc-datachannel\r\na=candidate:1\r\n";
test("an answer belongs to a specific offer and never enters the query", () => {
  const id = "1".repeat(32);
  const description = { type: "answer", sdp };
  const link = Invitation.encode(base, id, description);
  expect(link.split("#")[0]).toBe(base);
  expect(Invitation.parse(link, "answer", id)).toStrictEqual({
    id,
    online: false,
    guided: true,
    description,
  });
  for (const bad of ["", "bad", base + "#roque-v2=bad", link.slice(0, -10)])
    expect(() => Invitation.parse(bad, "answer", id)).toThrow();
  expect(() => Invitation.parse(link, "offer")).toThrow();
  expect(() => Invitation.parse(link, "answer", "2".repeat(32))).toThrow();
});
test("only the current protocol is accepted for invitations and data channels", async () => {
  let rtc;
  globalThis.RTCPeerConnection = class {
    constructor() {
      rtc = this;
    }
    iceGatheringState = "complete";
    async setRemoteDescription() {}
    async setLocalDescription() {
      this.localDescription = { type: "answer", sdp };
    }
    close() {}
  };
  const id = "a".repeat(32);
  const link = Invitation.encode(base, id, { type: "offer", sdp });
  expect(link.startsWith(base + "#roque-v2=")).toBeTruthy();
  expect(() =>
    Invitation.parse(link.replace("#roque-v2=", "#other-v1="), "offer"),
  ).toThrow(/Invalid link/);
  const offer = Invitation.parse(link, "offer");
  const guest = new Peer(base, {});
  const answer = await guest.join(offer);
  expect(answer.startsWith(base + "#roque-v2=")).toBeTruthy();
  let rejected = false;
  rtc.ondatachannel({
    channel: {
      label: "other-v1",
      close() {
        rejected = true;
      },
    },
  });
  expect(rejected).toBeTruthy();
  const channel = { label: "roque-v2" };
  rtc.ondatachannel({ channel });
  expect(typeof channel.onopen).toBe("function");
  guest.close();
});

test("rejects illegal moves, duplicate messages and wrong turns", () => {
  const match = new Match("b", { send() {} });
  expect(match.play({ from: 52, to: 36 })).toBe(false);
  const packet = { type: "move", round: 1, ply: 1, from: 52, to: 36 };
  expect(() => match.receive({ ...packet, to: 12 })).toThrow();
  expect(() => match.receive({ ...packet, ply: 2 })).toThrow();
  match.receive(packet);
  expect(() => match.receive(packet)).toThrow();
  expect(match.game.history.length).toBe(1);
});
test("peer waits for ICE gathering, serializes messages and closes on invalid data", async () => {
  let rtc;
  class FakeRTC {
    constructor(options) {
      expect(options.iceServers).toStrictEqual([]);
      rtc = this;
    }
    createDataChannel(label) {
      return (this.channel = {
        label,
        readyState: "open",
        send(text) {
          this.sent = text;
        },
      });
    }
    async setLocalDescription() {
      this.localDescription = { type: "offer", sdp };
      setTimeout(() => {
        this.iceGatheringState = "complete";
        this.onicegatheringstatechange();
      }, 1);
    }
    async setRemoteDescription(value) {
      this.remote = value;
    }
    close() {
      this.closed = true;
    }
  }
  globalThis.RTCPeerConnection = FakeRTC;
  const events = [];
  const peer = new Peer(base, {
    open: () => events.push("open"),
    recovering: (paused) => events.push(paused),
    message: (v) => events.push(v),
    lost: () => events.push("lost"),
  });
  const offer = Invitation.parse(await peer.host(), "offer");
  await peer.connect(
    Invitation.encode(base, offer.id, { type: "answer", sdp }),
  );
  expect(rtc.remote.type).toBe("answer");
  rtc.channel.onopen();
  for (const state of ["disconnected", "disconnected", "connected"]) {
    rtc.connectionState = state;
    rtc.onconnectionstatechange();
  }
  peer.send({ type: "resign" });
  rtc.channel.onmessage({ data: rtc.channel.sent });
  rtc.channel.onmessage({ data: "bad" });
  expect(events).toStrictEqual([
    "open",
    true,
    false,
    { type: "resign" },
    "lost",
  ]);
  expect(rtc.closed).toBeTruthy();
});

test("candidate gathering without a usable endpoint reports a specific error", async () => {
  const { NoCandidatesError } = await import("../src/network/peer.js");
  globalThis.RTCPeerConnection = class {
    iceGatheringState = "complete";
    createDataChannel(label) {
      return { label };
    }
    async setLocalDescription() {
      this.localDescription = {
        type: "offer",
        sdp: "v=0\r\nm=application 9 UDP/DTLS/SCTP webrtc-datachannel\r\n",
      };
    }
    close() {}
  };
  const peer = new Peer(base, {});
  await expect(peer.host()).rejects.toThrow(NoCandidatesError);
  peer.close();
});
test("invalid packets do not advance the game, and results cannot be overwritten", () => {
  const match = new Match("b", { send() {} });
  const initial = match.game.position;
  for (const packet of [
    null,
    { type: "anything" },
    { type: "move", round: 1, ply: 1, from: "52", to: 36 },
    { type: "move", round: 1, ply: 1, from: 52, to: 36, promotion: "q" },
  ]) {
    expect(() => match.receive(packet)).toThrow(/Invalid remote move/);
    expect(match.game.position).toBe(initial);
  }
  match.receive({ type: "resign", round: 1, ply: 0 });
  match.receive({ type: "move", round: 1, ply: 1, from: 52, to: 36 });
  match.resign();
  expect(match.game.result).toStrictEqual({ reason: "resign", winner: "b" });
  expect(match.game.history.length).toBe(0);
});

test("only online peers use Cloudflare STUN and answers must match the mode", async () => {
  const configs = [];
  globalThis.RTCPeerConnection = class {
    constructor(config) {
      configs.push(config);
    }
    iceGatheringState = "complete";
    createDataChannel(label) {
      return { label };
    }
    async setLocalDescription() {
      this.localDescription = { type: "offer", sdp };
    }
    close() {}
  };
  const local = new Peer(base, {});
  local.close();
  const host = new Peer(base, {}, true);
  expect(configs).toStrictEqual([
    { iceServers: [] },
    { iceServers: [{ urls: "stun:stun.cloudflare.com:3478" }] },
  ]);
  const offer = Invitation.parse(await host.host(), "offer");
  expect(offer.online).toBe(true);
  await expect(
    host.connect(
      Invitation.encode(base, offer.id, { type: "answer", sdp }, true, false),
    ),
  ).rejects.toThrow(/connection mode/);
  await expect(
    host.connect(Invitation.encode(base, offer.id, { type: "answer", sdp })),
  ).rejects.toThrow(/connection mode/);
  host.close();
});

test("a manual Wi-Fi offer only substitutes local candidate names", async () => {
  const { localOffer, isPrivateIPv4 } =
    await import("../src/network/local-address.js");
  for (const invalid of [
    "192.168.1.999",
    "172.32.0.1",
    "127.0.0.1",
    "1.1.1.1",
    "192.168.0.1\r\na=x",
    "10.0.0.01",
  ])
    expect(isPrivateIPv4(invalid)).toBe(false);
  for (const valid of ["172.16.1.1", "172.31.1.2", "10.0.0.4", "192.168.1.9"])
    expect(isPrivateIPv4(valid)).toBe(true);
  const offer = {
    type: "offer",
    sdp:
      sdp +
      "a=candidate:4 1 udp 100 test.local 4000 typ host generation 0\r\na=ice-ufrag:xyz\r\n",
  };
  const result = localOffer(offer, "192.168.1.8");
  expect(result.sdp).toBe(offer.sdp.replace("test.local", "192.168.1.8"));
  expect(offer.sdp).toContain("test.local");
  expect(() => localOffer(offer, "8.8.8.8")).toThrow();
  expect(() =>
    localOffer({ ...offer, type: "answer" }, "192.168.1.8"),
  ).toThrow();
  expect(() => localOffer({ type: "offer", sdp }, "192.168.1.8")).toThrow();
});

test("QR links round-trip both descriptions and reject excessive inflation", async () => {
  const { QrLink } = await import("../src/network/qr-link.js");
  for (const type of ["offer", "answer"]) {
    const raw = Invitation.encode(
      base,
      "e".repeat(32),
      { type, sdp: sdp.repeat(8) },
      true,
    );
    const compact = await QrLink.compact(raw);
    expect(compact.length).toBeLessThan(raw.length);
    expect(Invitation.parse(await QrLink.expand(compact), type)).toStrictEqual(
      Invitation.parse(raw, type),
    );
    expect(await QrLink.expand(raw)).toBe(raw);
  }
  const invalid = await QrLink.compact(
    Invitation.encode(base, "e".repeat(32), {
      type: "offer",
      sdp: sdp.repeat(800),
    }),
  );
  await expect(QrLink.expand(invalid)).rejects.toThrow("Invalid link size");
});

test("simultaneous rematch requests start one new round only after a result", () => {
  const queue = [];
  const players = ["w", "b"].map(
    (color, i) =>
      new Match(color, {
        send: (packet) => queue.push(() => players[1 - i].receive(packet)),
      }),
  );
  for (const m of players) m.offerRematch();
  expect(queue).toHaveLength(0);
  for (let round = 1; round <= 3; round++) {
    players[0].resign();
    queue.shift()();
    queue.shift()();
    players[0].offerRematch();
    players[1].offerRematch();
    for (const deliver of queue.splice(0)) deliver();
    for (const m of players) {
      m.receive({ type: "rematch", round });
      expect(m.round).toBe(round + 1);
      expect(m.game.result).toBeNull();
      expect(m.rematch).toBe("idle");
    }
    expect(players[0].side).toBe(round % 2 ? "b" : "w");
  }
});

test("drawn games can be replayed without accepting stale decisions", () => {
  const queued = [];
  const a = new Match("w", { send: (packet) => queued.push(packet) });
  const b = new Match("b", { send: (packet) => a.receive(packet) });
  for (let cycle = 0; cycle < 2; cycle++) {
    for (const [from, to] of [
      [62, 45],
      [6, 21],
      [45, 62],
      [21, 6],
    ]) {
      if (a.myTurn) {
        a.play({ from, to });
        b.receive(queued.shift());
      } else b.play({ from, to });
    }
  }
  expect(a.game.result.reason).toBe("repetition");
  a.offerRematch();
  b.receive(queued.shift());
  a.receive({ type: "decline", round: 0 });
  expect(a.rematch).toBe("sent");
  b.offerRematch();
  expect(a.side).toBe("b");
  expect(b.myTurn).toBe(true);
  expect(a.game.history).toHaveLength(0);
});

// Preserve ordering within each direction while varying which peer receives first.
function delayedPair() {
  const inbox = [[], []];
  const players = ["w", "b"].map(
    (side, i) =>
      new Match(side, { send: (packet) => inbox[1 - i].push(packet) }),
  );
  function deliver(i) {
    const packet = inbox[i].shift();
    expect(packet).toBeDefined();
    players[i].receive(packet);
  }
  return { players, deliver, inbox };
}
for (const first of [0, 1]) {
  test(
    "simultaneous resignations agree and allow a rematch, delivery " + first,
    () => {
      const { players, deliver } = delayedPair();
      players.forEach((m) => m.resign());
      expect(players.every((m) => m.game.result === null && !m.myTurn)).toBe(
        true,
      );
      deliver(first);
      deliver(1 - first);
      for (const m of players) {
        expect(m.game.result).toEqual({ reason: "mutual" });
        m.offerRematch();
      }
      deliver(1 - first);
      deliver(first);
      for (const m of players) {
        m.receive({ type: "resign", round: 1, ply: 0 });
        expect(m.round).toBe(2);
        expect(m.game.result).toBeNull();
      }
    },
  );
  test(
    "a mating move precedes an in-flight resignation, delivery " + first,
    () => {
      const { players, deliver } = delayedPair();
      for (const [i, from, to] of [
        [0, 53, 45],
        [1, 12, 28],
        [0, 54, 38],
      ]) {
        expect(players[i].play({ from, to })).toBe(true);
        deliver(1 - i);
      }
      players[0].resign();
      players[1].play({ from: 3, to: 39 });
      deliver(first);
      deliver(1 - first);
      for (const m of players)
        expect(m.game.result).toEqual({ reason: "mate", winner: "b" });
      expect(players[0].game.history).toEqual(players[1].game.history);
    },
  );
}
test("a resignation waits for a concurrent move and its acknowledgement", () => {
  const {
    players: [a, b],
    deliver,
  } = delayedPair();
  a.play({ from: 52, to: 36 });
  b.resign();
  deliver(0);
  deliver(1);
  expect(b.game.result).toBeNull();
  deliver(1);
  expect(a.game.result).toEqual({ reason: "resign", winner: "w" });
  expect(b.game.result).toEqual(a.game.result);
  expect(b.game.history).toEqual(a.game.history);
});
