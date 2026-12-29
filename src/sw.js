// Pages replaces the development version with the deployment commit.
const VERSION = "dev";
const prefix = "roque:" + self.registration.scope + ":";
const current = prefix + VERSION;
const assets = [
  "about.html",
  "about.js",
  "app.js",
  "chess/computer.js",
  "chess/game.js",
  "chess/position.js",
  "computer-match.js",
  "icon.svg",
  "icons/192.png",
  "icons/512.png",
  "icons/apple.png",
  "icons/maskable.png",
  "index.html",
  "install.js",
  "main.js",
  "navigation.js",
  "manifest.webmanifest",
  "network/local-address.js",
  "network/match.js",
  "network/peer.js",
  "network/qr-link.js",
  "network/signaling.js",
  "play-controller.js",
  "styles.css",
  "eixo.css",
  "records.js",
  "ui/components.js",
  "ui/menu.js",
  "ui/review.js",
  "ui/effects.js",
  "training/controller.js",
  "training/course.js",
  "training/opening.js",
  "training/training.js",
  "ui/art.js",
  "ui/board.js",
  "ui/install-guide.js",
  "ui/lessons.js",
  "ui/match-view.js",
  "ui/qr-dialog.js",
  "ui/training-view.js",
  "ui/view.js",
  "vendor/qr/decode.js",
  "vendor/qr/index.js",
];
const root = new URL(self.registration.scope);
const allowed = new Set(assets.map((file) => new URL(file, root).pathname));
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(current)
      .then((cache) =>
        cache.addAll(
          assets.map(
            (file) => new Request(new URL(file, root), { cache: "reload" }),
          ),
        ),
      ),
  );
});
self.addEventListener("activate", (event) => {
  event.waitUntil(activate());
});
async function activate() {
  const old = (await caches.keys()).filter(
    (key) => key.startsWith(prefix) && key !== current,
  );
  await Promise.all(old.map((key) => caches.delete(key)));
  await self.clients.claim();
}
self.addEventListener("fetch", (event) => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== root.origin) return;
  if (url.pathname === root.pathname) url.pathname += "index.html";
  if (!allowed.has(url.pathname)) return;
  event.respondWith(
    caches
      .open(current)
      .then(
        async (cache) =>
          (await cache.match(new URL(url.pathname, root).href)) ||
          fetch(request),
      ),
  );
});
