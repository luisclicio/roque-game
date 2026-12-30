export const guides = {
  guide: {
    title: "Peão",
    body: "Avança uma casa. Na saída pode avançar duas se o caminho estiver livre. Captura na diagonal.",
    actions: [
      ["Ver torre", "guide-1"],
      ["Voltar ao treino", "learn"],
    ],
    pos: "                                                    P           ",
    hot: [52],
    dots: [36, 44],
    guide: 1,
  },
  "guide-1": {
    title: "Torre",
    body: "Anda em linha reta, para os lados, para a frente ou para trás. Para antes de uma peça sua.",
    actions: [
      ["Ver bispo", "guide-2"],
      ["Voltar ao treino", "learn"],
    ],
    pos: "                                   R                            ",
    hot: [35],
    dots: [3, 11, 19, 27, 32, 33, 34, 36, 37, 38, 39, 43, 51, 59],
    guide: 2,
  },
  "guide-2": {
    title: "Bispo",
    body: "Anda pelas diagonais, sem saltar peças. Cada bispo fica sempre na mesma cor de casa.",
    actions: [
      ["Ver cavalo", "guide-3"],
      ["Voltar ao treino", "learn"],
    ],
    pos: "                                   B                            ",
    hot: [35],
    dots: [7, 8, 14, 17, 21, 26, 28, 42, 44, 49, 53, 56, 62],
    guide: 3,
  },
  "guide-3": {
    title: "Cavalo",
    body: "Anda em L, duas casas em uma direção e uma para o lado. Pode saltar outras peças.",
    actions: [
      ["Ver dama", "guide-4"],
      ["Voltar ao treino", "learn"],
    ],
    pos: "                                   N                            ",
    hot: [35],
    dots: [18, 20, 25, 29, 41, 45, 50, 52],
    guide: 4,
  },
  "guide-4": {
    title: "Dama",
    body: "Combina a torre e o bispo. Anda em linha reta ou na diagonal, sem saltar peças.",
    actions: [
      ["Ver rei", "guide-5"],
      ["Voltar ao treino", "learn"],
    ],
    pos: "                                   Q                            ",
    hot: [35],
    dots: [
      3, 7, 8, 11, 14, 17, 19, 21, 26, 27, 28, 32, 33, 34, 36, 37, 38, 39, 42,
      43, 44, 49, 51, 53, 56, 59, 62,
    ],
    guide: 5,
  },
  "guide-5": {
    title: "Rei",
    body: "Anda uma casa em qualquer direção. Nunca pode terminar a jogada sob ataque.",
    actions: [
      ["Rever peças", "guide"],
      ["Voltar ao treino", "learn"],
    ],
    pos: "                                   K                            ",
    hot: [35],
    dots: [26, 27, 28, 34, 36, 42, 43, 44],
    guide: 6,
  },
};
