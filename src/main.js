import { Navigation } from "./navigation.js";
import { Installation } from "./install.js";
import { ChessApp } from "./app.js";

new Installation();
const app = new ChessApp(document.querySelector("main"), window);
app.start();
new Navigation(app);
// Leaving the page ends the session with the other person.
window.addEventListener("beforeunload", (event) => {
  if (app.peer && !app.play?.match.game.result) event.preventDefault();
});
window.addEventListener("pagehide", () => {
  app.play?.interrupt();
  app.reset();
});
window.addEventListener("pageshow", (event) => {
  if (event.persisted && !app.root.classList.contains("about")) app.home();
});
