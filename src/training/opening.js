// An annotated line from the starting position. Both sides use legal moves.
export const opening = [
  {
    title: "Abra o centro",
    piece: "P",
    example: "e2e4",
    reply: "e7e5",
    goal: "Você joga com as brancas. Avance duas casas com o peão que fica à frente do rei.",
    hint: "O rei tem uma cruz. Mova o peão logo acima dele.",
    retry:
      "Essa jogada é possível. Aqui queremos abrir caminho para o bispo ao lado do rei e ocupar o centro.",
    success:
      "O peão agora controla duas casas no centro e abriu a diagonal do bispo.",
  },
  {
    title: "Ataque com o cavalo",
    piece: "N",
    example: "g1f3",
    reply: "b8c6",
    goal: "As pretas também avançaram o peão do rei. Ataque esse peão com o cavalo da direita.",
    hint: "Conte duas casas para cima e uma para a esquerda a partir do cavalo.",
    retry:
      "Essa jogada é permitida, mas o cavalo da direita precisa alcançar o peão preto no próximo salto.",
    success:
      "O cavalo saiu da posição inicial e ameaça capturar o peão preto no centro.",
  },
  {
    title: "Aponte para o rei",
    piece: "B",
    example: "f1c4",
    reply: "f8c5",
    goal: "O cavalo preto passou a defender o peão. Leve o bispo da direita para uma casa de onde ele ataque o peão ao lado do rei preto.",
    hint: "Suba três casas na diagonal esquerda. Seu bispo vai mirar o peão em f7.",
    retry:
      "O objetivo é mirar f7 sem capturar agora. Procure o encontro das diagonais do bispo e desse peão.",
    success:
      "Seu bispo pressiona f7 e deixou livre o caminho entre o rei e a torre.",
  },
  {
    title: "Proteja o rei",
    piece: "K",
    example: "e1g1",
    goal: "As pretas também desenvolveram o bispo. Faça o roque para tirar seu rei do centro.",
    hint: "Mova o rei duas casas para a direita. A torre vai junto.",
    retry:
      "Essa jogada é permitida, mas para fazer o roque você precisa mover o rei duas casas em direção à torre.",
    success:
      "Você ocupou o centro, colocou duas peças em jogo e protegeu o rei. A abertura termina aqui. Em uma partida, as pretas ainda jogariam.",
  },
];
