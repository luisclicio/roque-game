import { Invitation } from "./signaling.js";

// Shorter QR payloads produce larger modules on small screens. The ordinary
// clipboard links keep their original format even on older browsers.
export class QrLink {
  static prefix = "#roque-qr2=";
  static async compact(link) {
    if (!globalThis.CompressionStream) return link;
    const url = new URL(link);
    const binary = atob(
      url.hash
        .slice(Invitation.prefix.length)
        .replaceAll("-", "+")
        .replaceAll("_", "/"),
    );
    const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
    const stream = new Blob([bytes])
      .stream()
      .pipeThrough(new CompressionStream("gzip"));
    const zipped = new Uint8Array(await new Response(stream).arrayBuffer());
    url.hash =
      this.prefix +
      btoa(String.fromCharCode(...zipped))
        .replaceAll("+", "-")
        .replaceAll("/", "_")
        .replace(/=+$/, "");
    return url.href.length < link.length ? url.href : link;
  }
  static async expand(link) {
    const url = new URL(link);
    if (!url.hash.startsWith(this.prefix)) return link;
    if (url.hash.length > 4096) throw Error("Invalid QR size");
    const binary = atob(
      url.hash
        .slice(this.prefix.length)
        .replaceAll("-", "+")
        .replaceAll("_", "/"),
    );
    const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
    const reader = new Blob([bytes])
      .stream()
      .pipeThrough(new DecompressionStream("gzip"))
      .getReader();
    let decoded = "";
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      if (decoded.length + value.length > 48000) {
        await reader.cancel();
        throw Error("Invalid link size");
      }
      decoded += String.fromCharCode(...value);
    }
    url.hash =
      Invitation.prefix +
      btoa(decoded)
        .replaceAll("+", "-")
        .replaceAll("/", "_")
        .replace(/=+$/, "");
    return url.href;
  }
}
