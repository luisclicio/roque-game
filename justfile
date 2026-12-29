# List the available commands.
default:
    @just --list --unsorted

# Serve the game on this machine.
play port="8042":
    bun run play "{{port}}"

# Install the locked development tools.
setup:
    bun install --frozen-lockfile

# Check the engine, network protocol, training and UI.
test:
    bun test

# Run two real browser sessions with WebRTC.
browser:
    bun run test:browser

# Exercise the same UI without relying on WebRTC connectivity.
browser-simulated:
    bun run test:browser:simulated

# Check formatting without modifying files.
lint:
    bun run check

# Format the game and its tests.
format:
    bun run format

# Capture the README gallery in Chromium.
screenshots:
    bun run screenshots

# Regenerate the design file, previews and standalone prototype.
mockups:
    bun run mockups
