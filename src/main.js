import { Navigation } from "./navigation.js";
import { Installation } from "./install.js";
import { ChessApp } from "./app.js";

new Installation();
const app = new ChessApp(document.querySelector("main"), window);
app.start();
new Navigation(app);
window.addEventListener("pagehide", () => app.reset());
window.addEventListener("pageshow", (event) => {
  if (event.persisted && !app.root.classList.contains("about")) app.home();
});
