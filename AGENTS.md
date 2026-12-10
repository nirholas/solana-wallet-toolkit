# AGENTS.md

Guidance for AI coding agents working in solana-wallet-toolkit: a toolkit for generating Solana keypairs and vanity addresses with the official Solana libraries, in Rust, TypeScript, shell and as an MCP server.

## Layout

| Path | What it is | Check |
|------|------------|-------|
| `rust/` | Multi-threaded vanity CLI (rayon, one worker per CPU core) | `cd rust && cargo test && cargo clippy` |
| `typescript/` | `solana-vanity-ts` library and CLI on npm | `cd typescript && npm run build && npx jest` |
| `mcp-server/` | `solana-wallet-toolkit-mcp` MCP server on npm, registered as `io.github.nirholas/solana-wallet-toolkit` | `cd mcp-server && npm test` |
| `scripts/` | Shell wrappers around `solana-keygen` (generate, batch, verify) | `make test` |
| `tests/cli/` | Shell tests run by `make test` | `make test-repeat` runs them 10 times |
| `website/` | Next.js documentation site | `cd website && npm run build` |
| `plugins/` | Agent skill describing the MCP tools | keep its tool table in step with `mcp-server/src/handlers/tools.ts` |
| `server.json` | MCP Registry entry; its versions must equal `mcp-server/package.json` | checked by `mcp-server/test/server.test.mjs` |
| `prompts/` | Historical build prompts. Not current documentation; do not copy claims from it |  |

## Rules

- Keys never touch disk or logs inside the MCP server, and resources never return a secret key. Keep it that way.
- Vanity odds come from one exact model, implemented three times: `mcp-server/src/utils/vanity-odds.ts`, `typescript/src/lib/vanity-odds.ts` and `rust/src/odds.rs`. A 44-character address can only start with `2` to `J`, so prefix odds are not 1 in 58 per character. Change all three together, and keep the Monte Carlo tests passing.
- Do not quote a fixed keys-per-second figure. The MCP server and TypeScript CLI measure the rate at runtime.
- Bug fixes start with a failing test beside the module's existing tests.
- When a tool's arguments change, update `mcp-server/README.md`, `plugins/solana-wallet-toolkit/skills/solana-wallet-tools/SKILL.md` and `website/src/app/mcp/page.tsx` in the same change.
- Releasing the MCP server: bump `mcp-server/package.json` and both versions in `server.json`, run `npm test`, publish to npm, then publish `server.json` with `mcp-publisher`.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) and [SECURITY.md](SECURITY.md).
