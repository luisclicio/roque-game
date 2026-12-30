import {
  btn,
  icon,
  row,
  group,
  toggle,
  title,
  mainButton,
  labels,
  result,
  clock,
  plies,
} from "./components.js";
export function menu(
  view,
  { saved, archive, prefs },
  shade = 0,
  level = 1,
  guided = true,
) {
  switch (view) {
    case "home":
      return (
        title("Vamos jogar?", "Escolha como quer jogar hoje.") +
        (saved
          ? row(
              "continue",
              "history",
              "Continuar partida",
              "Contra o computador",
              true,
            )
          : "") +
        row(
          "friends",
          "players",
          "Jogar com alguém",
          "Na mesma rede ou pela internet",
          !saved,
        ) +
        row(
          "solo",
          "cpu",
          "Contra o computador",
          "Escolha a cor e a dificuldade",
        ) +
        row(
          "learn",
          "learn",
          "Aprender a jogar",
          "Treine com exercícios guiados",
        ) +
        '<footer class="utilities">' +
        btn("history", icon("history") + "Minhas partidas", "link") +
        `<button type="button" data-install class="link">${icon("install")}Instalar</button>` +
        btn("about", "Sobre", "link") +
        "</footer>"
      );
    case "friends":
      return (
        title("Jogar com alguém", "Cada pessoa joga no próprio aparelho.") +
        row("create", "create", "Criar partida", "Você joga de brancas", true) +
        row("join", "join", "Entrar com convite", "Você joga de pretas")
      );
    case "solo":
      return (
        title(
          "Contra o computador",
          saved
            ? "Começar outra partida substitui a partida salva."
            : "As brancas começam.",
        ) +
        group("color", "Suas peças", ["Brancas", "Pretas", "Sorteio"], shade) +
        group("level", "Dificuldade", labels, level) +
        toggle("guided", "Modo guiado", { guided }) +
        mainButton("start", "Começar partida")
      );
    case "settings":
      return (
        title("Preferências", "Ajuste a experiência neste aparelho.") +
        toggle("coords", "Coordenadas", prefs) +
        toggle("contrast", "Alto contraste", prefs) +
        toggle("animation", "Animar peças", prefs) +
        toggle("sound", "Sons", prefs) +
        toggle("vibration", "Vibração", prefs) +
        toggle("confirm", "Confirmar cada lance", prefs) +
        mainButton("back", "Concluir")
      );
    case "history":
      return (
        title(
          "Minhas partidas",
          archive.length
            ? archive.length +
                (archive.length === 1 ? " partida" : " partidas") +
                " neste aparelho."
            : "Jogue uma partida para ver seu histórico aqui.",
        ) +
        (saved ? mainButton("continue", "Continuar partida") : "") +
        archive
          .map(({ moves, result: outcome, side: s, duration }, i) =>
            row(
              "past" + i,
              "history",
              result({ result: outcome }, s),
              plies(moves.length) + " · " + clock(duration),
            ),
          )
          .join("") +
        row(
          "example",
          "learn",
          "Revisar exemplo",
          "Abertura italiana · 14 lances",
        )
      );
  }
}
