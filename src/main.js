import { ChessApp } from "./app.js";

const app = new ChessApp(document.querySelector("main"), window);
app.start();
window.addEventListener("pagehide", () => app.reset());
window.addEventListener("pageshow", (event) => {
  if (event.persisted) app.home();
});
