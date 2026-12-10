# Solana Wallet Toolkit MCP Server

A Model Context Protocol (MCP) server that exposes Solana wallet operations to AI assistants like Claude.

## Features

- **Generate Keypairs**: Create new Solana keypairs
- **Vanity Addresses**: Generate addresses with custom prefixes/suffixes
- **Sign Messages**: Sign arbitrary messages with keypairs
- **Verify Signatures**: Verify message signatures
- **Validate Addresses**: Check if Solana addresses are valid
- **Restore Keypairs**: Recover from a Base58 private key (seed phrase recovery is not supported; use `solana-keygen recover`)

## Installation

Run the published package from npm (no clone needed):

```bash
npx -y solana-wallet-toolkit-mcp
```

Or build from a clone of the repository:

```bash
git clone https://github.com/nirholas/solana-wallet-toolkit.git
cd solana-wallet-toolkit/mcp-server
npm install
npm run build
```

## Usage

### With Claude Desktop

Add to your Claude Desktop configuration (`~/Library/Application Support/Claude/claude_desktop_config.json` on macOS):

```json
{
  "mcpServers": {
    "solana-wallet": {
      "command": "npx",
      "args": ["-y", "solana-wallet-toolkit-mcp"]
    }
  }
}
```

To run a local build instead, use `"command": "node"` with `"args": ["/path/to/mcp-server/dist/index.js"]`.

### Standalone

```bash
npm start
```

## Available Tools

| Tool | Description |
|------|-------------|
| `generate_keypair` | Generate a new Solana keypair |
| `generate_vanity` | Generate a vanity address with prefix/suffix |
| `sign_message` | Sign a message with a keypair |
| `verify_signature` | Verify a message signature |
| `validate_address` | Validate a Solana address format |
| `estimate_vanity_time` | Estimate time to find a vanity address |
| `restore_keypair` | Restore a keypair from a Base58 private key (seed phrases are not supported) |

## Available Resources

| Resource | Description |
|----------|-------------|
| `solana://config` | Server configuration |
| `solana://keypair/{id}` | Access generated keypairs (public key only) |
| `solana://address/{pubkey}` | Address information |

## Available Prompts

| Prompt | Description |
|--------|-------------|
| `create_wallet` | Guided wallet creation workflow |
| `security_audit` | Security best practices checklist |
| `batch_generate` | Generate multiple keypairs at once |

## Security

⚠️ **CRITICAL**: This server handles cryptocurrency private keys.

- The server never writes keys to disk or to its logs, and makes no network requests
- Keys saved under a `saveId` are **zeroized from memory** on shutdown
- All inputs are validated with zod schemas
- Uses `@solana/web3.js`, `tweetnacl` and `bs58` for key handling
- `generate_keypair`, `generate_vanity` and `restore_keypair` return the secret key in the tool result, so it enters the AI assistant's conversation and the client's transcript. Use throwaway keys with this server. For real funds, generate keys offline with the Rust CLI or `solana-keygen`.

## Development

```bash
# Run in development mode
npm run dev

# Type-check
npm run typecheck

# Build for production
npm run build
```

## Protocol Version

This server implements MCP protocol version `2024-11-05`.

## License

All rights reserved. See the [LICENSE](../LICENSE) file at the repository root.
