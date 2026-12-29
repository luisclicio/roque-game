# Roque · Eixo

Prévia de xadrez para duas pessoas na mesma rede ou pela internet. A direção escolhida usa grafite, casas monocromáticas, verde-lima para o lance e coral para xeque. Inter, CSS próprio e peças vetoriais originais. Sem relógio. Quem cria joga de brancas.

Abra [a prévia local](eixo.html). O HTML é independente. Abaixo de 960 px os jogadores ficam nas bordas do tabuleiro, com histórico horizontal rolável. Em paisagem baixa a partir de 520 px o painel volta para o lado.

## Páginas e navegação

00 Foundations tem uma prancha. Mesa e Celular têm 156 quadros cada, com prefixo phone- no celular. São 18 entradas por formato. A prévia HTML aceita o identificador depois de #.

- [Sobre](eixo.html#about) apresenta as peças e os créditos. A prévia simula o compartilhamento e a [instalação](eixo.html#install).
- [Internet](eixo.html#online) demonstra o interruptor de criação da partida e o aviso de IP. [Receber pela internet](eixo.html#online-join) exige confirmação. Após conectar, o protótipo reutiliza a partida local. O jogo mantém o indicador Internet até o fim da partida.
- [Criar](eixo.html#home) → invite → reply → manual → connecting → play. Toque em e2 e e4. Após e5, toque em g1 e f3. Há também o exemplo e3.
- [Convite QR](eixo.html#qr) e [resposta QR](eixo.html#qr-answer) mostram códigos de demonstração. A leitura é simulada. O jogo usa a câmera do aparelho mediante permissão.
- [Falha de conexão](eixo.html#failed) dá acesso às opções avançadas. [Reconexão](eixo.html#recover) demonstra o retorno ao tabuleiro.
- [IP deste aparelho](eixo.html#local-ip) demonstra o convite alternativo para o mesmo Wi-Fi. O protótipo usa um IP de exemplo. O jogo verifica o formato do IPv4 privado.
- [Receber](eixo.html#join) → answer → waiting → black → turn. Toque em e7 e e5. A entrada manual pelo início passa por paste. Os campos manuais aceitam texto fictício. Deixe vazio para demonstrar erro de convite ou resposta.
- [Partida](eixo.html#match) demonstra c1–g5. Desistir permite voltar ou encerrar. No arquivo de design, a confirmação usa uma posição fixa. O HTML mantém a posição corrente.
- [Criar partida](eixo.html#create) define a ajuda para ambos. [Contra o computador](eixo.html#solo) permite jogar uma partida completa no HTML.
- [Sem guia](eixo.html#free-play) oculta dicas e destinos. [Revanche](eixo.html#rematch) permite aceitar ou recusar a proposta. O protótipo simula a resposta do adversário.
- [Xeque](eixo.html#check) permite selecionar o cavalo de b8 e tocar em c6 para bloquear o ataque. [Promoção](eixo.html#promote) apresenta as quatro opções.
- [Vitória](eixo.html#mate), [derrota](eixo.html#defeat), [empate](eixo.html#draw), [perda de conexão](eixo.html#lost), [convite inválido](eixo.html#invalid) e [resposta inválida](eixo.html#error) são entradas independentes.

As transições de conexão e resposta são temporizadas no HTML. Na prancha clique nos títulos de espera e conexão ou no indicador Aguarde após e4 e no início das pretas. Os exemplos de lances terminam em posições fixas. A prévia simula a cópia e a troca dos links. O jogo em src/index.html usa WebRTC e valida os lances. No mockup, as partidas de rede e os campos de convite são demonstrações. O treino HTML usa os mesmos componentes e regras do jogo. As pranchas ilustram os caminhos principais e não representam todas as combinações de ajuda, seleção ou teclado.

## References

| Tela | Produto | Padrão usado |
|---|---|---|
| Convite | [Chess.org](https://chess.org/) | Criação junto ao tabuleiro |
| Convite | [Lichess](https://lichess.org/) | Entrada por link entre amigos |
| Convite | [Chess.com](https://www.chess.com/play/online) | Desafio direto |
| Partida | Chess.org | Painel lateral fora das casas |
| Partida | Lichess | Coordenadas internas e último lance marcado |
| Partida | Chess.com | Identificação dos jogadores junto ao tabuleiro |

## Geração

Na raiz, execute `./.ui-studio/build.sh` com Python 3, Bun e o executável de design configurado no ambiente. Use `--no-render` para gerar apenas a cena, os links e o HTML. Edite tokens.py, shell.py e screens/ (states.py para os fluxos, art.py para peças e template.html para o navegador). O arquivo practice.mjs exporta as posições do treino de src/training/. O build incorpora preview.js e src/styles.css ao HTML independente. As imagens em previews/ e eixo.html são geradas. Consulte build/unlinked.txt para destinos pendentes.

## Primeira partida

O [treino opcional](eixo.html#learn) inclui dez exercícios e uma [partida guiada](eixo.html#opening). Abra o seletor de exercícios para trocar de posição. Há dicas, seleção por texto e navegação com as setas. O [guia](eixo.html#guide) mostra as seis peças. No treino interativo, Ver peças permite consultar o guia sem perder a posição.

Na abertura guiada, avance e2–e4, g1–f3, f1–c4 e e1–g1. Entre os lances, use Ver resposta das pretas. Voltar uma jogada desfaz o turno inteiro. A sequência é programada e termina no roque. Para praticar com outra pessoa, abra o jogo.

A geração contém 313 pranchas, 836 ligações e nenhum controle registrado sem destino. As cenas de treino no arquivo de design ilustram uma solução por exercício e dois avanços iniciais. Para experimentar alternativas, use o HTML.
