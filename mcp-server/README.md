# Solana Wallet Toolkit MCP Server

`solana-wallet-toolkit-mcp` is a Model Context Protocol (MCP) server that gives AI assistants local Solana wallet tools: it generates keypairs and vanity addresses, signs and verifies messages, validates addresses, and estimates how long a vanity search takes. Everything runs on your machine; the server makes no network calls and never writes keys to disk.

Registry name: `io.github.nirholas/solana-wallet-toolkit`. npm: [`solana-wallet-toolkit-mcp`](https://www.npmjs.com/package/solana-wallet-toolkit-mcp).

## Install

No clone needed. Run it with `npx` (Node.js 22.20+ or 24.5+):

```bash
npx -y solana-wallet-toolkit-mcp
```

### Claude Desktop

Add this to `claude_desktop_config.json` (`~/Library/Application Support/Claude/` on macOS, `%APPDATA%\Claude\` on Windows):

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

### Claude Code

```bash
claude mcp add solana-wallet -- npx -y solana-wallet-toolkit-mcp
```

Any other MCP client that launches stdio servers works the same way: command `npx`, arguments `-y solana-wallet-toolkit-mcp`.

## Tools

| Tool | What it does | Arguments |
|------|--------------|-----------|
| `generate_keypair` | Generates a new Ed25519 keypair and returns the public key, the Base58 secret key and the Solana CLI byte array | `saveId` (optional) |
| `generate_vanity` | Searches for an address with a prefix and/or suffix until it finds one or the timeout passes | `prefix`, `suffix`, `caseInsensitive`, `timeout` (seconds, 1 to 300, default 60), `saveId` |
| `sign_message` | Signs a UTF-8 message with a saved keypair or a Base58 private key | `message`, `keypairId` or `privateKey` |
| `verify_signature` | Checks a Base58 signature against a message and public key | `message`, `signature`, `publicKey` |
| `validate_address` | Checks that a string is a valid Base58 Solana address and whether it is on the Ed25519 curve | `address` |
| `estimate_vanity_time` | Gives the expected attempts and time for a pattern, plus the 50% and 95% bounds | `prefix`, `suffix`, `caseInsensitive` |
| `restore_keypair` | Restores a keypair from its Base58-encoded 64-byte private key. Seed phrases are not accepted | `privateKey`, `saveId` (optional) |

Keypairs saved with `saveId` live in memory for the session only, so later calls can sign with `keypairId` instead of passing the secret key again.

## Resources

| Resource | Contents |
|----------|----------|
| `solana://config` | Server version, tools, resources, prompts, session counts and security settings |
| `solana://keypair/{id}` | A saved keypair's ID and public key. The secret key is never included |
| `solana://address/{pubkey}` | Validation result for an address, and whether it belongs to a saved keypair |

## Prompts

| Prompt | Purpose |
|--------|---------|
| `create_wallet` | Guided wallet creation; argument `type` is `standard` or `vanity` |
| `security_audit` | Checklist for storing and handling keys |
| `batch_generate` | Generates several keypairs; argument `count` is required |

## How vanity estimates work

A Solana address is the Base58 encoding of a 32-byte public key. Most addresses are 44 characters long, and a 44-character address can only start with `2` to `J`. A first character from `K` to `z` only appears in the rarer 43-character addresses. As a result, a one-character prefix `2` to `H` takes about 17 attempts, while `K` to `z` takes about 1,000. Each further character multiplies the work by 58. A leading `1` stands for a zero byte, so each one costs 256x. Suffixes are uniform: 58 attempts per character.

`estimate_vanity_time` computes these odds exactly over the 2^256 key space. It also measures this server's key rate on your machine, about 1,000 to 2,000 keys per second on one core. `generate_vanity` stops at 300 seconds. For longer searches, use the Rust CLI in this repository, which runs on every CPU core.

## Security

This server handles private keys, so treat its output as secret.

- Secret keys are returned only in tool results you asked for (`generate_keypair`, `generate_vanity`, `restore_keypair`). They are never logged, never written to disk and never included in a resource.
- Saved keypairs are kept in memory only, and their bytes are zeroed when the server receives SIGINT or SIGTERM.
- All inputs are validated with Zod before use. Keys come from `@solana/web3.js` and signatures from `tweetnacl`.
- The server makes no network requests, so nothing it generates leaves your machine except through your MCP client.
- Tool results go into the conversation. A secret key returned by a tool is visible to your MCP client and the model it talks to, so use these tools for throwaway, test and devnet wallets, and never restore a wallet that holds real funds.

## FAQ

**Does this server send my keys anywhere?**
No. It has no network code. Keys exist in the server process and in whatever your MCP client does with the tool result.

**Can it restore a wallet from a 12 or 24 word seed phrase?**
No. `restore_keypair` takes the Base58-encoded 64-byte private key only, and returns an error for seed phrases. Export the private key from your wallet app first.

**Why is a prefix starting with `S` so much slower than one starting with `B`?**
Because 44-character addresses can only start with `2` to `J`. See [How vanity estimates work](#how-vanity-estimates-work).

**Do saved keypairs survive a restart?**
No. They live only in memory and are cleared on shutdown.

**Which MCP protocol version does it speak?**
The version is negotiated by the official `@modelcontextprotocol/sdk` with your client, so you get the newest version both sides support.

## Development

```bash
npm install
npm run build
npm test   # builds, then runs the server over stdio and checks every tool, resource and prompt
```

## License

All rights reserved. See [LICENSE](LICENSE).
