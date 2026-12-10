# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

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
