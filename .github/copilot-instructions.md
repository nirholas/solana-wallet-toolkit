# solana-wallet-toolkit Development Guidelines

Solana Wallet Toolkit generates Solana keypairs and vanity addresses, signs and verifies messages, and ships an MCP server. This repository handles private keys. Read the README before changing anything.

## Layout

| Path | What it is |
|------|------------|
| `rust/` | `solana-vanity` CLI and library (solana-sdk 1.18, rayon, clap, zeroize) |
| `typescript/` | `solana-vanity-ts` CLI and library (@solana/web3.js, jest) |
| `mcp-server/` | `solana-wallet-toolkit-mcp` MCP server (stdio, TypeScript, ESM) |
| `website/` | Next.js static export for https://solana-wallet-toolkit.modelcontextprotocol.name |
| `scripts/`, `tools/` | Shell wrappers around `solana-keygen`, keypair verification |
| `tests/`, `docs/run-all-tests.sh` | Shell, integration, fuzz and stress tests and the runner |
| `offline.html` | Standalone single-file page. It loads @solana/web3.js from unpkg without an integrity hash, so it is not offline-capable as shipped |

## Build, test and lint

Node.js 22.20 or later (or 24.5 or later) is required for `typescript/` and `mcp-server/`.

```bash
# Rust
cd rust && cargo build --release && cargo test

# TypeScript library and CLI
cd typescript && npm install && npm run build && npm test && npm run lint

# MCP server (no test script; type-check and build)
cd mcp-server && npm install && npm run typecheck && npm run build

# Website (static export to website/out)
cd website && npm install && npx next build

# Shell scripts
make lint        # shellcheck
make test        # lint plus the shell test suites
./docs/run-all-tests.sh
```

## Rules for this repository

- Keep key generation on `solana-sdk` and `@solana/web3.js`. Do not add other key generation code.
- Add no network calls, analytics or third-party scripts to code that handles keys.
- Keep keypair files at mode 0600 and the Solana CLI JSON format (64-byte array).
- Never commit a real private key or seed phrase. Use throwaway keys in tests.
- The license is proprietary (all rights reserved). Do not describe the project as open source.
- Update documentation when behavior changes. See [CONTRIBUTING.md](CONTRIBUTING.md).

## Terminal Management

- Always use background terminals (`isBackground: true`) for every command so a terminal ID is returned
- Always kill the terminal after the command completes, whether it succeeds or fails, and never leave terminals open
- Do not reuse foreground shell sessions, because stale sessions block future terminal operations in Codespaces
- In GitHub Codespaces, agent-spawned terminals may be hidden, but they still work. Do not assume a terminal is broken if you cannot see it
- If a terminal appears unresponsive, kill it and create a new one rather than retrying in the same terminal
