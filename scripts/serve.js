// Serve the static game from the project root, without bundling its modules.
const port = Number(Bun.argv[2] ?? 8042);
if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error("Expected a port between 1 and 65535");
}
const files = new Map([["/", "index.html"]]);
for (const path of [
  "index.html",
  "styles.css",
  "src/icon.svg",
  "tests/simulated.html",
  ...new Bun.Glob("src/**/*.js").scanSync(),
]) {
  files.set("/" + path, path);
}
const server = Bun.serve({
  hostname: "127.0.0.1",
  port,
  fetch(request) {
    const path = files.get(new URL(request.url).pathname);
    if (!path) return new Response("Not found", { status: 404 });
    return new Response(Bun.file(path), {
      headers: { "Cache-Control": "no-store" },
    });
  },
});
console.log("Roque", server.url.href);
