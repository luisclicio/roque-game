# Roque · Eixo

[Explorar todas as telas](telas.html) · [Jogar na prévia](eixo.html) · [Ver a instalação](captures/install.png)

O [convite](telas.html#phone-invite) e a [resposta](telas.html#phone-response) mostram o link logo abaixo do QR Code. Toque no código para ampliar. Quem criou a partida pode ler ou colar a resposta.

## Como revisar

Abra `telas.html` a partir desta pasta. A galeria usa os PNGs locais de `previews/`. Pesquise pelo título, ação ou identificador e escolha **Mesa** ou **Celular**. A opção **Mostrar áreas clicáveis** revela as transições, inclusive nas casas do tabuleiro. Anterior e Próxima percorrem o catálogo. Os controles da própria prancha seguem o fluxo escolhido.

O [HTML jogável](eixo.html) é independente. Permite jogar contra o computador, treinar, revisar lances e simular a conexão e a negociação de revanche. As pranchas usam posições e escolhas representativas. O índice inclui situações que não precisam ocorrer durante uma partida comum.

| Grupo | Estados por formato | Pontos de entrada |
|---|---:|---|
| Início | 9 | [Início](telas.html#home), [continuar](telas.html#saved), [histórico vazio](telas.html#empty), [compartilhar](telas.html#share) |
| Solo | 17 | [Cor e nível](telas.html#solo), [sorteio](telas.html#phone-draw-color), [sem guia](telas.html#solo-free) |
| Convite e resposta | 44 | [Criar](telas.html#create), [revisar regras](telas.html#reading), [QR](telas.html#phone-invite), [permissão negada](telas.html#phone-denied-invite), [resposta](telas.html#answer) |
| Rede e recuperação | 12 | [Sem rota](telas.html#no-route), [tempo esgotado](telas.html#timeout), [IPv4](telas.html#ip) |
| Partida | 36 | [Seleção](telas.html#selected), [confirmar lance](telas.html#phone-confirm), [promoção](telas.html#promotion), [roque e captura de passagem](telas.html#special) |
| Resultado e revisão | 72 | [Vitória](telas.html#win), [derrota](telas.html#loss), [empates](telas.html#draw-types), [revisão](telas.html#example) |
| Partida em rede | 25 | [Reconexão](telas.html#recover), [pedido recebido](telas.html#phone-rematch-received), [pedido enviado](telas.html#rematch-sent), [cores invertidas](telas.html#rematch-start) |
| Preferências | 9 | [Ajustes](telas.html#settings), [alto contraste](telas.html#settings-contrast), [vibração indisponível](telas.html#no-vibration) |
| Instalação | 7 | [Instalar Roque](telas.html#phone-install), [confirmação](telas.html#native), [instalado](telas.html#installed), [instalação manual](telas.html#manual-install) |
| Treino | 121 | [Exercícios](telas.html#choose-1), [peças](telas.html#piece-1), [por texto](telas.html#learn-text), [abertura](telas.html#opening-1), [conclusão](telas.html#opening-4-done) |

## Geração e verificação

Execute `bun run mockups` com Bun, Python 3 e o backend de design configurado. Depois execute `python3 .ui-studio/screens/eixo/verify.py`. A verificação percorre as 38 entradas, compara ações entre os dois formatos e confere dimensões, arquivos e destinos das áreas clicáveis.

- `screens/eixo/flows.py` descreve o grafo de telas e `positions.js` extrai os exercícios, soluções e peças do motor do Roque.
- `desktop.py` e `mobile.py` desenham as 352 telas em cada formato. A página de fundamentos completa as 705 pranchas.
- `gallery.py` combina os destinos e as coordenadas do arquivo de design com `gallery.html`. O HTML não precisa de servidor.
- `preview.js`, `preview.css` e `icons.json` formam a prévia jogável. Para regenerar o HTML sem atualizar os PNGs, execute `bash .ui-studio/build.sh --no-render`.

As escolhas de simulação permitem testar sucesso, cancelamento e falha. A prévia não acessa câmera, rede, instalação real ou área de transferência. As confirmações nativas são ilustrativas. Histórico e preferências duram enquanto a aba permanece aberta. As telas mostram os tipos de interação e não todas as combinações entre opções ou posições possíveis do xadrez.

## Referências e inventário

| Área e fonte | Pranchas para mesa e celular | Objetivo e referências |
|---|---|---|
| Início e criação · src/app.js | home, friends, create, join, invite, waiting, error | Separar intenção de método de conexão. [Lichess](https://lichess.org/) agrupa ações por adversário, [Chess.com](https://www.chess.com/play) dá prioridade ao jogo e [Chess.org](https://chess.org/) mantém o tabuleiro à vista. |
| Solo e treino · src/computer-match.js, src/training/controller.js | solo, learn | Ajudar iniciantes a escolher uma experiência. [ChessKid](https://www.chesskid.com/) usa linguagem simples, [Lichess Learn](https://lichess.org/learn) separa movimentos e [Chess.com](https://www.chess.com/play) destaca o adversário. |
| Partida, preferências e resultado · src/ui/match-view.js | play, moves, settings, resign, result, review, history | Consultar o último lance e revisar a partida. [Lichess](https://lichess.org/analysis) aproxima controles do tabuleiro, [Chess.com](https://www.chess.com/analysis) agrupa lances por turno e [Chess.org](https://chess.org/) separa o painel da posição. |
| Sobre · src/about.js | about | Manter o retorno do Zás, a apresentação direta do Chess.org e a ajuda separada do Lichess. |

| Instalação · src/ui/install-guide.js | install, native, installed | Botão direto com descrição breve. A confirmação final é do sistema. |
