export const PROTOCOL = "roque-v1";

// The fragment stays in the browser. No signaling server or URL shortener.
export class Invitation {
  static prefix = `#${PROTOCOL}=`;

  static encode(url, id, description, online = false, guided = true) {
    const target = new URL(url);
    const payload = JSON.stringify({
      id,
      online,
      guided,
      type: description.type,
      sdp: description.sdp,
    });
    const binary = Array.from(new TextEncoder().encode(payload), (byte) =>
      String.fromCharCode(byte),
    ).join("");
    target.hash =
      this.prefix +
      btoa(binary).replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/, "");
    return target.href;
  }
  static parse(text, expected, id) {
    const hash = new URL(text.trim()).hash;
    if (!hash.startsWith(this.prefix) || hash.length > 64000)
      throw Error("Invalid link");
    const binary = atob(
      hash.slice(this.prefix.length).replaceAll("-", "+").replaceAll("_", "/"),
    );
    const data = JSON.parse(
      new TextDecoder().decode(Uint8Array.from(binary, (c) => c.charCodeAt(0))),
    );
    if (
      typeof data.guided !== "boolean" ||
      typeof data.online !== "boolean" ||
      typeof data.id !== "string" ||
      !/^[a-f0-9]{32}$/.test(data.id) ||
      (id && id !== data.id) ||
      data.type !== expected ||
      typeof data.sdp !== "string" ||
      !data.sdp.startsWith("v=0") ||
      !data.sdp.includes("m=application")
    )
      throw Error("Unexpected invitation");
    return {
      id: data.id,
      online: data.online,
      guided: data.guided,
      description: { type: data.type, sdp: data.sdp },
    };
  }
}
