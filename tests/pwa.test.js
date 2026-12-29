import { deviceFor } from "../src/ui/install-guide.js";
import { test, expect } from "bun:test";
import { Window } from "happy-dom";

test("offline cache covers all game assets, including lazy QR modules", async () => {
  const worker = await Bun.file("src/sw.js").text();
  const files = [
    ...worker.match(/const assets = \[([^\]]+)\]/)[1].matchAll(/"([^"]+)"/g),
  ].map((match) => match[1]);
  const assets = [
    ...new Bun.Glob("**/*").scanSync({ cwd: "src", onlyFiles: true }),
  ].filter(
    (path) =>
      !["sw.js", "vendor/qr/LICENSE-MIT"].includes(path) &&
      !path.endsWith("-og.png") &&
      !path.startsWith("screenshots/"),
  );
  expect(files.sort()).toEqual(assets.sort());
});
test("installation and social images have the declared dimensions", async () => {
  const manifest = await Bun.file("src/manifest.webmanifest").json();
  expect(manifest.start_url).toBe("./");
  expect(manifest.scope).toBe("./");
  expect(manifest.display).toBe("standalone");
  for (const icon of [
    ...manifest.icons,
    ...manifest.screenshots,
    { src: "icons/apple.png", sizes: "180x180" },
    { src: "home-og.png", sizes: "1200x630" },
    { src: "about-og.png", sizes: "1200x630" },
  ]) {
    const png = new DataView(await Bun.file("src/" + icon.src).arrayBuffer());
    expect([png.getUint32(16), png.getUint32(20)].join("x")).toBe(icon.sizes);
  }
});
test("both pages publish distinct canonical sharing metadata", async () => {
  const base = "https://luisclicio.github.io/roque-game/";
  const env = new Window({
    settings: {
      disableJavaScriptEvaluation: true,
      disableJavaScriptFileLoading: true,
      disableCSSFileLoading: true,
      disableErrorCapturing: true,
    },
  });
  try {
    for (const [page, image, url] of [
      ["index", "home", ""],
      ["about", "about", "about.html"],
    ]) {
      const html = await Bun.file("src/" + page + ".html").text();
      const doc = new env.DOMParser().parseFromString(html, "text/html");
      expect(doc.querySelector('[property="og:url"]').content).toBe(base + url);
      expect(doc.querySelector('[property="og:image"]').content).toBe(
        base + image + "-og.png",
      );
      expect(doc.querySelector('[name="twitter:image"]').content).toBe(
        base + image + "-og.png",
      );
    }
  } finally {
    await env.close();
  }
});

test("installation help detects Android, iOS and iPad desktop mode", () => {
  expect(deviceFor({ userAgent: "Linux; Android 15" })).toBe("android");
  expect(deviceFor({ userAgent: "iPhone" })).toBe("ios");
  expect(deviceFor({ platform: "MacIntel", maxTouchPoints: 5 })).toBe("ios");
  expect(deviceFor({ platform: "MacIntel", maxTouchPoints: 0 })).toBe(
    "desktop",
  );
});
