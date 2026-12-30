import { opening } from "./opening.js";
import { Position, initial } from "../chess/position.js";

export const indexOfSquare = (name) =>
  (8 - Number(name[1])) * 8 + "abcdefgh".indexOf(name[0]);

// Piece placement is written from White's perspective, e.g. "Ke1" is the white king on e1.
function setup(placement, rights = "") {
  const board = Array(64).fill(" ");
  for (const token of placement.split(" "))
    board[indexOfSquare(token.slice(1))] = token[0];
  return new Position(board.join(""), "w", rights);
}

export const rules = {
  p: "O peão avança uma casa. Na primeira vez pode avançar duas, se o caminho estiver livre. Captura uma casa na diagonal para a frente.",
  n: "O cavalo salta em L. Conte duas casas em uma direção e uma para o lado. Ele pode passar por cima de outras peças.",
  b: "O bispo anda na diagonal, sem saltar peças. Ele sempre fica em casas da mesma cor.",
  r: "A torre anda em linha reta, para os lados, para a frente ou para trás. Ela não salta peças.",
  q: "A dama combina a torre e o bispo. Pode seguir em linha reta ou na diagonal, sem saltar peças.",
  k: "O rei anda uma casa em qualquer direção. Ele nunca pode entrar em uma casa atacada.",
};

