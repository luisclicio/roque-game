// Serve the static game from src, without bundling its modules.
const port = Number(Bun.argv[2] ?? 8042);
if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error("Expected a port between 1 and 65535");
}
const files = new Map([
  ["/", "src/index.html"],
  ["/tests/simulated.html", "tests/simulated.html"],
]);
for (const path of new Bun.Glob("**/*").scanSync({
  cwd: "src",
  onlyFiles: true,
})) {
  files.set("/" + path, "src/" + path);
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
