# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [Unreleased]

### Changed

- Upgraded `@solana/web3.js` to 3.x in the TypeScript library, the MCP server and the website. `Keypair.generate()`, `Keypair.fromSecretKey()` and `Keypair.fromSeed()` are now async, so every call site awaits them. The public `solana-vanity-ts` API was already async and is unchanged.
- TypeScript 7 builds the TypeScript library, the MCP server and the website. TypeScript 7 has no compiler API yet, so in `typescript/` and `website/` the `typescript` package is an alias for `@typescript/typescript6`, which ts-jest, ts-node, typescript-eslint and Next.js type checking still need, and `tsc` runs TypeScript 7 from `@typescript/native`.
- `typescript/` uses `moduleResolution: nodenext` because TypeScript 7 removed `node10`. Its output is still CommonJS.
- The website and the root package now use React 19.

## [solana-wallet-toolkit-mcp 0.1.1, solana-vanity-ts 0.1.1] - 2026-12-10

### Fixed

- Vanity estimates were wrong for most prefixes. They assumed 1 in 58 per character, but a 44-character address can only start with `2` to `J`, so a first character `2` to `H` takes about 17 attempts and `K` to `z` about 1,000. The MCP server, the TypeScript library and the Rust CLI now share one exact model, checked against random addresses in tests.
- Time estimates used a fixed 15,000 keys per second. The MCP server and TypeScript CLI now measure the rate on your machine.
- MCP server: `solana://config`, `solana://keypair/{id}` and `solana://address/{pubkey}` returned "Invalid resource URI" for every request. They resolve now.
- MCP server: `solana://config` reported version 1.0.0 instead of the package version.
- MCP server: `restore_keypair` no longer advertises seed phrases, which it never supported, and returns an error when given one.
- MCP server: `generate_vanity` now lists its `saveId` argument and the 1 to 300 second timeout range.

### Added

- `solana-wallet-toolkit-mcp` on npm (`npx -y solana-wallet-toolkit-mcp`) and in the MCP Registry as `io.github.nirholas/solana-wallet-toolkit`.

## [1.0.0] - 2026-02-11

### Added

- Initial release
