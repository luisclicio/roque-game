<p align="center">
  <img src="src/icon.svg" width="96" alt="">
</p>

<h1 align="center">Roque</h1>

<p align="center">
  Play chess against the computer or another person, or learn your first moves at your own pace.<br>
  <a href="https://luisclicio.github.io/roque-game/"><b>Play Roque</b></a> · <a href="#run-it">Run locally</a> · <a href="README.pt-BR.md">Leia em português</a>
</p>

![A game on a computer after Black moves the knight to f6](docs/screenshots/desktop.png)

One player sends an invitation. The other sends a link back. Once the browsers connect, each player sees their own pieces at the bottom of the board. There is no clock, account or game server. The interface is in Brazilian Portuguese.

Roque runs on plain HTML, CSS and JavaScript. The static files include the [QR reader and generator](src/vendor/qr/LICENSE-MIT). No build or external QR service is needed.

## Installation and offline play

Choose **Instalar** on the home screen. Select **Instalar Roque** and confirm the system prompt. If direct installation is unavailable, follow the short instruction for your device. After the first complete load, you can open the game, [About](https://luisclicio.github.io/roque-game/#sobre) and practice without internet. A match still requires a connection between devices. Close all Roque tabs and windows to let a pending update take effect.

## Learn to play

Choose **Aprender a jogar**. Try moving any white pawn, then learn how a pawn captures. If a move follows the rules but misses the goal, you can try again from the same position.

- Ten short exercises cover the six pieces, capturing, getting out of check, castling and checkmate.
- **Dar uma dica** offers a clue. **Mostrar jogada** shows one solution. **Ver peças** opens the movement guide without losing your place.
- **Partida guiada** puts the moves together. Play White, reveal each of Black’s replies at your own pace and take back a turn to see what changed.
- Use the arrow keys to explore the board, Enter or Space to select and Escape to clear a selection. **Jogar por texto** lets you choose a piece and a destination by name, direction and distance.

| Home | Knight guide | Pawn capture |
|---|---|---|
| ![Home with play and practice options](docs/screenshots/home.png) | ![The eight squares a knight can reach](docs/screenshots/pieces.png) | ![A pawn can advance or capture diagonally](docs/screenshots/capture.png) |

Roque remembers completed exercises and the current step of the guided opening on this device.

## Play the computer

Choose [**Contra o computador**](docs/screenshots/solo.png), pick a color and difficulty, set guidance and select **Começar partida**. The computer responds to your moves until the game ends, even offline. **Jogar novamente** swaps colors.

Use **Opções da partida → Salvar e sair** to resume later. Open **Minhas partidas** to review the last 30 completed games. The browser stores preferences, one solo game and the game history locally. Connection links are excluded.

## Play together

Start with **Jogar com alguém**. Both players need the current version. Generate a fresh invitation after updating. If both players resign before either receives the other’s message, the round is drawn. An earlier move that ended the game takes precedence.

Local play is the default. For different networks, switch on **Jogar pela internet** before creating a game. The guest must choose **Aceitar e ativar internet**. Each browser contacts [Cloudflare STUN](https://developers.cloudflare.com/realtime/turn/) only when its player creates or accepts an online game. Cloudflare sees your public IP and your opponent may see it too. Some networks block direct connections. Roque has no TURN relay. Returning home switches internet play off.

### Nearby devices

1. Open Roque on both devices. White chooses **Criar partida → Criar convite**.
2. Black chooses **Entrar com convite → Ler QR Code**, scans the invitation and accepts it. The reply appears automatically.
3. White taps **Ler resposta** on the original invitation and scans the reply. Keep both tabs open.

Camera access requires HTTPS or localhost and permission. Roque reads the frames on the device and stops the camera when the scanner closes. Share codes only with your opponent.

### By link

1. Open the same site on both devices. White chooses **Criar partida → Criar convite → Copiar link do convite** and sends it privately. Keep the original tab open.
2. Black opens the link and chooses **Aceitar convite**, or pastes it under **Entrar com convite**. Choose **Copiar link da resposta** and send the full reply back.
3. In the original tab, White selects **Colar resposta**, pastes the reply and chooses **Conectar**. If copying is unavailable, select and copy the text manually.

During a brief interruption, the board pauses for up to 30 seconds and resumes if WebRTC recovers. Closing a tab or losing the channel ends the session, and the moves stay in **Minhas partidas** for review. If local setup fails, the host can choose **Opções avançadas → Usar IP do Wi-Fi**, enter their own device’s private IPv4 address from Wi-Fi settings and share the new invitation privately. This link includes that address. Use only the new pair of links and return to the original game tabs. Client isolation can still prevent a direct connection.

The host chooses **Modo guiado** for both players. Review the setting before accepting. Turning it off hides hints and legal destinations. Chess rules still apply.

After a win, loss, draw or resignation, choose **Pedir revanche**. Once both players agree, colors switch and a fresh game starts on the same connection. The shared guidance setting stays the same. Returning home closes the connection.

With guidance on, select a piece to see where it can go. Dots mark open squares and rings mark captures. To castle, move the king two squares toward the rook. When a pawn reaches the last rank, choose its new piece.

| Guided opening | Game | Result |
|---|---|---|
| ![White prepares to attack the central pawn](docs/screenshots/opening.png) | ![Mobile board with move history](docs/screenshots/match.png) | ![White wins by resignation](docs/screenshots/victory.png) |

The browsers exchange moves directly over WebRTC. Keep both tabs open. Refreshing ends the session. Networks that isolate devices can prevent a connection. Share links only with the intended opponent.

## Run it

From the project root, run this command and open [localhost:8042](http://127.0.0.1:8042/).

```sh
bun run play
```

Use this address for practice or two local tabs. For two devices, use a static HTTPS address accessible to both. A localhost link points to the device that opens it.

## Development

Use [Bun](https://bun.sh/) 1.4.5 or newer. [Just](https://just.systems) provides optional shortcuts.

```sh
bun install --frozen-lockfile   # Install development dependencies
bun test                        # Check rules, UI, lessons and network messages
bun run test:browser            # Connect two browser sessions over WebRTC
bun run test:browser:simulated  # Exercise both sides with a simulated transport
bun run check                   # Check formatting
bun run format                  # Apply formatting
bun run screenshots             # Refresh this gallery
bun run mockups                 # Rebuild the design and previews
```

The browser tests and screenshots use Bash and [agent-browser](https://github.com/vercel-labs/agent-browser). Rebuilding the mockups also requires Python 3 and the configured design tool. The gallery shows the real interface with a scripted opponent.

| Directory | What lives there |
|---|---|
| `src/chess/` | Legal moves, position history, notation and results |
| `src/network/` | Invitations, the data channel and turn validation |
| `src/training/` | Exercises, hints and the guided opening |
| `src/ui/` | Board, pieces, controls and Portuguese text |
| `tests/` | Automated tests and browser fixtures |
| `docs/` | [Technical notes](docs/development.md), screenshots and their capture script |
| `.ui-studio/` | [Design sources and clickable prototype](.ui-studio/README.md) |

## Publishing

Publish the contents of `src/` at the site root and include `LICENSE` alongside `index.html`. With GitHub Actions selected as the Pages source, [Publish Roque](.github/workflows/pages.yml) deploys every push to `main`. You can also run it manually.

## License

[MIT](LICENSE) © 2026 Luís Clício.
