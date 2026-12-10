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
| `offline.html` | Download-and-open-locally page (not part of the website build). Loads only `offline-base58.js` and `vendor/` (vendored @solana/web3.js 1.98.0 and tweetnacl 1.0.3, checksums in `vendor/README.md`). Never add a remote script, stylesheet or font: `tests/cli/test_html_no_remote_resources.sh` fails on it |

## Build, test and lint

Node.js 22.20 or later (or 24.5 or later) is required for `typescript/` and `mcp-server/`.

```bash
# Rust
cd rust && cargo build --release && cargo test

# TypeScript library and CLI
cd typescript && npm install && npm run build && npm test && npm run lint

# MCP server: builds, then runs it over stdio and checks every tool, resource and prompt
cd mcp-server && npm install && npm run typecheck && npm test

# Website (static export to website/out)
cd website && npm install && npx next build

# Shell scripts
make lint        # shellcheck
make test        # lint plus the shell test suites
./docs/run-all-tests.sh

# Repository checks (need only bash, perl and node, no installs)
for t in tests/cli/test_run_all_tests_root.sh tests/cli/test_html_no_remote_resources.sh tests/cli/test_offline_page_runtime.sh; do bash "$t"; done
```

## Rules for this repository

- Keep key generation on `solana-sdk` and `@solana/web3.js`. Do not add other key generation code.
- Add no network calls, analytics or third-party scripts to code that handles keys.
- Keep keypair files at mode 0600 and the Solana CLI JSON format (64-byte array).
- Never commit a real private key or seed phrase. Use throwaway keys in tests.
- The license is proprietary (all rights reserved). Do not describe the project as open source.
- Update documentation when behavior changes. See [CONTRIBUTING.md](CONTRIBUTING.md).
- Vanity odds come from one exact model implemented three times: `mcp-server/src/utils/vanity-odds.ts`, `typescript/src/lib/vanity-odds.ts` and `rust/src/odds.rs`. A 44-character address can only start with `2` to `J`, so prefix odds are not 1 in 58 per character. Change all three together and keep their Monte Carlo tests passing.
- Do not quote a fixed keys-per-second figure. The MCP server and the TypeScript CLI measure the rate at runtime.
- When an MCP tool's arguments change, update `mcp-server/README.md`, `plugins/solana-wallet-toolkit/skills/solana-wallet-tools/SKILL.md` and `website/src/app/mcp/page.tsx` in the same change.
- Releasing the MCP server: bump `mcp-server/package.json` and both versions in `server.json` (description at most 100 characters), run `npm test`, publish to npm, then `mcp-publisher publish`.
- `prompts/` holds the historical build prompts. They are not current documentation; do not copy claims from them.

## Terminal Management

- Always use background terminals (`isBackground: true`) for every command so a terminal ID is returned
- Always kill the terminal after the command completes, whether it succeeds or fails, and never leave terminals open
- Do not reuse foreground shell sessions, because stale sessions block future terminal operations in Codespaces
- In GitHub Codespaces, agent-spawned terminals may be hidden, but they still work. Do not assume a terminal is broken if you cannot see it
- If a terminal appears unresponsive, kill it and create a new one rather than retrying in the same terminal
