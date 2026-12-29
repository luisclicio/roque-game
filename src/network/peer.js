import { localOffer } from "./local-address.js";
import { Invitation, PROTOCOL } from "./signaling.js";

export class NoCandidatesError extends Error {}

// One connection per invitation. Gather all candidates before sharing the link.
export class Peer {
  #rtc;
  #online;
  #guided;
  #channel;
  #timer;
  #closed = false;
  #recovering = false;
  #cancel;
  constructor(url, events, online = false, guided = true) {
    this.url = url;
    this.events = events;
    this.#online = online;
    this.#guided = guided;
    this.#rtc = new RTCPeerConnection({
      iceServers: online ? [{ urls: "stun:stun.cloudflare.com:3478" }] : [],
    });
    this.#rtc.onconnectionstatechange = () => {
      const state = this.#rtc.connectionState;
      if (state === "failed" || state === "closed") this.#fail();
      if (this.#closed || this.#channel?.readyState !== "open") return;
      if (state === "disconnected" && !this.#recovering) {
        this.#recovering = true;
        this.#deadline(30000);
        this.events.recovering?.(true);
      }
      if (state === "connected" && this.#recovering) {
        this.#recovering = false;
        clearTimeout(this.#timer);
        this.events.recovering?.(false);
      }
    };
  }
  #deadline(ms) {
    clearTimeout(this.#timer);
    this.#timer = setTimeout(() => this.#fail("timeout"), ms);
  }
  #fail(reason) {
    if (this.#closed) return;
    this.close();
    this.events.lost(reason);
  }
  #bind(channel) {
    if (this.#closed || this.#channel || channel.label !== PROTOCOL) {
      channel.close();
      return;
    }
    this.#channel = channel;
    channel.onopen = () => {
      if (this.#closed) return;
      clearTimeout(this.#timer);
      this.events.open();
    };
    channel.onmessage = (event) => {
      if (this.#closed) return;
      try {
        if (typeof event.data !== "string" || event.data.length > 256)
          throw Error("Invalid packet");
        this.events.message(JSON.parse(event.data));
      } catch {
        this.#fail();
      }
    };
    channel.onerror = channel.onclose = () => this.#fail();
  }
  async #link(address) {
    const rtc = this.#rtc;
    await rtc.setLocalDescription();
    if (rtc.iceGatheringState !== "complete") {
      await new Promise((resolve, reject) => {
        let settled;
        const finish = () => {
          clearTimeout(timeout);
          clearTimeout(settled);
          rtc.onicecandidate = null;
          rtc.onicegatheringstatechange = null;
          this.#cancel = null;
          resolve();
        };
        const timeout = setTimeout(finish, 8000);
        this.#cancel = () => {
          finish();
          reject(Error("Cancelled"));
        };
        // Don't spend the manual exchange window waiting on a second
        // interface once STUN has already supplied a public candidate.
        if (this.#online) {
          rtc.onicecandidate = ({ candidate }) => {
            if (!candidate) return finish();
            if (candidate.type === "srflx" && !settled)
              settled = setTimeout(finish, 750);
          };
        }
        rtc.onicegatheringstatechange = () => {
          if (rtc.iceGatheringState === "complete") finish();
        };
      });
    }
    if (!rtc.localDescription?.sdp.includes("a=candidate:"))
      throw new NoCandidatesError("No network candidates");
    const description = address
      ? localOffer(rtc.localDescription, address)
      : rtc.localDescription;
    return Invitation.encode(
      this.url,
      this.id,
      description,
      this.#online,
      this.#guided,
    );
  }
  async host(address) {
    if (address && this.#online)
      throw new Error("Local address requires LAN mode");
    this.id = Array.from(crypto.getRandomValues(new Uint8Array(16)), (n) =>
      n.toString(16).padStart(2, "0"),
    ).join("");
    this.#bind(this.#rtc.createDataChannel(PROTOCOL));
    return this.#link(address);
  }
  async join(invitation) {
    if (
      invitation.guided !== this.#guided ||
      invitation.online !== this.#online
    )
      throw Error("Unexpected connection mode");
    this.id = invitation.id;
    this.#rtc.ondatachannel = (event) => this.#bind(event.channel);
    await this.#rtc.setRemoteDescription(invitation.description);
    const response = await this.#link();
    if (!this.#closed && this.#channel?.readyState !== "open")
      this.#deadline(120000);
    return response;
  }
  async connect(answer) {
    const { description, online, guided } = Invitation.parse(
      answer,
      "answer",
      this.id,
    );
    if (guided !== this.#guided || online !== this.#online)
      throw Error("Unexpected connection mode");
    await this.#rtc.setRemoteDescription(description);
    if (this.#channel.readyState !== "open") this.#deadline(30000);
  }
  send(packet) {
    if (this.#channel?.readyState !== "open")
      throw Error("Channel unavailable");
    this.#channel.send(JSON.stringify(packet));
  }
  close() {
    if (this.#closed) return;
    this.#closed = true;
    clearTimeout(this.#timer);
    this.#cancel?.();
    this.#rtc.close();
  }
}
