# Developing Roque

## Navigation

Roque renders all screens inside the same main element. The About route is `#sobre`. The static `about.html` only preserves social previews and redirects old links. The browser keeps one temporary history entry away from home, including when a dialog is open. Back dismisses the current layer first. In a live game it prompts for resignation and a second Back resumes play. Results return to the home screen.

## Rules and networking

Each browser validates legal moves against its own position. The game supports check, checkmate, stalemate, castling, promotion, en passant and resignation. Casual rules automatically draw on the third occurrence of a position, 50 moves per player without a capture or pawn move, or common insufficient-material endings. The material check covers bare kings, a single bishop or knight against a king, and only bishops on squares of the same color besides the kings. Arbitrary locked positions are not adjudicated.

The invitation and answer carry WebRTC session descriptions in URL fragments. They may include connection information. Share only with the intended opponent. Local games use an empty ICE server list. For internet games, the host enables the switch and creates an offer. Guests must confirm before the app creates a peer, including for pasted offers. Both links carry a boolean `online` flag. Only the application configures the STUN endpoint (`stun:stun.cloudflare.com:3478`). No TURN relay or signaling backend is configured. Direct connectivity depends on browser and network settings. The app does not enforce a network boundary or verify player identity.

In LAN mode the host may supply their own private IPv4 address if local mDNS lookup fails. This creates a new peer and replaces mDNS hostnames only in the outgoing offer. The address is shared with the recipient in the URL fragment. It is never saved in application storage. This does not provide a relay or overcome client isolation.

### Round resolution and rematches

Protocol v2 numbers each move and resignation by round and ply. When a player resigns, the other peer acknowledges after any earlier moves on its ordered channel. The sender records the result on acknowledgement. A terminal move in flight takes precedence. Two outstanding resignations resolve to a draw. Both players need the updated app and a fresh invitation.


The ordered channel carries a rematch request from each player for the same completed round. Two requests, including simultaneous requests, start a fresh game with colors reversed. A decline closes negotiation for that round. The host chooses guidance for both players. Invitations and answers must agree on the boolean `guided` field. Rematches retain this rule.

`ComputerMatch` runs locally with the same game rules. The first three levels evaluate each legal move and the strongest immediate reply. Advanced play searches deeper for up to 300 ms and follows captures to the end before scoring. Against a lone king, the evaluation rewards driving it to the edge. The engine evaluates repetition and other automatic draws before scoring material. At each level it samples moves within 320, 120, 35 or 0 centipawns of the best score, from beginner to advanced. The controller cancels pending replies on exit or resignation.

### QR codes and recovery

The QR dialog loads the MIT-licensed `qr` modules locally. For upgrades, pin the version with Bun and copy `index.js`, `decode.js` and `LICENSE-MIT` from `node_modules/qr/` into `src/vendor/qr/`. The clipboard retains the ordinary URL. QR codes use a gzip-compressed fragment when smaller. The scanner validates the expected message and invitation ID before connecting. It never navigates to a scanned URL.

A disconnected peer with an open channel pauses input for up to 30 seconds. The same connection can resume without resetting the board. A failed or closed connection needs a new invitation. The guest waits up to two minutes for the answer to be applied, subject to the browser’s own connection limits.

## Code map

| Location | Responsibility |
| --- | --- |
| `src/chess/position.js` | Move generation, attacks and position transitions. Index 0 is a8. Uppercase pieces are white. |
| `src/chess/game.js` | Move validation, algebraic notation, history and results |
| `src/network/signaling.js` | Versioned invitation and response links |
| `src/network/peer.js` | WebRTC lifecycle, ICE gathering and ordered data channel |
| `src/network/match.js` | Turn ownership and sequential move messages |
| `src/app.js`, `src/play-controller.js` | Navigation, connection flow and player input |
| `src/training/` | Exercise definitions, move evaluation and training navigation |
| `src/ui/` | Board, SVG artwork, lessons and Portuguese views |
| `.ui-studio/` | Design sources and prototypes, excluded from deployment |

Keep network and browser dependencies out of the chess engine. When changing a rule, add a position test and check both player orientations for any visible change. Keep user-supplied values out of HTML templates.

## Tests and formatting

Use Bun 1.4.5 or newer for development.

```sh
bun install --frozen-lockfile
bun test
bun run check
bun run format
```

Tests use `bun:test`. The engine suite checks move counts from the starting position and Kiwipete. DOM tests run two windows with a simulated transport. These tests do not establish a real WebRTC connection.

For browser testing, install agent-browser and its browser runtime. The following command needs Bash, Bun and permission to bind local sockets.

```sh
bun run test:browser
```

The script starts a loopback server on port 8042 (override with `PORT`), checks five portrait and desktop widths plus a compact landscape viewport, completes the tutorial and connects two isolated browser sessions. It exercises invalid moves, resignation and cancellation, then starts a second game and verifies both sides of a checkmate. Also verify a desktop and phone on the intended Wi-Fi before release.

If the browser cannot gather any local ICE candidates, the direct test stops at invitation creation and reports the connection error. To exercise the two-browser UI independently, run `bun run test:browser:simulated`. This explicitly selects `tests/simulated.html`, where the shell driver relays messages between browser sessions. The second match feeds rendered QR pixels between the browsers using canvas video streams and checks that the camera tracks stop. It does not verify WebRTC or physical cameras. The production entry point never loads this fixture.

## Offline play and installation

Run `bun run test:offline` to check the service worker with the server stopped. Local HTTP development only enables registration with `?pwa`. Production uses HTTPS. Update the inventory in `src/sw.js` whenever a runtime file changes path. Pages stamps the cache version with the commit SHA. New workers wait for existing tabs to close so they never force a reload during a match. The cache stores static files only.

Run `bash scripts/cards.sh` from the project root to refresh the social previews using Bun and agent-browser. The two 1200 × 630 social preview images are served to link crawlers and excluded from offline storage. Sharing from About always uses the game root without query parameters or invitation fragments.


## Local game records

`src/records.js` stores one unfinished solo game, the last 30 completed games training progress and device preferences under `roque.v1`. Only move coordinates and promotion choices are needed to replay a game. The rules engine rebuilds positions and notation on demand. Starting a new solo game replaces the previous save. If a connection drops or the page closes mid-game, the moves are archived with the reason `lost`. Network sessions cannot be resumed from the archive.
