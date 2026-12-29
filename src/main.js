import { Installation } from "./install.js";
import { ChessApp } from "./app.js";

new Installation();
const app = new ChessApp(document.querySelector("main"), window);
app.start();
window.addEventListener("pagehide", () => app.reset());
window.addEventListener("pageshow", (event) => {
  if (event.persisted) app.home();
});
