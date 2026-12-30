import { piece } from "./ui/art.js";
import { names } from "./ui/board.js";

const hints = [
  "Avança reto e captura na diagonal.",
  "Segue linhas e colunas.",
  "Fica na mesma cor de casa.",
  "Salta em L sobre outras peças.",
  "Combina torre e bispo.",
  "Move uma casa por vez.",
];
export const aboutMarkup = `
      <nav>
        <a href="./" data-action="home">← Voltar ao jogo</a
        ><b class="brand"
          ><span class="logo"><i></i><i></i><i></i><i></i></span>Roque</b
        >
      </nav>
      <article>
        <h1>Sobre o Roque</h1>
        <p>
          Um jogo de xadrez para aprender, jogar contra o computador ou desafiar
          alguém. Não tem relógio, anúncios nem cadastro. Nas partidas a dois,
          os aparelhos trocam os lances diretamente.
        </p>
        <div class="actions">
          <button class="primary" id="share">Compartilhar o jogo</button>
          <div class="feedback" role="status"></div>
        </div>
        <h2>Por que Roque?</h2>
        <p>
          O roque é o único lance em que você move duas peças. O rei anda duas
          casas em direção à torre, e ela passa para o outro lado dele.
        </p>
        <h2>Jogue no seu ritmo</h2>
        <p>
          Depois que o jogo estiver salvo neste aparelho, o treino, o guia e as
          partidas contra o computador funcionam sem internet. Para jogar a
          dois, os aparelhos precisam se comunicar.
        </p>
      </article>
      <div class="collection">
        <h2>No tabuleiro</h2>
        <ul></ul>
        <h2>Quem fez</h2>
        <a href="https://github.com/luisclicio" target="_blank" rel="noopener"
          >Luís Clício <span>GitHub ↗</span></a
        >
        <a
          href="https://github.com/luisclicio/roque-game"
          target="_blank"
          rel="noopener"
          >Código do jogo <span>Licença MIT ↗</span></a
        >
      </div>
    `;

export function renderAbout(root, env) {
  const { document, location, navigator } = env;
  document.body.classList.add("reading");
  document.title = "Sobre o Roque";
  root.className = "about";
  root.innerHTML = aboutMarkup;
  root.querySelector("h1").tabIndex = -1;
  root.querySelector("h1").focus({ preventScroll: true });
  root.querySelector(".collection ul").innerHTML = Array.from(
    "PRBNQK",
    (key, i) =>
      `<li><span aria-hidden="true">${piece(key)}</span><div><b>${names[key.toLowerCase()]}</b><small>${hints[i]}</small></div></li>`,
  ).join("");
  root.querySelector("#share").onclick = async () => {
    const url = new URL("./", location.href).href;
    const feedback = root.querySelector(".feedback");
    try {
      if (navigator.share)
        return await navigator.share({ title: "Roque", url });
      await navigator.clipboard.writeText(url);
      feedback.textContent = "Link do jogo copiado.";
    } catch (error) {
      if (error.name !== "AbortError") feedback.textContent = url;
    }
  };
}