export const course = [
  {
    id: "first",
    title: "Mova um peão",
    piece: "P",
    position: new Position(initial),
    goal: "As brancas começam. Escolha um dos oito peões brancos na segunda fila de baixo para cima.",
    instruction:
      "Toque no peão circulado ou em outro peão. Os pontos vão mostrar onde ele pode chegar.",
    hint: "Escolha o peão na frente do rei. Ele pode avançar uma ou duas casas.",
    example: "e2e4",
    accept: (move) => initial[move.from] === "P",
    retry: "O cavalo também pode começar, mas agora pratique com um peão.",
    success:
      "Agora seria a vez das pretas. Cada pessoa faz uma jogada por vez.",
  },
  {
    id: "capture",
    title: "Capture na diagonal",
    piece: "P",
    position: setup("Ke1 Pe4 pd5 ke8"),
    goal: "Capture o peão preto. Capturar é ocupar a casa de uma peça adversária e retirá-la do jogo.",
    instruction:
      "Seu peão anda para a frente, mas captura na diagonal. O círculo indica uma captura.",
    hint: "A partir do peão branco, suba uma casa e vá uma para a esquerda.",
    example: "e4d5",
    accept: (m) => m.to === indexOfSquare("d5"),
    retry:
      "Avançar é permitido, mas deixaria o peão preto no tabuleiro. Procure a diagonal.",
    success:
      "Seu peão ficou no lugar do peão preto. É por isso que ele mudou de coluna.",
  },
  {
    id: "knight",
    title: "Salte com o cavalo",
    piece: "N",
    position: setup("Ke1 Nb1 Pa2 Pb2 Pc2 rc3 kh8"),
    goal: "O caminho está cheio de peões. Capture a torre preta com o cavalo.",
    hint: "O cavalo pode saltar a fila de peões. Conte duas casas para cima e uma para a direita.",
    example: "b1c3",
    accept: (m) =>
      m.from === indexOfSquare("b1") && m.to === indexOfSquare("c3"),
    retry:
      "Esse movimento não leva o cavalo até a torre. Procure o salto que termina na peça preta.",
    success:
      "Só a casa de chegada importa para o cavalo. As peças no caminho ficam onde estavam.",
  },
  {
    id: "bishop",
    title: "Siga a diagonal",
    piece: "B",
    position: setup("Ka1 Bc1 pf4 pg4 kh8"),
    goal: "Um dos dois peões pretos está ao alcance do bispo. Descubra qual e capture-o.",
    hint: "Siga a cor da casa do bispo. Suba três casas na diagonal direita.",
    example: "c1f4",
    accept: (m) => m.to === indexOfSquare("f4"),
    retry:
      "Essa casa é possível, mas não captura o peão. Continue pela diagonal até ele.",
    success:
      "O outro peão estava em uma casa de cor diferente. Este bispo nunca pode chegar lá.",
  },
  {
    id: "rook",
    title: "Use a torre",
    piece: "R",
    position: setup("Ke1 Ra2 Pa4 pa6 ph2 kg8"),
    goal: "Capture um peão preto com a torre. Repare que um peão branco bloqueia um dos caminhos.",
    hint: "Olhe para a direita da torre. Há um peão na mesma linha e o caminho está livre.",
    example: "a2h2",
    accept: (m) => m.to === indexOfSquare("h2"),
    retry:
      "A torre precisa terminar na casa do adversário para capturar. Tente seguir pela linha dela.",
    success:
      "A torre percorreu a linha inteira. Na outra direção, o seu próprio peão impedia a passagem.",
  },
  {
    id: "queen",
    title: "Ataque com a dama",
    piece: "Q",
    position: setup("Ka1 Qd4 pd7 pg7 kh8"),
    goal: "Capture um dos dois peões pretos com a dama. Há duas maneiras de resolver.",
    hint: "Procure acima da dama ou na diagonal para cima e para a direita.",
    example: "d4g7",
    accept: (m) => ["d7", "g7"].map(indexOfSquare).includes(m.to),
    retry:
      "O movimento é permitido, mas a dama ainda não capturou. Tente terminar em um dos peões.",
    success:
      "A dama podia capturar em linha reta ou na diagonal. Repita para experimentar o outro caminho.",
  },
  {
    id: "king",
    title: "Capture com o rei",
    piece: "K",
    position: setup("Ke3 pd3 pf3 rd8 ka8"),
    goal: "Capture com o rei o peão que está sem proteção. A torre preta protege o outro.",
    hint: "A torre preta vigia a coluna da esquerda. O peão à direita está sem defesa.",
    example: "e3f3",
    accept: (m) => m.to === indexOfSquare("f3"),
    retry:
      "Seu rei está seguro ali, mas pode também capturar o peão que a torre não protege.",
    success:
      "Seu rei capturou em segurança. Se tomasse o outro peão, ficaria na linha de ataque da torre.",
  },
  {
    id: "check",
    title: "Saia do xeque",
    piece: "K",
    position: setup("Ke1 Bc1 re8 ka8"),
    goal: "A torre ataca seu rei. Isso é xeque. Resolva movendo o rei ou bloqueando a torre com o bispo.",
    hint: "Procure uma casa segura ao lado do rei. Ou mova o bispo duas casas na diagonal direita.",
    example: "c1e3",
    accept: () => true,
    success:
      "O rei está seguro. Em outras posições, também é possível capturar a peça que dá xeque.",
  },
  {
    id: "castle",
    title: "Faça o roque",
    piece: "K",
    position: setup("Ke1 Rh1 ka8 pa7", "K"),
    goal: "No roque, rei e torre se movem juntos. Toque no rei e mova-o duas casas na direção da torre.",
    hint: "O rei vai duas casas para a direita. A torre passa para o outro lado dele automaticamente.",
    example: "e1g1",
    accept: (m) =>
      m.from === indexOfSquare("e1") && m.to === indexOfSquare("g1"),
    retry:
      "Para fazer o roque, comece pelo rei. Ele precisa andar duas casas, em vez de apenas uma.",
    success:
      "Rei e torre não podem ter se movido antes. O caminho deve estar livre, e o rei não pode sair, passar ou terminar em xeque.",
  },
  {
    id: "mate",
    title: "Dê xeque-mate",
    piece: "Q",
    position: setup("Kf6 Qg6 kh8"),
    goal: "Vença em uma jogada. Ataque o rei preto com a dama sem deixar uma saída nem uma defesa.",
    hint: "A dama deve ficar ao lado do seu rei para que ele a proteja. Tente uma casa acima dela.",
    example: "g6g7",
    accept: (_, pos) => pos.inCheck() && pos.legalMoves().next().done,
    retry:
      "O rei preto ainda não está em xeque. Tente atacar e fechar as casas de fuga ao mesmo tempo.",
    success:
      "O rei preto não pode fugir, bloquear o ataque nem capturar a dama protegida. Isso é xeque-mate!",
  },
  {
    id: "opening",
    title: "Partida guiada",
    position: new Position(),
    line: opening,
  },
];
