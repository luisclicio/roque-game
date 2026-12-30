<p align="center">
  <img src="src/icon.svg" width="96" alt="">
</p>

<h1 align="center">Roque</h1>

<p align="center">
  Xadrez contra o computador ou outra pessoa, com treino para aprender no seu ritmo.<br>
  <a href="https://luisclicio.github.io/roque-game/"><b>Jogar Roque</b></a> · <a href="#como-rodar">Rodar localmente</a> · <a href="README.md">Read in English</a>
</p>

![Partida no computador depois que as pretas movem o cavalo para f6](docs/screenshots/desktop.png)

Uma pessoa envia o convite. A outra devolve um link. Quando os navegadores se conectam, cada pessoa vê as próprias peças na parte de baixo do tabuleiro. Dá para jogar no celular ou no computador, sem relógio, cadastro ou servidor de partidas.

Feito com HTML, CSS e JavaScript puros. O [leitor e gerador de QR](src/vendor/qr/LICENSE-MIT) acompanha o site. Não é preciso compilar o jogo nem contratar um serviço de QR.

## Instalação e uso offline

Escolha **Instalar** no início. Toque em **Instalar Roque** e confirme no sistema. Se a instalação direta estiver indisponível, siga a instrução do seu aparelho. Depois da primeira carga completa, o jogo, a página [Sobre](https://luisclicio.github.io/roque-game/#sobre) e o treino abrem sem internet. Para jogar a dois, os aparelhos ainda precisam se comunicar. Feche todas as abas e janelas do Roque para aplicar uma atualização pendente.

## Aprender a jogar

Comece com qualquer peão branco. Depois, descubra por que ele anda para a frente e captura na diagonal. Se fizer uma jogada permitida que não resolve o exercício, você recebe uma explicação e pode tentar de novo da mesma posição.

- Dez exercícios curtos ensinam os movimentos das seis peças, captura, defesa do rei, roque e xeque-mate.
- **Dar uma dica** oferece uma pista. **Mostrar jogada** revela uma solução. Em **Ver peças**, consulte o movimento de cada peça sem perder o ponto do treino.
- A **Partida guiada** reúne o que você aprendeu. Jogue de brancas, veja a resposta das pretas quando quiser e volte uma jogada para comparar as posições.
- No teclado, use as setas para percorrer o tabuleiro, Enter ou Espaço para selecionar e Esc para desmarcar. **Jogar por texto** permite escolher a peça e o destino por nome, direção e distância.

| Início | Guia do cavalo | Captura |
|---|---|---|
| ![Opções de partida e treino](docs/screenshots/home.png) | ![Oito casas que o cavalo pode alcançar](docs/screenshots/pieces.png) | ![Peão com opções de avanço e captura](docs/screenshots/capture.png) |

O Roque lembra os exercícios concluídos e o passo atual da abertura guiada neste aparelho.

## Jogar contra o computador

Escolha [**Contra o computador**](docs/screenshots/solo.png), escolha sua cor, a dificuldade e o modo guiado. Toque em **Começar partida**. O computador responde aos seus lances até a partida terminar, inclusive offline. **Jogar novamente** inverte as cores.

Em **Opções da partida**, escolha **Salvar e sair** para continuar depois. **Minhas partidas** permite rever os lances das últimas 30 partidas concluídas. O navegador guarda as preferências, uma partida solo e o histórico neste aparelho. Os links de conexão ficam fora do histórico.

## Jogar a dois

Comece em **Jogar com alguém**. Atualizem o Roque nos dois aparelhos e gerem um novo convite. Se ambos desistirem antes de receber o aviso do adversário, a rodada termina empatada. Se um lance anterior já encerrou a partida, vale o resultado desse lance.

O jogo começa no modo local. Se estiverem em redes diferentes, ative **Jogar pela internet** ao criar a partida. Quem receber o convite precisa escolher **Aceitar e ativar internet**. Cada navegador consulta o [STUN da Cloudflare](https://developers.cloudflare.com/realtime/turn/) apenas ao criar ou aceitar uma partida pela internet. A Cloudflare verá seu IP público e a outra pessoa também poderá vê-lo. Algumas redes bloqueiam a conexão direta. O Roque não usa retransmissão por TURN. Ao voltar ao início, a opção fica desligada novamente.

### Aparelhos próximos

1. Abram o Roque nos dois aparelhos. Quem joga de brancas escolhe **Criar partida → Criar convite**.
2. Quem joga de pretas escolhe **Entrar com convite → Ler QR Code**, lê o convite e aceita. A resposta aparece automaticamente.
3. Na aba original, quem criou a partida toca em **Ler resposta** e aponta a câmera para o segundo código.

A câmera precisa de HTTPS ou localhost e de permissão. O Roque lê as imagens no próprio aparelho e desliga a câmera ao fechar o leitor. Mostre os códigos apenas à outra pessoa.

### Por link

1. Abram o mesmo site nos dois aparelhos. Quem joga de brancas escolhe **Criar partida → Criar convite → Copiar link do convite** e envia para a outra pessoa. Mantenha essa aba aberta.
2. Quem joga de pretas abre o link e escolhe **Aceitar convite**. Também pode colar o link em **Entrar com convite**. Depois, usa **Copiar link da resposta** e devolve o link inteiro.
3. Na aba original, quem criou a partida escolhe **Colar resposta**, cola o link recebido e toca em **Conectar**. Se o navegador bloquear a cópia, selecione o texto e copie manualmente.

Durante uma queda breve, o jogo pausa por até 30 segundos e continua se o WebRTC recuperar a conexão. Fechar a aba ou perder o canal encerra a sessão, e os lances ficam em **Minhas partidas** para revisão. Se a conexão inicial pela rede local falhar, quem criou a partida pode escolher **Opções avançadas → Usar IP do Wi-Fi**, informar o IPv4 privado do próprio aparelho (não o do roteador) e copiar o novo convite. O link inclui esse endereço. Troquem apenas o novo par de links e voltem às abas originais do jogo. Redes que isolam os aparelhos podem impedir até essa conexão.

Quem cria a partida define o **Modo guiado** para os dois. Confira a escolha antes de aceitar. Sem o guia, as dicas e os destinos possíveis ficam ocultos. As regras continuam valendo.

Após vitória, derrota, empate ou desistência, escolha **Pedir revanche**. Quando os dois concordarem, as cores se invertem e o tabuleiro recomeça na mesma conexão, sem trocar links ou QR Codes. O modo guiado mantém a configuração original. Voltar ao início encerra a conexão.

Com o guia ligado, toque em uma peça para ver os destinos possíveis. Pontos indicam casas livres e círculos mostram capturas. Para fazer o roque, mova o rei duas casas em direção à torre. Quando um peão chega à última linha, escolha a peça que vai substituí-lo.

| Abertura guiada | Partida | Resultado |
|---|---|---|
| ![O cavalo pode atacar o peão central](docs/screenshots/opening.png) | ![Tabuleiro e histórico no celular](docs/screenshots/match.png) | ![Vitória por desistência](docs/screenshots/victory.png) |

Os lances passam diretamente entre os aparelhos por WebRTC. Recarregar ou fechar a aba encerra a sessão. Redes que isolam os aparelhos podem impedir a conexão. Compartilhe os links apenas com quem vai jogar.

## Como rodar

Na raiz do projeto, execute o comando e abra [localhost:8042](http://127.0.0.1:8042/).

```sh
bun run play
```

Esse endereço serve para treinar ou testar em duas abas no mesmo aparelho. Para jogar em dois aparelhos, use um endereço HTTPS acessível aos dois. Um link com localhost aponta para o aparelho que o abre.

## Desenvolvimento

Use [Bun](https://bun.sh/) 1.4.5 ou superior. O [Just](https://just.systems) oferece atalhos opcionais.

```sh
bun install --frozen-lockfile   # Instala as ferramentas de desenvolvimento
bun test                        # Testa regras, interface, treino e mensagens
bun run test:browser            # Conecta dois navegadores via WebRTC
bun run test:browser:simulated  # Testa os dois lados com transporte simulado
bun run check                   # Confere a formatação
bun run format                  # Formata o código
bun run screenshots             # Refaz a galeria deste README
bun run mockups                 # Gera o protótipo e as prévias
```

Os testes no navegador e as capturas usam Bash e [agent-browser](https://github.com/vercel-labs/agent-browser). Para gerar os mockups, também é preciso ter Python 3 e a ferramenta de design configurada. A galeria mostra a interface real com lances programados para o adversário.

Consulte as [notas técnicas](docs/development.md) para entender as regras de empate, a conexão e a organização do código. Os [mockups e as instruções de geração](.ui-studio/README.md) ficam em `.ui-studio/`.

## Publicação

Publique o conteúdo de `src/` na raiz do site e inclua `LICENSE` ao lado de `index.html`. Com o GitHub Actions como origem do Pages, o fluxo [Publish Roque](.github/workflows/pages.yml) publica o jogo a cada push na `main`. Também é possível executá-lo manualmente.

## Licença

[MIT](LICENSE) © 2026 Luís Clício.
