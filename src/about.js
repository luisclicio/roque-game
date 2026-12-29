import { piece } from "./ui/art.js";
import { names } from "./ui/board.js";
import { registerOffline } from "./install.js";
registerOffline();
const hints = [
  "Avança reto e captura na diagonal.",
  "Segue linhas e colunas.",
  "Fica na mesma cor de casa.",
  "Salta em L sobre outras peças.",
  "Combina torre e bispo.",
  "Move uma casa por vez.",
];
document.querySelector(".collection ul").innerHTML = Array.from(
  "PRBNQK",
  (key, i) =>
    `<li><span aria-hidden="true">${piece(key)}</span><div><b>${names[key.toLowerCase()]}</b><small>${hints[i]}</small></div></li>`,
).join("");
document.querySelector("#share").onclick = async () => {
  const url = new URL("./", location.href).href;
  const feedback = document.querySelector(".feedback");
  try {
    if (navigator.share) return await navigator.share({ title: "Roque", url });
    await navigator.clipboard.writeText(url);
    feedback.textContent = "Link do jogo copiado.";
  } catch (error) {
    if (error.name !== "AbortError") feedback.textContent = url;
  }
};
